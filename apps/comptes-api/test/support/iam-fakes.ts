import { AuditRecord } from '../../src/modules/audit';
import { RoleCatalogReader, RoleView } from '../../src/modules/iam/application/admin/user-view';
import { UserInvitationRecord } from '../../src/modules/iam/domain/invitation';
import { Plateforme, ROLES, ResolvedGrant, porteUnRoleAdministrateur, porteUnRoleDAdministration, resolveGrants } from '@investally/acces';
import { AdminRequest, AdminRequestKind, AdminRequestRepository, AdminRequestStatus } from '../../src/modules/iam/domain/admin-request';
import { UserStatus } from '../../src/modules/iam/domain/user';
import { EmergencyAlert, EmergencyAlertRepository } from '../../src/modules/iam/domain/emergency-alert';
import { EmailMessage, EmailResult, EmailSender } from '../../src/modules/notifications/application/email-sender';
import {
  GrantReader,
  InvitationRepository,
  KnownFingerprints,
  LoginAttemptRepository,
  LoginOutcome,
  PasswordHistoryRepository,
  RefreshTokenRepository,
  SessionRepository,
  UserRepository,
} from '../../src/modules/iam/domain/auth-repositories';
import { deviceFingerprint, networkRangeOf } from '../../src/modules/iam/domain/network';
import { RefreshTokenRecord } from '../../src/modules/iam/domain/refresh-token';
import { RoleCode } from '@investally/acces';
import { User } from '../../src/modules/iam/domain/user';
import { UserSession } from '../../src/modules/iam/domain/user-session';
import { RecoveryCodeRepository } from '../../src/modules/iam/application/mfa-ports';
import { AccessTokenClaims, AccessTokenService, PasswordHasher, RefreshTokenFactory } from '../../src/modules/iam/application/ports';
import { ActorContext, Clock, IdGenerator } from '@investally/noyau';

export class InMemoryUsers implements UserRepository {
  readonly items = new Map<string, User>();
  readonly roles = new Map<string, RoleCode[]>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findManyByIds(ids: readonly string[]) {
    return ids.flatMap((id) => (this.items.has(id) ? [this.items.get(id)!] : []));
  }
  async listAssignable(limit: number) {
    return [...this.items.values()]
      .filter((u) => u.status === UserStatus.Active || u.status === UserStatus.Pending)
      .sort((a, b) => a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id))
      .slice(0, limit);
  }
  async lockByEmailKey(key: string) {
    return [...this.items.values()].find((u) => u.email.key === key) ?? null;
  }
  async lockById(id: string) {
    return this.items.get(id) ?? null;
  }
  async emailExists(key: string) {
    return (await this.lockByEmailKey(key)) !== null;
  }
  async save(user: User) {
    this.items.set(user.id, user);
  }
  async roleCodesOf(id: string) {
    return this.roles.get(id) ?? [];
  }
  async assignRoles(id: string, roles: readonly RoleCode[]) {
    this.roles.set(id, [...roles]);
  }
  async list(q: { page: number; pageSize: number; search?: string; status?: UserStatus }) {
    const search = q.search?.toLowerCase();
    const all = [...this.items.values()]
      .filter((u) => !q.status || u.status === q.status)
      .filter((u) => !search || u.email.key.includes(search) || u.displayName.toLowerCase().includes(search))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { items: all.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: all.length, page: q.page, pageSize: q.pageSize };
  }
  async rolesOfMany(ids: readonly string[]) {
    return new Map(ids.map((id) => [id, this.roles.get(id) ?? []] as [string, RoleCode[]]));
  }
  async replaceRoles(id: string, roles: readonly RoleCode[]) {
    this.roles.set(id, [...roles]);
  }
  async lockAdministratorInvariant() {}
  async countActiveAdministrators() {
    return [...this.items.values()].filter((u) => u.status === UserStatus.Active && porteUnRoleAdministrateur(this.roles.get(u.id) ?? [])).length;
  }
  async managerChainOf(id: string, maxDepth: number) {
    const chain: string[] = [];
    let current = this.items.get(id)?.managerId ?? null;
    while (current !== null && chain.length < maxDepth && !chain.includes(current)) {
      chain.push(current);
      current = this.items.get(current)?.managerId ?? null;
    }
    return chain;
  }
}

export class InMemoryInvitations implements InvitationRepository {
  readonly items = new Map<string, UserInvitationRecord>();
  async save(record: UserInvitationRecord) {
    this.items.set(record.tokenHash, { ...record });
  }
  async findByHash(hash: string) {
    const r = this.items.get(hash);
    return r ? { ...r } : null;
  }
  async consume(hash: string, now: Date) {
    const r = this.items.get(hash);
    if (!r || r.usedAt || r.revokedAt || r.expiresAt.getTime() <= now.getTime()) return false;
    r.usedAt = now;
    return true;
  }
  async revokeAllOfUser(userId: string, now: Date) {
    for (const r of this.items.values()) if (r.userId === userId && !r.usedAt && !r.revokedAt) r.revokedAt = now;
  }
  async countCreatedSince(userId: string, purpose: string, since: Date) {
    return [...this.items.values()].filter((r) => r.userId === userId && r.purpose === purpose && r.createdAt.getTime() >= since.getTime()).length;
  }
}

/** Droits dérivés de la VRAIE matrice de rôles, comme le seed les écrit en base. */
export class FakeGrantReader implements GrantReader {
  constructor(private readonly users: InMemoryUsers) {}
  async grantsOf(userId: string): Promise<ResolvedGrant[]> {
    return (this.users.roles.get(userId) ?? []).flatMap((role) => resolveGrants(role));
  }
  async teamMemberIds(userId: string) {
    return [...this.users.items.values()].filter((u) => u.managerId === userId).map((u) => u.id);
  }
}

export class FakeRoleCatalog implements RoleCatalogReader {
  async list(): Promise<RoleView[]> {
    return ROLES.map((r) => ({
      code: r.code,
      label: r.label,
      description: r.description,
      mfaRequired: r.mfaRequired,
      permissions: resolveGrants(r.code).map((g) => ({ code: g.permission, scope: g.scope })),
    }));
  }
}

export class InMemoryHistory implements PasswordHistoryRepository {
  readonly items: { userId: string; passwordHash: string; createdAt: Date }[] = [];
  async recentHashes(userId: string, limit: number) {
    return this.items
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
      .map((i) => i.passwordHash);
  }
  async add(entry: { userId: string; passwordHash: string; createdAt: Date }) {
    this.items.push(entry);
  }
}

export class InMemorySessions implements SessionRepository {
  readonly items = new Map<string, UserSession>();
  async save(session: UserSession) {
    this.items.set(session.id, session);
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async knownFingerprints(userId: string): Promise<KnownFingerprints> {
    const mine = [...this.items.values()].filter((s) => s.userId === userId);
    return { networks: new Set(mine.map((s) => networkRangeOf(s.ipAddress))), devices: new Set(mine.map((s) => deviceFingerprint(s.device))) };
  }
  async listActiveOf(userId: string, now: Date) {
    return [...this.items.values()].filter((s) => s.userId === userId && s.isActive(now)).sort((a, b) => b.loggedInAt.getTime() - a.loggedInAt.getTime());
  }
  async revokeAllOfUserExcept(userId: string, keep: string | null, now: Date, reason: string, plateforme?: Plateforme) {
    const revoked: string[] = [];
    for (const s of this.items.values()) {
      if (s.userId === userId && s.id !== keep && s.isActive(now) && (!plateforme || s.plateforme === plateforme)) {
        s.revoke(now, reason);
        revoked.push(s.id);
      }
    }
    return revoked;
  }
}

export class InMemoryRefreshTokens implements RefreshTokenRepository {
  readonly items = new Map<string, RefreshTokenRecord>();
  async save(record: RefreshTokenRecord) {
    this.items.set(record.tokenHash, { ...record });
  }
  async findByHash(hash: string) {
    const r = this.items.get(hash);
    return r ? { ...r } : null;
  }
  async consume(hash: string, now: Date) {
    const r = this.items.get(hash);
    if (!r || r.usedAt || r.revokedAt || r.expiresAt.getTime() <= now.getTime()) return false;
    r.usedAt = now;
    return true;
  }
  async revokeFamily(familyId: string, now: Date) {
    for (const r of this.items.values()) if (r.familyId === familyId && !r.revokedAt) r.revokedAt = now;
  }
  async revokeBySession(sessionId: string, now: Date) {
    for (const r of this.items.values()) if (r.sessionId === sessionId && !r.revokedAt) r.revokedAt = now;
  }
}

export class InMemoryAttempts implements LoginAttemptRepository {
  readonly items: { emailKey: string; userId: string | null; ipAddress: string; outcome: LoginOutcome; createdAt: Date }[] = [];
  async record(a: { emailKey: string; userId: string | null; ipAddress: string; outcome: LoginOutcome; createdAt: Date }) {
    this.items.push(a);
  }
  async countRecentFailures(emailKey: string, since: Date) {
    return this.items.filter((a) => a.emailKey === emailKey && a.outcome !== LoginOutcome.Success && a.createdAt >= since).length;
  }
}

export class InMemoryRecoveryCodes implements RecoveryCodeRepository {
  readonly items: { id: string; userId: string; hash: string; usedAt: Date | null }[] = [];
  async replaceAll(userId: string, hashes: { id: string; hash: string }[]) {
    for (let i = this.items.length - 1; i >= 0; i--) if (this.items[i].userId === userId) this.items.splice(i, 1);
    for (const h of hashes) this.items.push({ id: h.id, userId, hash: h.hash, usedAt: null });
  }
  async deleteAll(userId: string) {
    await this.replaceAll(userId, []);
  }
  async listUnused(userId: string) {
    return this.items.filter((i) => i.userId === userId && !i.usedAt).map((i) => ({ id: i.id, hash: i.hash }));
  }
  async consume(id: string, now: Date) {
    const item = this.items.find((i) => i.id === id);
    if (!item || item.usedAt) return false;
    item.usedAt = now;
    return true;
  }
  async countUnused(userId: string) {
    return (await this.listUnused(userId)).length;
  }
}

/** Hachage factice déterministe ; compte les appels à verifyDummy (anti-énumération). */
export class FakeHasher implements PasswordHasher {
  dummyCalls = 0;
  async hash(plain: string) {
    return `hash(${plain})`;
  }
  async verify(hash: string, plain: string) {
    return hash === `hash(${plain})`;
  }
  async verifyDummy() {
    this.dummyCalls += 1;
  }
}

export class FakeAccessTokens implements AccessTokenService {
  async issue(claims: AccessTokenClaims, ttlMs: number, now: Date) {
    const expiresAt = new Date(now.getTime() + ttlMs);
    const droits = Buffer.from(JSON.stringify(claims.droits)).toString('base64url');
    return { token: `at|${claims.sub}|${claims.sid}|${claims.amr.join(',')}|${expiresAt.getTime()}|${claims.plateforme}|${droits}`, expiresAt };
  }
  async verify(token: string, now: Date): Promise<AccessTokenClaims | null> {
    const [kind, sub, sid, amr, exp, plateforme, droits] = token.split('|');
    if (kind !== 'at' || Number(exp) <= now.getTime()) return null;
    return { sub, sid, amr: amr.split(','), plateforme: plateforme as Plateforme, droits: JSON.parse(Buffer.from(droits, 'base64url').toString()) };
  }
}

/** Empreinte factice OPAQUE (hexadécimal) : ne contient pas le jeton en clair, comme un vrai SHA-256. */
export const fakeHash = (token: string) => `sha:${Buffer.from(token).toString('hex')}`;

export class FakeRefreshFactory implements RefreshTokenFactory {
  private counter = 0;
  generate() {
    this.counter += 1;
    return { token: `rt-${this.counter}`, hash: this.hashOf(`rt-${this.counter}`) };
  }
  hashOf(token: string) {
    return fakeHash(token);
  }
}

export class MutableClock implements Clock {
  constructor(public current = new Date('2026-10-20T08:00:00Z')) {}
  now() {
    return this.current;
  }
  advance(ms: number) {
    this.current = new Date(this.current.getTime() + ms);
  }
}

export class SequentialIds implements IdGenerator {
  private n = 0;
  next() {
    this.n += 1;
    return `id-${String(this.n).padStart(4, '0')}`;
  }
}

export const actor = (over: Partial<ActorContext> = {}): ActorContext => ({
  userId: null,
  sessionId: null,
  ipAddress: '10.0.0.1',
  device: 'Mozilla/5.0 test',
  ...over,
});

export type RecordedAudit = AuditRecord;

/** Demandes de validation à deux en mémoire (copie à la lecture, comme une base : pas d'état partagé par référence). */
export class InMemoryAdminRequests implements AdminRequestRepository {
  readonly items = new Map<string, AdminRequest>();
  async save(request: AdminRequest) {
    this.items.set(request.id, AdminRequest.restore(request.toProps()));
  }
  async findById(id: string) {
    const found = this.items.get(id);
    return found ? AdminRequest.restore(found.toProps()) : null;
  }
  async lockById(id: string) {
    return this.findById(id);
  }
  async findPending(kind: AdminRequestKind, subjectKey: string) {
    const found = [...this.items.values()].find((r) => r.kind === kind && r.subjectKey === subjectKey && r.toProps().status === AdminRequestStatus.Pending);
    return found ? AdminRequest.restore(found.toProps()) : null;
  }
  async listRecent(limit: number) {
    return [...this.items.values()]
      .sort((a, b) => b.toProps().requestedAt.getTime() - a.toProps().requestedAt.getTime())
      .slice(0, limit)
      .map((r) => AdminRequest.restore(r.toProps()));
  }
}

/** Alertes du compte de secours en mémoire ; les destinataires sont lus dans les comptes en mémoire (D93, CPT4-5). */
export class InMemoryEmergencyAlerts implements EmergencyAlertRepository {
  readonly items = new Map<string, EmergencyAlert>();
  constructor(private readonly users: InMemoryUsers) {}
  async save(alert: EmergencyAlert) {
    this.items.set(alert.id, EmergencyAlert.restore(alert.toProps()));
  }
  async lockById(id: string) {
    const found = this.items.get(id);
    return found ? EmergencyAlert.restore(found.toProps()) : null;
  }
  async listOpen(limit: number) {
    return [...this.items.values()]
      .map((a) => a.toProps())
      .filter((a) => a.acknowledgedAt === null)
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
      .slice(0, limit)
      .map((a) => {
        const user = this.users.items.get(a.userId);
        return {
          id: a.id,
          occurredAt: a.occurredAt,
          plateforme: a.plateforme,
          ipAddress: a.ipAddress,
          device: a.device,
          user: user ? { id: user.id, email: user.email.value, displayName: user.displayName } : null,
        };
      });
  }
  async recipients(exceptUserId: string) {
    return [...this.users.items.values()]
      .filter((u) => u.id !== exceptUserId && u.status === UserStatus.Active && porteUnRoleDAdministration(this.users.roles.get(u.id) ?? []))
      .map((u) => ({ userId: u.id, email: u.email.value, displayName: u.displayName }));
  }
}

/** Envoi d'e-mails qui retient les messages (et peut échouer sur demande). */
export class RecordingEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];
  failFor = new Set<string>();
  async send(message: EmailMessage): Promise<EmailResult> {
    if (this.failFor.has(message.to)) return { ok: false, reason: 'UNAVAILABLE' };
    this.sent.push(message);
    return { ok: true };
  }
}

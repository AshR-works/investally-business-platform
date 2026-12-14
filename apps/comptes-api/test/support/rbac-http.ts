import { AccessTokenService, ACCESS_TOKEN_SERVICE } from '../../src/modules/iam/application/ports';
import { CreateUserUseCase } from '../../src/modules/iam/application/create-user.use-case';
import { Plateforme, ROLES, RoleCode, droitsPourPlateforme, peutEntrerAvecRoles, resolveGrants } from '@investally/acces';
import { SYSTEM_ACTOR, TEST_PASSWORD, TestApp, startTestApp, uniqueEmail } from './test-app';

export interface ApiResponse {
  status: number;
  headers: Headers;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  /** Corps brut de la réponse (fichiers téléchargés). */
  bytes: Buffer;
}

/** Client HTTP minimal. `ip` simule le client réel derrière le proxy (TRUST_PROXY=loopback) : une limite par IP par scénario. */
export class Api {
  constructor(private readonly baseUrl: string) {}

  async call(
    method: string,
    path: string,
    options: { token?: string; body?: unknown; raw?: { type: string; data: Buffer }; ip?: string; headers?: Record<string, string>; cookie?: string } = {},
  ): Promise<ApiResponse> {
    const headers: Record<string, string> = { 'user-agent': 'recette-rbac', ...originePourAuth(path), ...options.headers };
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.raw) headers['content-type'] = options.raw.type;
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    if (options.cookie) headers.cookie = options.cookie;
    if (options.ip) headers['x-forwarded-for'] = options.ip;
    const payload = options.raw ? new Uint8Array(options.raw.data) : options.body === undefined ? undefined : JSON.stringify(options.body);
    const res = await fetch(`${this.baseUrl}${path}`, { method, headers, body: payload });
    const bytes = Buffer.from(await res.arrayBuffer());
    const text = bytes.toString('utf8');
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, headers: res.headers, body, bytes };
  }
}

/** Origines de développement des plateformes (dev et tests : `PLATFORM_ORIGINS` par défaut, voir platform/plateformes-config.ts). */
export const ORIGINES: Readonly<Record<Plateforme, string>> = {
  [Plateforme.Crm]: 'http://127.0.0.1:3000',
  [Plateforme.Rh]: 'http://127.0.0.1:3002',
  [Plateforme.Administration]: 'http://127.0.0.1:3003',
  [Plateforme.Finance]: 'http://127.0.0.1:3004',
  [Plateforme.Assets]: 'http://127.0.0.1:3005',
};

/**
 * Un navigateur envoie toujours son origine sur la connexion et le rafraîchissement ; la plateforme s'en déduit (D82). Les
 * tests visent la RH par défaut ; un test passe `headers: { origin }` pour une autre plateforme, ou une origine vide pour
 * simuler son absence.
 */
function originePourAuth(path: string): Record<string, string> {
  return /^\/api\/v1\/auth\/(login|refresh)\b/.test(path) ? { origin: ORIGINES[Plateforme.Rh] } : {};
}

/**
 * Plateforme la plus utile pour éprouver les droits d'un compte : l'Administration s'il peut y entrer (compte d'administration, D93),
 * sinon la Finance pour un compte qui n'a que des rôles Finance (D100, il n'entre pas dans la RH), sinon la RH.
 */
export function plateformeDeTest(roles: readonly RoleCode[]): Plateforme {
  const grants = roles.flatMap((role) => resolveGrants(role));
  if (peutEntrerAvecRoles(roles, grants, Plateforme.Administration)) return Plateforme.Administration;
  if (!peutEntrerAvecRoles(roles, grants, Plateforme.Rh) && peutEntrerAvecRoles(roles, grants, Plateforme.Finance)) return Plateforme.Finance;
  return Plateforme.Rh;
}

export async function startRbacApp(): Promise<{ t: TestApp; api: Api }> {
  // Derrière le proxy Next.js : l'IP cliente vient de X-Forwarded-For (et le test la fait varier par scénario).
  process.env.TRUST_PROXY = 'loopback';
  const t = await startTestApp();
  return { t, api: new Api(t.baseUrl) };
}

export async function createUserWithRoles(t: TestApp, roles: RoleCode[], options: { email?: string; managerId?: string | null; name?: string } = {}) {
  const email = options.email ?? uniqueEmail(roles[0].toLowerCase());
  const { id } = await t.get(CreateUserUseCase).execute({
    email,
    displayName: options.name ?? 'Utilisateur Test',
    password: TEST_PASSWORD,
    roles,
    managerId: options.managerId ?? null,
    actor: SYSTEM_ACTOR,
  });
  return { id, email };
}

/**
 * Session « MFA vérifié » obtenue sans recalculer de TOTP (le parcours TOTP est testé à part en S3.2) :
 * connexion réelle, session marquée vérifiée en base, jeton `pwd+otp` émis par le vrai service de jetons.
 */
export async function mfaSession(t: TestApp, api: Api, email: string, ip = '127.0.0.1', mfaAgeMs = 0, plateforme?: Plateforme) {
  const roles = (await t.prisma.db.userRole.findMany({ where: { user: { emailKey: email.toLowerCase() } }, include: { role: true } }))
    .map((r) => r.role.code as RoleCode)
    .filter((code) => ROLES.some((role) => role.code === code));
  const cible = plateforme ?? plateformeDeTest(roles);
  const login = await api.call('POST', '/api/v1/auth/login', { body: { email, password: TEST_PASSWORD }, ip, headers: { origin: ORIGINES[cible] } });
  if (login.status !== 200) throw new Error(`connexion impossible pour ${email} : ${login.status}`);
  const { userId, sessionId } = login.body as { userId: string; sessionId: string };
  const verifiedAt = new Date(Date.now() - mfaAgeMs);
  await t.prisma.db.userSession.update({ where: { id: sessionId }, data: { mfaVerified: true, mfaVerifiedAt: verifiedAt } });
  const droits = droitsPourPlateforme(
    roles.flatMap((role) => resolveGrants(role)),
    cible,
  );
  const issued = await (t.get(ACCESS_TOKEN_SERVICE as never) as AccessTokenService).issue(
    { sub: userId, sid: sessionId, amr: ['pwd', 'otp'], plateforme: cible, droits },
    15 * 60_000,
    new Date(),
  );
  return { token: issued.token, userId, sessionId, plateforme: cible, passwordOnlyToken: login.body.accessToken as string };
}

/**
 * Ajoute un rôle directement en base, sans passer par les règles (D93 interdit le cumul d'un rôle d'administration et
 * d'un rôle métier) : simule une donnée héritée pour éprouver les défenses suivantes (garde de plateforme).
 */
export async function grantRoleDirectly(t: TestApp, userId: string, role: RoleCode): Promise<void> {
  const { id } = await t.prisma.db.role.findUniqueOrThrow({ where: { code: role } });
  await t.prisma.db.userRole.create({ data: { userId, roleId: id } });
}

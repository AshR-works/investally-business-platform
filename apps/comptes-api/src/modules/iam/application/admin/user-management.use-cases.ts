import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../../audit';
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
  SESSION_REPOSITORY,
  SessionRepository,
  USER_REPOSITORY,
  UserRepository,
} from '../../domain/auth-repositories';
import { MAX_HIERARCHY_DEPTH, createsCycle } from '../../domain/hierarchy';
import { porteUnRoleAdministrateur, porteUnRoleDAdministration } from '@investally/acces';
import { AdminRequestKind } from '../../domain/admin-request';
import { AdminRequestGate, PendingRequestResult, ViaRequest } from './admin-request-gate';
import { UserStatus } from '../../domain/user';
import { parseRoles } from './invitations.use-cases';
import { UserView, toUserView } from './user-view';

/** Toute opération qui peut retirer un administrateur des comptes actif passe par cette vérification, sous verrou. */
async function assertNotLastAdministrator(users: UserRepository): Promise<void> {
  await users.lockAdministratorInvariant();
  if ((await users.countActiveAdministrators()) <= 1) {
    throw new DomainError('INVARIANT_VIOLATION', 'Opération refusée : il doit toujours rester au moins un administrateur des comptes actif');
  }
}

/** Modification d'un utilisateur : nom et/ou responsable (`null` retire le responsable, absent laisse inchangé). */
export interface UpdateUserCommand {
  userId: string;
  displayName?: string;
  /** `undefined` : inchangé ; `null` : retirer le responsable. */
  managerId?: string | null;
  actor: ActorContext;
}

/** Modifie le nom ou le responsable d'un utilisateur (refuse les cycles hiérarchiques) et trace avant/après. */
@Injectable()
export class UpdateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  /** Applique la modification, vérifie l'absence de cycle dans la hiérarchie et audite l'ancien et le nouvel état. */
  async execute(command: UpdateUserCommand): Promise<UserView> {
    if (command.displayName === undefined && command.managerId === undefined) {
      throw new DomainError('VALIDATION', 'Rien à modifier : indiquez un nom ou un responsable');
    }
    return this.unitOfWork.run(async () => {
      const user = await this.users.lockById(command.userId);
      if (!user) throw new DomainError('NOT_FOUND', 'Utilisateur introuvable');
      const before = { displayName: user.displayName, managerId: user.managerId };

      if (command.displayName !== undefined) user.rename(command.displayName);
      if (command.managerId !== undefined) {
        if (command.managerId !== null) {
          if (!(await this.users.findById(command.managerId))) throw new DomainError('NOT_FOUND', 'Responsable introuvable');
          const ancestors = await this.users.managerChainOf(command.managerId, MAX_HIERARCHY_DEPTH + 1);
          if (ancestors.length > MAX_HIERARCHY_DEPTH) throw new DomainError('INVARIANT_VIOLATION', 'Hiérarchie trop profonde ou corrompue');
          if (createsCycle(user.id, command.managerId, ancestors)) {
            throw new DomainError('INVARIANT_VIOLATION', 'Ce rattachement créerait un cycle dans la hiérarchie');
          }
        }
        user.assignManager(command.managerId);
      }
      await this.users.save(user);
      await this.audit.record({
        actor: command.actor,
        module: 'iam',
        entityType: 'User',
        entityId: user.id,
        action: AuditAction.Update,
        oldValue: before,
        newValue: { displayName: user.displayName, managerId: user.managerId },
      });
      return toUserView(user, await this.users.roleCodesOf(user.id));
    });
  }
}

/** Désactive (ou réactive) un compte. La désactivation coupe immédiatement toutes les sessions et tous les jetons. */
@Injectable()
export class SetUserStatusUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly gate: AdminRequestGate,
  ) {}

  /**
   * Désactive (sessions et jetons coupés aussitôt) ou réactive un compte ; jamais soi-même, jamais le dernier
   * administrateur actif. Réactiver un administrateur attend l'accord d'un second administrateur ; la désactivation
   * reste immédiate, pour couper vite un compte suspect (D93).
   */
  async execute(command: { userId: string; enabled: boolean; actor: ActorContext } & ViaRequest): Promise<UserView | PendingRequestResult> {
    if (!command.enabled && command.actor.userId !== null && command.actor.userId === command.userId) {
      throw new DomainError('FORBIDDEN', 'Vous ne pouvez pas désactiver votre propre compte');
    }
    return this.unitOfWork.run(async () => {
      if (command.viaRequest) await command.viaRequest.settle();
      const now = this.clock.now();
      const user = await this.users.lockById(command.userId);
      if (!user) throw new DomainError('NOT_FOUND', 'Utilisateur introuvable');
      const before = user.status;

      let sessionsRevoked = 0;
      const roles = await this.users.roleCodesOf(user.id);
      if (command.enabled) {
        if (user.status !== UserStatus.Active && porteUnRoleDAdministration(roles) && !command.viaRequest) {
          return this.gate.submit({ kind: AdminRequestKind.Reactivation, subjectKey: user.id, targetUserId: user.id, payload: {}, actor: command.actor });
        }
        user.enable();
      } else {
        if (porteUnRoleAdministrateur(roles) && user.status === UserStatus.Active) await assertNotLastAdministrator(this.users);
        user.disable();
        const revoked = await this.sessions.revokeAllOfUserExcept(user.id, null, now, 'Compte désactivé');
        for (const sessionId of revoked) await this.refreshTokens.revokeBySession(sessionId, now);
        sessionsRevoked = revoked.length;
      }
      await this.users.save(user);
      await this.audit.record({
        actor: command.actor,
        module: 'iam',
        entityType: 'User',
        entityId: user.id,
        action: AuditAction.Update,
        oldValue: { status: before },
        newValue: { status: user.status, sessionsRevoked, ...(command.viaRequest ? { requestId: command.viaRequest.id } : {}) },
      });
      return toUserView(user, roles);
    });
  }
}

/**
 * Remplace les rôles d'un utilisateur. Interdit pour soi-même (aucune auto-élévation), refusé s'il retire le dernier
 * administrateur des comptes actif. Attribuer ou retirer un rôle d'administration attend l'accord d'un second
 * administrateur (D93) ; les autres changements s'appliquent aussitôt (droits résolus à chaque requête).
 */
@Injectable()
export class AssignRolesUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    private readonly gate: AdminRequestGate,
  ) {}

  /**
   * Remplace les rôles d'un utilisateur : jamais les siens, jamais au point de supprimer le dernier administrateur ;
   * audite avant/après.
   */
  async execute(command: { userId: string; roles: readonly string[]; actor: ActorContext } & ViaRequest): Promise<UserView | PendingRequestResult> {
    if (command.actor.userId !== null && command.actor.userId === command.userId) {
      throw new DomainError('FORBIDDEN', 'Vous ne pouvez pas modifier vos propres rôles : un autre administrateur doit le faire');
    }
    const roles = parseRoles(command.roles);

    return this.unitOfWork.run(async () => {
      if (command.viaRequest) await command.viaRequest.settle();
      const user = await this.users.lockById(command.userId);
      if (!user) throw new DomainError('NOT_FOUND', 'Utilisateur introuvable');

      const before = await this.users.roleCodesOf(user.id);
      const removesAdministrator = porteUnRoleAdministrateur(before) && !porteUnRoleAdministrateur(roles);
      if (removesAdministrator && user.status === UserStatus.Active) await assertNotLastAdministrator(this.users);

      const unchanged = before.length === roles.length && before.every((role) => roles.includes(role));
      if (!unchanged && (porteUnRoleDAdministration(before) || porteUnRoleDAdministration(roles)) && !command.viaRequest) {
        return this.gate.submit({
          kind: AdminRequestKind.RoleChange,
          subjectKey: user.id,
          targetUserId: user.id,
          payload: { roles: [...roles].sort() },
          actor: command.actor,
        });
      }

      await this.users.replaceRoles(user.id, roles, command.actor.userId);
      await this.audit.record({
        actor: command.actor,
        module: 'iam',
        entityType: 'User',
        entityId: user.id,
        action: AuditAction.RoleChange,
        oldValue: { roles: [...before].sort() },
        newValue: {
          roles: [...roles].sort(),
          added: roles.filter((role) => !before.includes(role)).sort(),
          removed: before.filter((role) => !roles.includes(role)).sort(),
          ...(command.viaRequest ? { requestId: command.viaRequest.id } : {}),
        },
      });
      return toUserView(user, roles);
    });
  }
}

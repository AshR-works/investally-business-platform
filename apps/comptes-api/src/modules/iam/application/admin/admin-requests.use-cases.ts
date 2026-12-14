import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { widestScope } from '@investally/acces';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../../audit';
import { ADMIN_REQUEST_REPOSITORY, AdminRequest, AdminRequestKind, AdminRequestRepository, PERMISSION_OF_KIND } from '../../domain/admin-request';
import { USER_REPOSITORY, UserRepository } from '../../domain/auth-repositories';
import { ResetMfaUseCase } from '../mfa-management.use-cases';
import type { AccessContext } from '../access-types';
import { AdminRequestView, ApprovedRequest, toAdminRequestView } from './admin-request-gate';
import { InviteUserUseCase } from './invitations.use-cases';
import { IssuePasswordResetUseCase } from './password-reset.use-cases';
import { AssignRolesUseCase, SetUserStatusUseCase } from './user-management.use-cases';

/** Au plus 100 demandes listées : l'écran montre les demandes en cours et les plus récentes. */
const LIST_LIMIT = 100;

/** Personne citée dans une demande : nom et adresse, pour que l'approbateur sache sur qui il statue. */
export interface PersonLabel {
  id: string;
  displayName: string;
  email: string;
}

/** Demande listée, avec le nom de son auteur, de son approbateur éventuel et du compte visé. */
export interface AdminRequestListItem extends AdminRequestView {
  requester: PersonLabel | null;
  target: PersonLabel | null;
  decider: PersonLabel | null;
}

/** Vérifie que l'acteur détient la permission qu'exige l'opération demandée (défense en profondeur). */
function assertMayDecide(access: AccessContext, kind: AdminRequestKind): void {
  if (widestScope(access.grants, PERMISSION_OF_KIND[kind]) === null) {
    throw new DomainError('FORBIDDEN', "Vous n'avez pas le droit de trancher ce type de demande");
  }
}

/** Liste les demandes de validation à deux, les plus récentes d'abord, avec les personnes concernées. */
@Injectable()
export class ListAdminRequestsHandler {
  constructor(
    @Inject(ADMIN_REQUEST_REPOSITORY) private readonly requests: AdminRequestRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<AdminRequestListItem[]> {
    const now = this.clock.now();
    const requests = await this.requests.listRecent(LIST_LIMIT);
    const ids = new Set<string>();
    for (const request of requests) {
      const props = request.toProps();
      ids.add(props.requestedBy);
      if (props.targetUserId) ids.add(props.targetUserId);
      if (props.decidedBy) ids.add(props.decidedBy);
    }
    const people = new Map(
      (await this.users.findManyByIds([...ids])).map((user) => [user.id, { id: user.id, displayName: user.displayName, email: user.email.value }]),
    );
    const label = (id: string | null): PersonLabel | null => (id ? (people.get(id) ?? null) : null);
    return requests.map((request) => {
      const view = toAdminRequestView(request, now);
      return { ...view, requester: label(view.requestedBy), target: label(view.targetUserId), decider: label(view.decidedBy) };
    });
  }
}

/**
 * Approuve une demande et rejoue l'opération au nom de l'approbateur (D93, CPT4-2) : jamais par l'auteur, jamais une
 * demande close ou expirée, et seulement avec la permission de l'opération. La demande passe à « approuvée » dans la
 * transaction de l'opération : si l'opération échoue (dernier administrateur, compte modifié entre-temps), la demande
 * reste en attente.
 */
@Injectable()
export class ApproveAdminRequestUseCase {
  constructor(
    @Inject(ADMIN_REQUEST_REPOSITORY) private readonly requests: AdminRequestRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly assignRoles: AssignRolesUseCase,
    private readonly setStatus: SetUserStatusUseCase,
    private readonly inviteUser: InviteUserUseCase,
    private readonly resetMfa: ResetMfaUseCase,
    private readonly issueReset: IssuePasswordResetUseCase,
  ) {}

  async execute(command: { requestId: string; access: AccessContext; actor: ActorContext }): Promise<{ request: AdminRequestView }> {
    const approverId = command.actor.userId;
    if (approverId === null) throw new DomainError('FORBIDDEN', 'Une approbation exige un administrateur identifié');

    // Lecture préalable (sans verrou) pour savoir quelle opération rejouer ; tout est revérifié sous verrou dans `settle`.
    const preview = await this.requests.findById(command.requestId);
    if (!preview) throw new DomainError('NOT_FOUND', 'Demande introuvable');
    assertMayDecide(command.access, preview.kind);
    // Refus immédiat et lisible (auteur, demande close ou expirée) avant de toucher au compte visé.
    AdminRequest.restore(preview.toProps()).approve(approverId, this.clock.now());

    const state: { approved: AdminRequest | null } = { approved: null };
    const via: ApprovedRequest = {
      id: preview.id,
      settle: async () => {
        const now = this.clock.now();
        const locked = await this.requests.lockById(preview.id);
        if (!locked) throw new DomainError('NOT_FOUND', 'Demande introuvable');
        locked.approve(approverId, now);
        await this.requests.save(locked);
        await this.audit.record({
          actor: command.actor,
          module: 'iam',
          entityType: 'AdminRequest',
          entityId: locked.id,
          action: AuditAction.Update,
          oldValue: { status: 'PENDING' },
          newValue: { status: 'APPROVED', kind: locked.kind, targetUserId: locked.targetUserId, requestedBy: locked.requestedBy },
        });
        state.approved = locked;
      },
    };

    await this.replay(preview, via, command);
    // Garde-fou de programmation : toute opération rejouée doit appeler `settle()` dans sa transaction.
    if (!state.approved) throw new Error('Demande approuvée sans passage par settle()');
    return { request: toAdminRequestView(state.approved, this.clock.now()) };
  }

  /** Rejoue l'opération demandée, telle qu'elle a été demandée, au nom de l'approbateur. */
  private async replay(request: AdminRequest, via: ApprovedRequest, command: { access: AccessContext; actor: ActorContext }): Promise<void> {
    const target = request.targetUserId ?? '';
    const payload = request.payload as Record<string, unknown>;
    switch (request.kind) {
      case AdminRequestKind.RoleChange:
        await this.assignRoles.execute({ userId: target, roles: payload.roles as string[], actor: command.actor, viaRequest: via });
        return;
      case AdminRequestKind.Reactivation:
        await this.setStatus.execute({ userId: target, enabled: true, actor: command.actor, viaRequest: via });
        return;
      case AdminRequestKind.MfaReset:
        await this.resetMfa.execute({ targetUserId: target, actor: command.actor, viaRequest: via });
        return;
      case AdminRequestKind.PasswordReset:
        await this.issueReset.execute({ userId: target, actor: command.actor, viaRequest: via });
        return;
      case AdminRequestKind.Invitation:
        await this.inviteUser.execute({
          email: payload.email as string,
          displayName: payload.displayName as string,
          roles: payload.roles as string[],
          managerId: (payload.managerId as string | null) ?? null,
          access: command.access,
          actor: command.actor,
          viaRequest: via,
        });
        return;
    }
  }
}

/** Refuse ou annule une demande : rien n'est appliqué ; la décision est auditée. */
@Injectable()
export class CloseAdminRequestUseCase {
  constructor(
    @Inject(ADMIN_REQUEST_REPOSITORY) private readonly requests: AdminRequestRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** `reject` : par un autre administrateur que l'auteur ; `cancel` : par l'auteur seul. */
  async execute(command: {
    requestId: string;
    decision: 'reject' | 'cancel';
    access: AccessContext;
    actor: ActorContext;
  }): Promise<{ request: AdminRequestView }> {
    const actorId = command.actor.userId;
    if (actorId === null) throw new DomainError('FORBIDDEN', 'Cette action exige un administrateur identifié');
    return this.unitOfWork.run(async () => {
      const now = this.clock.now();
      const request = await this.requests.lockById(command.requestId);
      if (!request) throw new DomainError('NOT_FOUND', 'Demande introuvable');
      assertMayDecide(command.access, request.kind);
      if (command.decision === 'reject') request.reject(actorId, now);
      else request.cancel(actorId, now);
      await this.requests.save(request);
      const status = request.statusAt(now);
      await this.audit.record({
        actor: command.actor,
        module: 'iam',
        entityType: 'AdminRequest',
        entityId: request.id,
        action: AuditAction.Update,
        oldValue: { status: 'PENDING' },
        newValue: { status, kind: request.kind, targetUserId: request.targetUserId, requestedBy: request.requestedBy },
      });
      return { request: toAdminRequestView(request, now) };
    });
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, ID_GENERATOR, IdGenerator, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../../audit';
import { ADMIN_REQUEST_REPOSITORY, AdminRequest, AdminRequestKind, AdminRequestPayload, AdminRequestRepository } from '../../domain/admin-request';

/** Représentation publique d'une demande de validation à deux. */
export interface AdminRequestView {
  id: string;
  kind: AdminRequestKind;
  /** Statut à l'instant de la lecture : une demande échue apparaît « EXPIRED » même avant d'être marquée. */
  status: string;
  targetUserId: string | null;
  payload: AdminRequestPayload;
  requestedBy: string;
  requestedAt: string;
  expiresAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
}

/** Réponse d'une opération mise en attente : rien n'est appliqué tant qu'un second administrateur n'a pas approuvé. */
export interface PendingRequestResult {
  pending: true;
  request: AdminRequestView;
}

/** Vrai si le résultat d'une opération est une demande mise en attente (et non l'opération appliquée). */
export const isPending = (result: unknown): result is PendingRequestResult =>
  typeof result === 'object' && result !== null && (result as { pending?: unknown }).pending === true;

/**
 * Demande approuvée qui rejoue une opération (D93, CPT4-2). L'opération appelle `settle()` au DÉBUT de sa propre
 * transaction : la demande passe à « approuvée » dans la même transaction que l'effet (tout ou rien), et les e-mails
 * éventuels partent après la validation, hors transaction. Jamais construit depuis une requête HTTP.
 */
export interface ApprovedRequest {
  id: string;
  settle(): Promise<void>;
}

/** Champ optionnel des commandes soumises à la validation à deux : absent, l'opération touchant un administrateur est mise en attente. */
export interface ViaRequest {
  viaRequest?: ApprovedRequest;
}

/** Transforme une demande en représentation publique, avec son statut à l'instant `now`. */
export function toAdminRequestView(request: AdminRequest, now: Date): AdminRequestView {
  const props = request.toProps();
  return {
    id: props.id,
    kind: props.kind,
    status: request.statusAt(now),
    targetUserId: props.targetUserId,
    payload: props.payload,
    requestedBy: props.requestedBy,
    requestedAt: props.requestedAt.toISOString(),
    expiresAt: props.expiresAt.toISOString(),
    decidedBy: props.decidedBy,
    decidedAt: props.decidedAt ? props.decidedAt.toISOString() : null,
  };
}

/**
 * Point d'entrée de la validation à deux (D93, CPT4-2) : au lieu d'appliquer l'opération, la met en attente d'un second
 * administrateur. Une seule demande en cours par sujet et par opération ; une demande échue est d'abord marquée expirée.
 */
@Injectable()
export class AdminRequestGate {
  constructor(
    @Inject(ADMIN_REQUEST_REPOSITORY) private readonly requests: AdminRequestRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  /** Enregistre la demande et l'audite ; refuse un doublon encore en cours. */
  async submit(input: {
    kind: AdminRequestKind;
    subjectKey: string;
    targetUserId: string | null;
    payload: AdminRequestPayload;
    actor: ActorContext;
  }): Promise<PendingRequestResult> {
    const requestedBy = input.actor.userId;
    // Une demande sans auteur identifié ne pourrait pas être refusée à son auteur lors de l'approbation.
    if (requestedBy === null) throw new DomainError('FORBIDDEN', 'Une demande de validation à deux exige un administrateur identifié');
    return this.unitOfWork.run(async () => {
      const now = this.clock.now();
      const existing = await this.requests.findPending(input.kind, input.subjectKey);
      if (existing?.isOpen(now)) {
        throw new DomainError('CONFLICT', "Une demande identique attend déjà l'accord d'un second administrateur");
      }
      if (existing) {
        existing.markExpired(now);
        await this.requests.save(existing);
      }
      const request = AdminRequest.submit({
        id: this.ids.next(),
        kind: input.kind,
        subjectKey: input.subjectKey,
        targetUserId: input.targetUserId,
        payload: input.payload,
        requestedBy,
        now,
      });
      await this.requests.save(request);
      await this.audit.record({
        actor: input.actor,
        module: 'iam',
        entityType: 'AdminRequest',
        entityId: request.id,
        action: AuditAction.Create,
        newValue: { kind: request.kind, targetUserId: request.targetUserId, payload: request.payload, expiresAt: request.expiresAt.toISOString() },
      });
      return { pending: true, request: toAdminRequestView(request, now) };
    });
  }
}

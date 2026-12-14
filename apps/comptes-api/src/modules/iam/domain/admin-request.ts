import { DomainError } from '@investally/noyau';

/**
 * Validation à deux (D93, CPT4-2) : un changement sensible touchant un administrateur ne s'applique qu'après l'accord
 * d'un SECOND administrateur. La demande garde l'opération voulue ; l'approbation la rejoue au nom de l'approbateur.
 */

/** Une demande non tranchée expire au bout de 72 heures (D93). */
export const ADMIN_REQUEST_TTL_MS = 72 * 60 * 60 * 1000;

/** Opérations soumises à la validation à deux. */
export enum AdminRequestKind {
  /** Attribuer ou retirer un rôle d'administration (à quiconque). */
  RoleChange = 'ROLE_CHANGE',
  /** Inviter un compte qui recevra un rôle d'administration. */
  Invitation = 'INVITATION',
  /** Réinitialiser le second facteur d'un administrateur. */
  MfaReset = 'MFA_RESET',
  /** Envoyer un lien de réinitialisation du mot de passe à un administrateur. */
  PasswordReset = 'PASSWORD_RESET',
  /** Réactiver un administrateur désactivé (la désactivation, elle, reste immédiate). */
  Reactivation = 'REACTIVATION',
}

export enum AdminRequestStatus {
  Pending = 'PENDING',
  Approved = 'APPROVED',
  Rejected = 'REJECTED',
  Cancelled = 'CANCELLED',
  Expired = 'EXPIRED',
}

/** Permission qu'exige l'opération : celui qui demande comme celui qui approuve doivent la détenir. */
export const PERMISSION_OF_KIND: Readonly<Record<AdminRequestKind, string>> = {
  [AdminRequestKind.RoleChange]: 'iam.user.assign_role',
  [AdminRequestKind.Invitation]: 'iam.user.create',
  [AdminRequestKind.MfaReset]: 'iam.user.reset_mfa',
  [AdminRequestKind.PasswordReset]: 'iam.user.reset_password',
  [AdminRequestKind.Reactivation]: 'iam.user.disable',
};

/** Contenu propre à chaque opération : de quoi la rejouer telle qu'elle a été demandée. */
export type AdminRequestPayload =
  { roles: string[] } | { email: string; displayName: string; roles: string[]; managerId: string | null } | Record<string, never>;

export interface AdminRequestProps {
  id: string;
  kind: AdminRequestKind;
  status: AdminRequestStatus;
  /** Ce sur quoi porte la demande : l'identifiant du compte, ou la clé de l'adresse invitée. Une seule demande en cours par sujet et par opération. */
  subjectKey: string;
  /** Compte visé ; `null` pour une invitation (le compte n'existe pas encore). */
  targetUserId: string | null;
  payload: AdminRequestPayload;
  requestedBy: string;
  requestedAt: Date;
  expiresAt: Date;
  decidedBy: string | null;
  decidedAt: Date | null;
}

/** Demande de validation à deux : créée en attente, tranchée une seule fois (approuvée, refusée, annulée ou expirée). */
export class AdminRequest {
  private constructor(private props: AdminRequestProps) {}

  static submit(input: {
    id: string;
    kind: AdminRequestKind;
    subjectKey: string;
    targetUserId: string | null;
    payload: AdminRequestPayload;
    requestedBy: string;
    now: Date;
  }): AdminRequest {
    return new AdminRequest({
      id: input.id,
      kind: input.kind,
      status: AdminRequestStatus.Pending,
      subjectKey: input.subjectKey,
      targetUserId: input.targetUserId,
      payload: input.payload,
      requestedBy: input.requestedBy,
      requestedAt: input.now,
      expiresAt: new Date(input.now.getTime() + ADMIN_REQUEST_TTL_MS),
      decidedBy: null,
      decidedAt: null,
    });
  }

  static restore(props: AdminRequestProps): AdminRequest {
    return new AdminRequest({ ...props });
  }

  get id(): string {
    return this.props.id;
  }
  get kind(): AdminRequestKind {
    return this.props.kind;
  }
  get subjectKey(): string {
    return this.props.subjectKey;
  }
  get targetUserId(): string | null {
    return this.props.targetUserId;
  }
  get payload(): AdminRequestPayload {
    return this.props.payload;
  }
  get requestedBy(): string {
    return this.props.requestedBy;
  }
  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  /** Statut vu à l'instant `now` : une demande en attente dont l'échéance est passée est expirée, même avant d'être marquée. */
  statusAt(now: Date): AdminRequestStatus {
    if (this.props.status === AdminRequestStatus.Pending && now.getTime() >= this.props.expiresAt.getTime()) return AdminRequestStatus.Expired;
    return this.props.status;
  }

  /** Vrai si la demande peut encore être tranchée. */
  isOpen(now: Date): boolean {
    return this.statusAt(now) === AdminRequestStatus.Pending;
  }

  /**
   * Approuve : jamais par son auteur (sinon la règle des deux personnes n'existe pas), jamais une demande close ou
   * expirée.
   */
  approve(approverId: string, now: Date): void {
    if (approverId === this.props.requestedBy) {
      throw new DomainError('FORBIDDEN', 'Vous ne pouvez pas approuver votre propre demande : un autre administrateur doit le faire');
    }
    this.close(AdminRequestStatus.Approved, approverId, now);
  }

  /** Refuse : par un autre administrateur que l'auteur (l'auteur, lui, annule). */
  reject(deciderId: string, now: Date): void {
    if (deciderId === this.props.requestedBy) throw new DomainError('FORBIDDEN', 'Pour retirer votre propre demande, annulez-la');
    this.close(AdminRequestStatus.Rejected, deciderId, now);
  }

  /** Annule : seul l'auteur retire sa demande. */
  cancel(actorId: string, now: Date): void {
    if (actorId !== this.props.requestedBy) throw new DomainError('FORBIDDEN', "Seul l'auteur d'une demande peut l'annuler");
    this.close(AdminRequestStatus.Cancelled, actorId, now);
  }

  /** Marque expirée une demande dont l'échéance est passée (avant d'en accepter une nouvelle sur le même sujet). */
  markExpired(now: Date): void {
    if (this.statusAt(now) !== AdminRequestStatus.Expired || this.props.status !== AdminRequestStatus.Pending) return;
    this.props = { ...this.props, status: AdminRequestStatus.Expired, decidedAt: now };
  }

  private close(status: AdminRequestStatus, deciderId: string, now: Date): void {
    const current = this.statusAt(now);
    if (current === AdminRequestStatus.Expired) throw new DomainError('CONFLICT', 'Cette demande a expiré : elle doit être refaite');
    if (current !== AdminRequestStatus.Pending) throw new DomainError('CONFLICT', 'Cette demande a déjà été traitée');
    this.props = { ...this.props, status, decidedBy: deciderId, decidedAt: now };
  }

  toProps(): AdminRequestProps {
    return { ...this.props };
  }
}

/** Port de persistance des demandes de validation à deux. */
export interface AdminRequestRepository {
  /** Crée ou met à jour la demande. */
  save(request: AdminRequest): Promise<void>;
  /** Lit la demande sans la verrouiller, ou `null`. */
  findById(id: string): Promise<AdminRequest | null>;
  /** Lit la demande et la verrouille jusqu'à la fin de la transaction (deux approbations simultanées : une seule passe). */
  lockById(id: string): Promise<AdminRequest | null>;
  /** Demande encore marquée en attente pour ce sujet et cette opération (éventuellement expirée), ou `null`. */
  findPending(kind: AdminRequestKind, subjectKey: string): Promise<AdminRequest | null>;
  /** Les demandes les plus récentes d'abord, au plus `limit`. */
  listRecent(limit: number): Promise<AdminRequest[]>;
}

export const ADMIN_REQUEST_REPOSITORY = Symbol('AdminRequestRepository');

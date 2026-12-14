import { roleLabel } from '@investally/ui/lib/permissions';

/**
 * Validation à deux (D93, CPT4-2) : les opérations sensibles sur un compte d'administration (attribution ou retrait d'un
 * rôle d'administration, invitation d'un administrateur, réinitialisation de son second facteur ou de son mot de passe,
 * réactivation) ne s'appliquent pas tout de suite : le service des comptes répond 202 avec une demande, qu'un SECOND
 * administrateur approuve ou refuse. Le serveur fait foi : cette page ne fait qu'afficher et relayer.
 */
export type AdminRequestKind = 'ROLE_CHANGE' | 'INVITATION' | 'MFA_RESET' | 'PASSWORD_RESET' | 'REACTIVATION';
export type AdminRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED';

export interface PersonLabel {
  id: string;
  displayName: string;
  email: string;
}

export interface AdminRequestView {
  id: string;
  kind: AdminRequestKind;
  status: AdminRequestStatus;
  targetUserId: string | null;
  payload: { roles?: string[]; email?: string; displayName?: string };
  requestedBy: string;
  requestedAt: string;
  expiresAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
}

export interface AdminRequestListItem extends AdminRequestView {
  requester: PersonLabel | null;
  target: PersonLabel | null;
  decider: PersonLabel | null;
}

/** Réponse 202 du service des comptes : l'opération attend un second administrateur. */
export interface PendingResult {
  pending: true;
  request: AdminRequestView;
}
export const isPendingResult = (value: unknown): value is PendingResult =>
  typeof value === 'object' && value !== null && (value as { pending?: unknown }).pending === true;

/** Message affiché quand l'opération a été transformée en demande. */
export const PENDING_NOTICE = 'Demande enregistrée : un second administrateur doit l’approuver (page « Demandes »). Rien n’est appliqué d’ici là.';

export const KIND_LABELS: Record<AdminRequestKind, string> = {
  ROLE_CHANGE: 'Changement de rôles',
  INVITATION: 'Invitation d’un administrateur',
  MFA_RESET: 'Réinitialisation du second facteur',
  PASSWORD_RESET: 'Réinitialisation du mot de passe',
  REACTIVATION: 'Réactivation d’un compte',
};

export const STATUS_LABELS: Record<AdminRequestStatus, { label: string; tone: 'warn' | 'ok' | 'bad' | 'neutral' }> = {
  PENDING: { label: 'En attente', tone: 'warn' },
  APPROVED: { label: 'Approuvée', tone: 'ok' },
  REJECTED: { label: 'Refusée', tone: 'bad' },
  CANCELLED: { label: 'Annulée', tone: 'neutral' },
  EXPIRED: { label: 'Expirée', tone: 'neutral' },
};

/** Ce que la demande appliquera, en une phrase (jamais d'erreur d'affichage sur un contenu inattendu). */
export function describeRequest(request: AdminRequestListItem): string {
  const who = request.target?.displayName ?? request.payload.displayName ?? request.payload.email ?? 'compte inconnu';
  const roles = (request.payload.roles ?? []).map(roleLabel).join(', ') || 'aucun rôle';
  switch (request.kind) {
    case 'ROLE_CHANGE':
      return `${who} : rôles demandés ${roles}`;
    case 'INVITATION':
      return `${who} (${request.payload.email ?? 'adresse inconnue'}) : invité avec ${roles}`;
    case 'MFA_RESET':
      return `${who} : nouveau second facteur à configurer`;
    case 'PASSWORD_RESET':
      return `${who} : lien de réinitialisation du mot de passe`;
    case 'REACTIVATION':
      return `${who} : compte réactivé`;
    default:
      return who;
  }
}

/**
 * Boutons proposés à la personne connectée. L'auteur peut annuler sa demande, jamais l'approuver ; les autres peuvent
 * approuver ou refuser. Le serveur revérifie tout (droit de l'opération, auteur, personne visée, second facteur récent).
 */
export function availableDecisions(request: AdminRequestView, userId: string | undefined): { approve: boolean; reject: boolean; cancel: boolean } {
  if (request.status !== 'PENDING' || !userId) return { approve: false, reject: false, cancel: false };
  const mine = request.requestedBy === userId;
  const aboutMe = request.targetUserId === userId;
  return { approve: !mine && !aboutMe, reject: !mine, cancel: mine };
}

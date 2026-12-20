import type { Profile } from './types';

/** Domaine d'un code de permission (`bd.company.read` → `bd`). */
export const domainOf = (permission: string): string => permission.split('.')[0] ?? '';

/** Le domaine est publié (le profil ne dit rien ou `null` : tout l'est). Le serveur applique la même règle (404) ; ici on masque seulement. */
export function isReleased(profile: Profile | null, domain: string): boolean {
  const released = profile?.releasedDomains;
  return released == null || released.includes(domain);
}

/** Informatif seulement (menus, boutons) : le serveur re-contrôle chaque requête. Un domaine non publié n'accorde rien. */
export function can(profile: Profile | null, permission: string): boolean {
  return isReleased(profile, domainOf(permission)) && !!profile?.permissions.some((grant) => grant.code === permission);
}

/** Informatif seulement : la permission est accordée en portée « Tous » (la RH et la Direction voient tout le personnel, les autres seulement leur périmètre). */
export function canAll(profile: Profile | null, permission: string): boolean {
  return isReleased(profile, domainOf(permission)) && !!profile?.permissions.some((grant) => grant.code === permission && grant.scope === 'ALL');
}

/** Code de rôle de l'API → libellé affiché. Les rôles inconnus gardent leur code. */
export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super administrateur',
  ACCOUNTS_ADMIN: 'Administrateur des comptes',
  SUPERVISOR: 'Superviseur',
  EMERGENCY_ADMIN: 'Compte de secours',
  DIRECTION: 'Direction',
  HEAD_OF_SALES: 'Responsable commercial',
  ACCOUNT_MANAGER: 'Chargé de compte',
  TRAINING_MANAGER: 'Responsable formation',
  TRAINER: 'Formateur',
  SUPPORT: 'Support',
  FINANCE: 'Finance',
  HR: 'Ressources humaines',
  TEAM_MANAGER: "Manager d'équipe",
  TAX: 'Fiscalité',
  FIN_VIEWER: 'Finance — Consultation',
  FIN_REQUESTER: 'Finance — Demandeur',
  FIN_APPROVER: 'Finance — Approbateur',
  FIN_CLERK: 'Finance — Saisie',
  FIN_ACCOUNTANT: 'Finance — Comptable',
  FIN_MANAGER: 'Finance — Responsable administratif et financier (RAF)',
  FIN_SIGNATORY: 'Finance — Signataire',
  FIN_CONTROLLER: 'Finance — Contrôle',
};
/** Libellé français d'un rôle (le code brut si le rôle est inconnu). */
export const roleLabel = (code: string): string => ROLE_LABELS[code] ?? code;

export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Invitation en attente',
  ACTIVE: 'Actif',
  LOCKED: 'Verrouillé',
  DISABLED: 'Désactivé',
};

import { Plateforme, peutEntrer } from './plateformes';
import { ResolvedGrant, RoleCode } from './roles';

/**
 * Rôles d'administration (D93, CPT4-1) : ils n'ouvrent que la plateforme Administration et ne se cumulent avec aucun rôle
 * métier (IW-6 : compte d'administration sans accès métier, compte métier distinct). CPT-4b y ajoute le superviseur et le
 * compte de secours.
 */
export const ROLES_D_ADMINISTRATION: ReadonlySet<RoleCode> = new Set([RoleCode.AccountsAdmin]);

/** Vrai si le rôle est un rôle d'administration. */
export const estRoleDAdministration = (role: RoleCode): boolean => ROLES_D_ADMINISTRATION.has(role);

/** Vrai si l'ensemble mêle un rôle d'administration et un rôle métier (interdit, D93). */
export function cumulInterdit(roles: readonly RoleCode[]): boolean {
  return roles.some(estRoleDAdministration) && roles.some((role) => !estRoleDAdministration(role));
}

/** Vrai si l'ensemble contient au moins un rôle d'administration. */
export const porteUnRoleDAdministration = (roles: readonly RoleCode[]): boolean => roles.some(estRoleDAdministration);

/**
 * Un compte entre sur une plateforme s'il y détient un droit propre (LC-2) ; la plateforme Administration est en outre
 * réservée aux comptes d'administration (D93, CPT4-6) : un compte métier qui détient un droit `iam` ou `audit` (la
 * Direction lit le journal dans le CRM) n'y entre pas.
 */
export function peutEntrerAvecRoles(roles: readonly RoleCode[], grants: readonly ResolvedGrant[], plateforme: Plateforme): boolean {
  if (plateforme === Plateforme.Administration && !porteUnRoleDAdministration(roles)) return false;
  return peutEntrer(grants, plateforme);
}

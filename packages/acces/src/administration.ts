import { Plateforme, peutEntrer } from './plateformes';
import { ResolvedGrant, RoleCode } from './roles';

/**
 * Rôles d'administration (D93, CPT4-1) : ils n'ouvrent que la plateforme Administration et ne se cumulent avec aucun rôle
 * métier (IW-6 : compte d'administration sans accès métier, compte métier distinct) : administrateur des comptes,
 * superviseur et compte de secours (CPT-4b).
 */
export const ROLES_D_ADMINISTRATION: ReadonlySet<RoleCode> = new Set([RoleCode.AccountsAdmin, RoleCode.Supervisor, RoleCode.EmergencyAdmin]);

/**
 * Rôles qui administrent les comptes (écriture) : l'invariant « au moins un administrateur actif » porte sur eux. Le
 * superviseur, en lecture seule, n'en fait pas partie.
 */
export const ROLES_ADMINISTRATEURS: ReadonlySet<RoleCode> = new Set([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin]);

/** Vrai si le rôle est un rôle d'administration. */
export const estRoleDAdministration = (role: RoleCode): boolean => ROLES_D_ADMINISTRATION.has(role);

/**
 * Vrai si un rôle d'administration est accompagné d'un autre rôle, métier OU d'administration (interdit, D93) : un compte
 * d'administration porte un seul rôle, ce qui garde ses droits lisibles (un superviseur ne devient pas administrateur).
 */
export function cumulInterdit(roles: readonly RoleCode[]): boolean {
  return roles.some(estRoleDAdministration) && new Set(roles).size > 1;
}

/** Vrai si l'ensemble contient un rôle qui administre les comptes (administrateur des comptes ou compte de secours). */
export const porteUnRoleAdministrateur = (roles: readonly RoleCode[]): boolean => roles.some((role) => ROLES_ADMINISTRATEURS.has(role));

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

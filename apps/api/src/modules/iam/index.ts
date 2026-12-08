// API publique du module IAM : domaine pur uniquement (codes de permission, rôles, règle d'accès).
export { PERMISSIONS, PERMISSION_CODES } from '@investally/acces';
export { RoleCode, Scope, ROLES, resolveGrants } from '@investally/acces';
export type { ResolvedGrant } from '@investally/acces';
export { decideAccess } from '@investally/acces';
export type { AccessRequest, AccessDecision } from '@investally/acces';
export { decideFor, visibilityFor } from '@investally/acces';
export type { AccessContext, Visibility } from '@investally/acces';
export { Access, Protected } from './presentation/protected.decorator';
export { CurrentActor } from './presentation/access-token.guard';
export type { AuthenticatedActor } from './application/authenticate-access-token.use-case';

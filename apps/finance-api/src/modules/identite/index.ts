// API publique du module Identité de l'API Finance : les modules métier (comptabilité, tiers, dépenses…) importent d'ici.
export { PERMISSIONS, PERMISSION_CODES, RoleCode, Scope, ROLES, resolveGrants, decideAccess, decideFor, visibilityFor } from '@investally/acces';
export type { ResolvedGrant, AccessRequest, AccessDecision, AccessContext, Visibility } from '@investally/acces';
export { Access, CurrentActor, Protected, PermissionGuard } from './presentation/protected.decorator';
export type { AuthenticatedActor } from './application/authentifier-requete.use-case';
export { AutorisationService } from './application/autorisation.service';
export { IdentiteModule } from './identite.module';

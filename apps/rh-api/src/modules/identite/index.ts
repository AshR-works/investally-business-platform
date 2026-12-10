// API publique du module Identité de l'API RH : les modules métier importent d'ici, comme ils importaient `iam` dans apps/api.
export { PERMISSIONS, PERMISSION_CODES, RoleCode, Scope, ROLES, resolveGrants, decideAccess, decideFor, visibilityFor } from '@investally/acces';
export type { ResolvedGrant, AccessRequest, AccessDecision, AccessContext, Visibility } from '@investally/acces';
export { Access, CurrentActor, Protected, PermissionGuard } from './presentation/protected.decorator';
export type { AuthenticatedActor } from './application/authentifier-requete.use-case';
export { AutorisationService } from './application/autorisation.service';
export { EQUIPE_DE_L_ORGANIGRAMME } from './application/ports';
export type { EquipeDeLOrganigramme } from './application/ports';
export { IdentiteModule } from './identite.module';

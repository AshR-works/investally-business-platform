import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError } from '@investally/noyau';
import { AccessContext, ResolvedGrant, Scope, scopeCovers, widestScope } from '@investally/acces';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import type { AuthenticatedActor } from './authentifier-requete.use-case';
import { EQUIPE_DE_L_ORGANIGRAMME, EquipeDeLOrganigramme } from './ports';

export type ScopeName = 'OWN' | 'TEAM' | 'ALL';

/**
 * Droits d'une requête RH : ceux du jeton (LC-2, plus de lecture de la base des comptes) ; « Équipe » = collaborateurs
 * directs dans l'organigramme RH, pour tous les rôles (LC-3). Refus audité dans le journal de la RH.
 */
@Injectable()
export class AutorisationService {
  constructor(
    @Inject(EQUIPE_DE_L_ORGANIGRAMME) private readonly equipe: EquipeDeLOrganigramme,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  async contextePour(actor: AuthenticatedActor): Promise<AccessContext> {
    const grants: ResolvedGrant[] = Object.entries(actor.droits).map(([permission, scope]) => ({ permission, scope }));
    const teamMemberIds = grants.some((g) => g.scope === Scope.Team) ? await this.equipe.membresDe(actor.userId) : [];
    return { actorId: actor.userId, grants, teamMemberIds };
  }

  async exiger(context: AccessContext, permission: string, actor: ActorContext, minScope?: ScopeName): Promise<void> {
    const granted = widestScope(context.grants, permission);
    if (granted !== null && (minScope === undefined || scopeCovers(granted, minScope as Scope))) return;
    await this.audit.record({
      actor,
      module: 'hr',
      entityType: 'Permission',
      entityId: permission,
      action: AuditAction.AccessDenied,
      newValue: minScope ? { permission, requiredScope: minScope, grantedScope: granted } : { permission },
    });
    throw new DomainError('FORBIDDEN', 'Accès refusé');
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError } from '@investally/noyau';
import { AccessContext, ResolvedGrant, Scope, scopeCovers, widestScope } from '@investally/acces';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import type { AuthenticatedActor } from './authentifier-requete.use-case';

export type ScopeName = 'OWN' | 'TEAM' | 'ALL';

/**
 * Droits d'une requête Finance : ceux du jeton (LC-2, aucune lecture de la base des comptes). La Finance n'a pas d'équipe :
 * aucun de ses droits n'est en portée « Équipe » (D98 : les seuils et les services des approbateurs viendront avec les
 * demandes d'achat, R3), la liste des membres est donc vide. Refus audité dans le journal de la Finance.
 */
@Injectable()
export class AutorisationService {
  constructor(@Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder) {}

  contextePour(actor: AuthenticatedActor): AccessContext {
    const grants: ResolvedGrant[] = Object.entries(actor.droits).map(([permission, scope]) => ({ permission, scope }));
    return { actorId: actor.userId, grants, teamMemberIds: [] };
  }

  async exiger(context: AccessContext, permission: string, actor: ActorContext, minScope?: ScopeName): Promise<void> {
    const granted = widestScope(context.grants, permission);
    if (granted !== null && (minScope === undefined || scopeCovers(granted, minScope as Scope))) return;
    await this.audit.record({
      actor,
      module: 'finance',
      entityType: 'Permission',
      entityId: permission,
      action: AuditAction.AccessDenied,
      newValue: minScope ? { permission, requiredScope: minScope, grantedScope: granted } : { permission },
    });
    throw new DomainError('FORBIDDEN', 'Accès refusé');
  }
}

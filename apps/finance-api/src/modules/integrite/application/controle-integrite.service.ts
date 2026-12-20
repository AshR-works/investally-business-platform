import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import type { ControleChaine } from '../domain/controle-chaine';
import { AlerteIntegrite, alertesIntegrite, EtatIntegriteSociete, etatsIntegrite } from '../domain/alerte-integrite';
import { CONTROLES_CHAINE, ControlesChaine } from './ports';

/** Acteur des contrôles lancés par la tâche de nuit du serveur (aucun compte, aucune session). */
export const ACTEUR_PLANIFIE: ActorContext = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'tache-planifiee' };

export const LIMITE_PAR_DEFAUT = 50;
export const LIMITE_MAXIMALE = 200;

/**
 * Contrôle d'intégrité de la chaîne des écritures validées (FIN-CPT-14, D221, D103). Chaque contrôle laisse une trace en base et une
 * ligne d'audit, dans la même transaction. Le résultat vient de la base : ce service ne le calcule ni ne le corrige.
 */
@Injectable()
export class ControleIntegriteService {
  constructor(
    @Inject(CONTROLES_CHAINE) private readonly controles: ControlesChaine,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Contrôle demandé par une personne habilitée (`finance.integrity.run`). Dossier inconnu : 404. */
  async lancerALaDemande(dossierId: string, acteur: ActorContext): Promise<ControleChaine> {
    if (!acteur.userId) throw new DomainError('UNAUTHENTICATED', 'Authentification requise');
    if (!(await this.controles.dossierExiste(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return this.lancer(dossierId, acteur.userId, acteur);
  }

  /** Tâche de nuit : un contrôle par dossier, chacun dans sa transaction ; un dossier en échec n'empêche pas les autres. */
  async lancerPlanifie(): Promise<{ controles: ControleChaine[]; echecs: string[] }> {
    const controles: ControleChaine[] = [];
    const echecs: string[] = [];
    for (const dossierId of await this.controles.dossiers()) {
      try {
        controles.push(await this.lancer(dossierId, null, ACTEUR_PLANIFIE));
      } catch {
        echecs.push(dossierId);
      }
    }
    return { controles, echecs };
  }

  /** Alertes d'intégrité en cours (D223, D104) : dernier contrôle en défaut, ou aucun contrôle depuis 48 h. */
  async alertes(): Promise<AlerteIntegrite[]> {
    return alertesIntegrite(await this.controles.etatsDesDossiers(), this.clock.now());
  }

  /** État d'intégrité de chaque société (accueil, G-c) : mêmes règles que les alertes, plus CONFORME et EN_ATTENTE. */
  async etats(): Promise<EtatIntegriteSociete[]> {
    return etatsIntegrite(await this.controles.etatsDesDossiers(), this.clock.now());
  }

  /** `dossierIds` : sociétés du périmètre de l'appelant (D124) ; absent pour tout le groupe. */
  lister(filtre: { dossierId?: string; dossierIds?: readonly string[]; limite?: number }): Promise<ControleChaine[]> {
    const limite = Math.min(Math.max(filtre.limite ?? LIMITE_PAR_DEFAUT, 1), LIMITE_MAXIMALE);
    return this.controles.lister({ dossierId: filtre.dossierId, dossierIds: filtre.dossierIds, limite });
  }

  private lancer(dossierId: string, lancePar: string | null, acteur: ActorContext): Promise<ControleChaine> {
    return this.uow.run(async () => {
      const controle = await this.controles.lancer(dossierId, lancePar ? 'MANUEL' : 'PLANIFIE', lancePar);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'ControleChaine',
        entityId: controle.id,
        action: AuditAction.Create,
        newValue: {
          dossierId,
          origine: controle.origine,
          resultat: controle.resultat,
          piecesControlees: controle.piecesControlees,
          pieceEnDefaut: controle.pieceEnDefaut,
          rangEnDefaut: controle.rangEnDefaut,
          anomalie: controle.anomalie,
        },
      });
      return controle;
    });
  }
}

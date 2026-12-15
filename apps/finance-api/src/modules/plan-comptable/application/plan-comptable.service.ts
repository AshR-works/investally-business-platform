import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { differencePlan } from '../domain/difference-plan';
import { controlerNouveauCompte, SaisieCompte } from '../domain/nouveau-compte';
import { lirePlanCsv } from '../domain/plan-csv';
import { CompteVue, DossierResume, PLAN_COMPTABLE, PlanComptableRepository } from './ports';

/** Résultat d'un import : ce qui a changé, ou pourquoi rien n'a changé. */
export interface BilanImport {
  dossierId: string;
  crees: number;
  modifies: number;
  inchanges: number;
  /** Comptes du dossier absents du fichier, laissés tels quels. */
  absents: string[];
  erreurs: string[];
}

export interface ImportPlan {
  dossierId: string;
  texte: string;
  /** Nom et empreinte SHA-256 du fichier, gardés dans l'audit (jamais son contenu). */
  source: { nom: string; empreinte: string };
}

/**
 * Plan de comptes d'un dossier (R1b-1, D109). L'import est tout ou rien : la moindre erreur du fichier ne change rien. Il crée et met à
 * jour, ne supprime jamais ; un compte déjà mouvementé garde son numéro et son caractère collectif (gardes SQL). Une ligne d'audit par
 * import, dans la même transaction.
 */
@Injectable()
export class PlanComptableService {
  constructor(
    @Inject(PLAN_COMPTABLE) private readonly plan: PlanComptableRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  dossiers(): Promise<DossierResume[]> {
    return this.plan.dossiers();
  }

  /** Comptes d'un dossier, filtrés par classe (1 à 9) ou par numéro et libellé. Dossier inconnu : 404. */
  async comptes(dossierId: string, filtre: { classe?: number; recherche?: string }): Promise<CompteVue[]> {
    if (!(await this.plan.dossier(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return this.plan.lister(dossierId, filtre);
  }

  /**
   * Crée un compte du plan depuis l'écran (D116), réservé à l'administrateur des comptes : six chiffres, classe 1 à 9, numéro libre,
   * libellé obligatoire. Dossier inconnu : 404 ; règle non respectée : 400 ; numéro pris entre-temps : 409. Audité dans la transaction.
   */
  async creerCompte(dossierId: string, saisie: SaisieCompte, acteur: ActorContext): Promise<CompteVue> {
    if (!acteur.userId) throw new DomainError('FORBIDDEN', 'Auteur inconnu');
    return this.uow.run(async () => {
      const dossier = await this.plan.dossier(dossierId);
      if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
      const numeros = new Set((await this.plan.comptesExistants(dossier.id)).map((c) => c.numero));
      const decision = controlerNouveauCompte(saisie, dossier.longueurComptes, numeros);
      if (!decision.ok) throw new DomainError('VALIDATION', decision.erreurs.join(' '));
      const compte = await this.plan.creerUn(dossier.id, decision.compte);
      if (!compte) throw new DomainError('CONFLICT', `Le compte ${decision.compte.numero} existe déjà dans ce dossier.`);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Compte',
        entityId: compte.id,
        action: AuditAction.Create,
        newValue: { dossierId: dossier.id, ...decision.compte, actif: true },
      });
      return compte;
    });
  }

  async importer(commande: ImportPlan, acteur: ActorContext): Promise<BilanImport> {
    const dossier = await this.plan.dossier(commande.dossierId);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    const lecture = lirePlanCsv(commande.texte, dossier.longueurComptes);
    const vide = { dossierId: dossier.id, crees: 0, modifies: 0, inchanges: 0, absents: [] as string[] };
    if (lecture.erreurs.length) return { ...vide, erreurs: lecture.erreurs };
    return this.uow.run(async () => {
      const difference = differencePlan(await this.plan.comptesExistants(dossier.id), lecture.comptes);
      if (difference.refus.length) return { ...vide, erreurs: difference.refus };
      await this.plan.creer(dossier.id, difference.aCreer);
      await this.plan.modifier(dossier.id, difference.aModifier);
      const bilan: BilanImport = {
        dossierId: dossier.id,
        crees: difference.aCreer.length,
        modifies: difference.aModifier.length,
        inchanges: difference.inchanges,
        absents: difference.absents,
        erreurs: [],
      };
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'PlanComptable',
        entityId: dossier.id,
        action: AuditAction.Update,
        newValue: {
          fichier: commande.source.nom,
          empreinte: commande.source.empreinte,
          crees: bilan.crees,
          modifies: bilan.modifies,
          inchanges: bilan.inchanges,
          absents: bilan.absents.length,
        },
      });
      return bilan;
    });
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { differences, erreurExercice, erreursIdentite, memeNom, normaliserIdentite, premierExercice } from '../domain/societe';
import type { ChampIdentite } from '../domain/societe';
import { SOCIETES_REPOSITORY, type Copie, type SocietesRepository, type SocieteVue } from './ports';

export type SaisieIdentite = Partial<Record<ChampIdentite, string | null>>;

export interface SaisieCreation extends SaisieIdentite {
  societeMereId: string;
  sourceId?: string;
  debut?: string;
  fin?: string;
}

/**
 * Sociétés du groupe Investally (G-b, D124, défauts D127) : liste et fiche (filtrées par le périmètre dans la présentation),
 * création d'une société rattachée avec copie du paramétrage d'une société du groupe et ouverture du premier exercice, tenue de
 * la fiche d'identité. Création et modification sont réservées à `finance.companies.manage` et auditées dans la transaction.
 */
@Injectable()
export class SocietesService {
  constructor(
    @Inject(SOCIETES_REPOSITORY) private readonly repo: SocietesRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  lister(): Promise<SocieteVue[]> {
    return this.repo.lister();
  }

  async lire(id: string): Promise<SocieteVue> {
    const societe = await this.repo.lire(id);
    if (!societe) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return societe;
  }

  creer(saisie: SaisieCreation, acteur: ActorContext): Promise<SocieteVue & { copie: Copie }> {
    const identite = normaliserIdentite(saisie);
    const erreurs = erreursIdentite(identite);
    const erreurDates = erreurExercice(saisie.debut, saisie.fin);
    if (erreurDates) erreurs.push(erreurDates);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
    return this.uow.run(async () => {
      const societes = await this.repo.lister();
      const mere = societes.find((s) => s.id === saisie.societeMereId);
      if (!mere) throw new DomainError('NOT_FOUND', 'Société mère introuvable');
      if (mere.societeMereId !== null) throw new DomainError('VALIDATION', 'La société mère doit être en tête du groupe (un seul niveau).');
      const sourceId = saisie.sourceId ?? mere.id;
      if (!societes.some((s) => s.id === sourceId)) throw new DomainError('NOT_FOUND', 'Société à copier introuvable');
      if (societes.some((s) => memeNom(s.raisonSociale, identite.raisonSociale))) {
        throw new DomainError('CONFLICT', 'Une société du groupe porte déjà cette raison sociale.');
      }
      const exercice =
        saisie.debut !== undefined && saisie.fin !== undefined
          ? { debut: saisie.debut, fin: saisie.fin }
          : premierExercice(await this.repo.exercices(sourceId), this.clock.now().toISOString().slice(0, 10));
      const { id, exerciceId, copie } = await this.repo.creer({ identite, societeMereId: mere.id, sourceId, exercice });
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Dossier',
        entityId: id,
        action: AuditAction.Create,
        newValue: { ...identite, societeMereId: mere.id, sourceId, copie, exercice: { id: exerciceId, ...exercice } },
      });
      return { ...(await this.lire(id)), copie };
    });
  }

  modifierIdentite(id: string, saisie: SaisieIdentite, acteur: ActorContext): Promise<SocieteVue> {
    const fiche = normaliserIdentite(saisie);
    const erreurs = erreursIdentite(fiche);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
    return this.uow.run(async () => {
      const avant = await this.lire(id);
      const { avant: ancien, apres: nouveau } = differences(avant, fiche);
      if (Object.keys(nouveau).length === 0) return avant;
      if (nouveau.raisonSociale !== undefined && (await this.repo.lister()).some((s) => s.id !== id && memeNom(s.raisonSociale, fiche.raisonSociale))) {
        throw new DomainError('CONFLICT', 'Une société du groupe porte déjà cette raison sociale.');
      }
      const apres = await this.repo.modifierIdentite(id, fiche);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Dossier',
        entityId: id,
        action: AuditAction.Update,
        oldValue: ancien,
        newValue: nouveau,
      });
      return apres;
    });
  }
}

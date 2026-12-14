import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { DemandeOuverture, estDate, preparerOuverture } from '../domain/exercice';
import { DossierDetail, ExerciceVue, EXERCICES, ExercicesRepository } from './ports';

/**
 * Dossier et exercices (R1b-2) : consultation, et ouverture de l'exercice suivant (D101). Les clôtures de période et d'exercice
 * attendent les réponses du RAF (D108, points 1 et 5).
 */
@Injectable()
export class ExercicesService {
  constructor(
    @Inject(EXERCICES) private readonly repo: ExercicesRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  async dossier(id: string): Promise<DossierDetail> {
    const dossier = await this.repo.dossier(id);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return dossier;
  }

  async exercices(dossierId: string): Promise<ExerciceVue[]> {
    await this.dossier(dossierId);
    return this.repo.exercices(dossierId);
  }

  /** Ouvre l'exercice suivant du dossier (ou le premier) : une ligne d'audit dans la même transaction. */
  async ouvrir(dossierId: string, demande: DemandeOuverture, acteur: ActorContext): Promise<ExerciceVue> {
    if (!estDate(demande.fin) || (demande.debut !== undefined && !estDate(demande.debut))) {
      throw new DomainError('VALIDATION', 'Date invalide (AAAA-MM-JJ, jour du calendrier)');
    }
    return this.uow.run(async () => {
      await this.dossier(dossierId);
      const existants = await this.repo.exercices(dossierId);
      const decision = preparerOuverture(existants, demande);
      if (!decision.ok) throw new DomainError('CONFLICT', decision.erreur);
      const id = await this.repo.ouvrir(dossierId, decision.debut, decision.fin);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Exercice',
        entityId: id,
        action: AuditAction.Create,
        newValue: { dossierId, debut: decision.debut, fin: decision.fin },
      });
      const cree = (await this.repo.exercices(dossierId)).find((e) => e.id === id);
      if (!cree) throw new DomainError('NOT_FOUND', 'Exercice introuvable');
      return cree;
    });
  }
}

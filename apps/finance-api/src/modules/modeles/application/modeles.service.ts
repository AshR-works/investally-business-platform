import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { controlerEtat, controlerModele, type ModeleControle, type SaisieModele } from '../domain/modele';
import { MODELES_REPOSITORY, type ModeleVue, type ModelesRepository } from './ports';

const audite = (m: ModeleControle | ModeleVue) =>
  'journalId' in m
    ? { nom: m.nom, journalId: m.journalId, libelle: m.libelle, lignes: m.lignes }
    : {
        nom: m.nom,
        journalId: m.journal.id,
        libelle: m.libelle,
        lignes: m.lignes.map((l) => ({
          rang: l.rang,
          compteId: l.compte.id,
          libelle: l.libelle,
          sens: l.sens,
          montant: l.montant,
          codeTaxeId: l.codeTaxe?.id ?? null,
          base: l.base,
        })),
      };

/**
 * Modèles d'écritures d'une société (D130, option B ; défauts D131) : lus par ceux qui saisissent, tenus par le RAF et le comptable
 * (`finance.templates.manage`). Créer, modifier (avec la version lue), désactiver ou réactiver ; jamais supprimer ; chaque changement
 * audité avant et après. Un modèle ne crée aucune écriture : l'écran s'en sert pour pré-remplir un brouillon.
 */
@Injectable()
export class ModelesService {
  constructor(
    @Inject(MODELES_REPOSITORY) private readonly depot: ModelesRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  private async dossierConnu(dossierId: string): Promise<void> {
    if (!(await this.depot.dossierExiste(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
  }

  private async modeleConnu(dossierId: string, id: string): Promise<ModeleVue> {
    const modele = await this.depot.lire(dossierId, id);
    if (!modele) throw new DomainError('NOT_FOUND', 'Modèle introuvable');
    return modele;
  }

  async lister(dossierId: string, inactifs: boolean): Promise<ModeleVue[]> {
    await this.dossierConnu(dossierId);
    return this.depot.lister(dossierId, inactifs);
  }

  /** Refus du domaine : 400 ; dossier inconnu : 404. Audit `ModeleEcriture` CREATE. */
  async creer(dossierId: string, saisie: SaisieModele, acteur: ActorContext): Promise<ModeleVue> {
    const id = await this.uow.run(async () => {
      await this.dossierConnu(dossierId);
      const r = controlerModele(saisie, await this.depot.referentiel(dossierId), await this.depot.autresNoms(dossierId));
      if (!r.ok) throw new DomainError('VALIDATION', r.erreurs.join(' '));
      const id = await this.depot.creer(dossierId, r.modele, acteur.userId as string);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'ModeleEcriture',
        entityId: id,
        action: AuditAction.Create,
        newValue: { dossierId, ...audite(r.modele) },
      });
      return id;
    });
    return this.modeleConnu(dossierId, id);
  }

  /** Remplace le contenu ; version périmée : 409. Audit `ModeleEcriture` UPDATE, avant et après. */
  async modifier(dossierId: string, id: string, version: number, saisie: SaisieModele, acteur: ActorContext): Promise<ModeleVue> {
    await this.uow.run(async () => {
      const avant = await this.modeleConnu(dossierId, id);
      const r = controlerModele(saisie, await this.depot.referentiel(dossierId), await this.depot.autresNoms(dossierId, id));
      if (!r.ok) throw new DomainError('VALIDATION', r.erreurs.join(' '));
      if (avant.version !== version || !(await this.depot.modifier(dossierId, id, version, r.modele)))
        throw new DomainError('CONFLICT', 'Ce modèle a été modifié entre-temps : rechargez-le avant de le changer.');
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'ModeleEcriture',
        entityId: id,
        action: AuditAction.Update,
        oldValue: audite(avant),
        newValue: audite(r.modele),
      });
    });
    return this.modeleConnu(dossierId, id);
  }

  /** Désactive ou réactive ; déjà dans cet état ou version périmée : 409. Audit avant et après. */
  async changerEtat(dossierId: string, id: string, version: number, actif: boolean, acteur: ActorContext): Promise<ModeleVue> {
    await this.uow.run(async () => {
      const avant = await this.modeleConnu(dossierId, id);
      const refus = controlerEtat(avant.actif, actif);
      if (refus) throw new DomainError('CONFLICT', refus);
      if (avant.version !== version || !(await this.depot.changerEtat(dossierId, id, version, actif)))
        throw new DomainError('CONFLICT', 'Ce modèle a été modifié entre-temps : rechargez-le avant de le changer.');
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'ModeleEcriture',
        entityId: id,
        action: AuditAction.Update,
        oldValue: { nom: avant.nom, actif: avant.actif },
        newValue: { nom: avant.nom, actif },
      });
    });
    return this.modeleConnu(dossierId, id);
  }
}

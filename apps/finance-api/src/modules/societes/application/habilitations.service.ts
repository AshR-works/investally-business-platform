import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { type DemandeHabilitation, erreursDemande } from '../domain/habilitation';
import {
  ANNUAIRE_DES_COMPTES,
  type AnnuaireDesComptes,
  HABILITATIONS_REPOSITORY,
  type HabilitationsRepository,
  type HabilitationVue,
  type PersonneVue,
} from './ports';

/**
 * Habilitations des personnes sur les sociétés du groupe (D124, ADR-0025), tenues par l'administrateur des comptes
 * (`finance.companies.manage`). Une habilitation n'est jamais supprimée : on la retire. Chaque geste est audité dans la même
 * transaction ; le retrait vaut dès la requête suivante de la personne.
 */
@Injectable()
export class HabilitationsService {
  constructor(
    @Inject(HABILITATIONS_REPOSITORY) private readonly repo: HabilitationsRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(ANNUAIRE_DES_COMPTES) private readonly annuaire: AnnuaireDesComptes,
  ) {}

  /** Habilitations avec le nom de chaque personne (G-b, D233) ; sans le service des comptes, les noms restent vides. */
  async lister(): Promise<{ habilitations: HabilitationVue[]; nomsDisponibles: boolean }> {
    const habilitations = await this.repo.lister();
    const noms = await this.annuaire.noms([...new Set(habilitations.map((h) => h.personneId))]);
    if (noms === 'indisponible') return { habilitations: habilitations.map((h) => ({ ...h, personneNom: null })), nomsDisponibles: false };
    return { habilitations: habilitations.map((h) => ({ ...h, personneNom: noms.get(h.personneId) ?? null })), nomsDisponibles: true };
  }

  /** Personnes à habiliter : comptes dont le nom ou l'e-mail contient le texte (2 caractères au moins). */
  async rechercherPersonnes(texte: string): Promise<PersonneVue[]> {
    const t = texte.trim();
    if (t.length < 2) throw new DomainError('VALIDATION', 'Saisissez au moins deux caractères.');
    const trouves = await this.annuaire.rechercher(t);
    if (trouves === 'indisponible') throw new DomainError('UNAVAILABLE', 'Le service des comptes ne répond pas : réessayez dans un instant.');
    return trouves;
  }

  accorder(demande: DemandeHabilitation, acteur: ActorContext): Promise<HabilitationVue> {
    const erreurs = erreursDemande(demande, acteur.userId);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
    return this.uow.run(async () => {
      const dossierId = demande.portee === 'SOCIETE' ? (demande.dossierId as string) : null;
      if (dossierId !== null && !(await this.repo.dossierExiste(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
      const creee = await this.repo.accorder({ personneId: demande.personneId, portee: demande.portee, dossierId }, acteur.userId);
      if (!creee) throw new DomainError('CONFLICT', 'Cette personne a déjà cette habilitation.');
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Habilitation',
        entityId: creee.id,
        action: AuditAction.Create,
        newValue: { personneId: creee.personneId, portee: creee.portee, dossierId: creee.dossierId },
      });
      return creee;
    });
  }

  retirer(id: string, acteur: ActorContext): Promise<HabilitationVue> {
    return this.uow.run(async () => {
      const avant = await this.repo.lire(id);
      if (!avant) throw new DomainError('NOT_FOUND', 'Habilitation introuvable');
      if (avant.retireeLe) throw new DomainError('CONFLICT', 'Habilitation déjà retirée.');
      const apres = await this.repo.retirer(id, acteur.userId);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Habilitation',
        entityId: id,
        action: AuditAction.Update,
        oldValue: { retireeLe: null },
        newValue: { personneId: apres.personneId, portee: apres.portee, dossierId: apres.dossierId, retireeLe: apres.retireeLe },
      });
      return apres;
    });
  }
}

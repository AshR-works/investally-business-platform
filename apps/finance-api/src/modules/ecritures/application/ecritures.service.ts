import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import {
  apresModification,
  controlerContrepassation,
  controlerSaisie,
  controlerSuppression,
  controlerValidation,
  lignesInversees,
  memesLignes,
  SaisiePiece,
  totaux,
} from '../domain/piece';
import { DonneesPiece, ECRITURES, EcrituresRepository, FiltrePieces, JournalVue, PieceDetail, PieceResume } from './ports';

/** Au-delà, la liste demande un filtre plus étroit (journal, mois). */
export const PIECES_MAX = 500;

/**
 * Journaux et écritures (D111) : consulter, saisir, modifier et supprimer un brouillon (R1c-1) ; valider une pièce et la
 * contrepasser (R1c-2). Personne ne valide une pièce qu'il a saisie ou modifiée ; la base le vérifie aussi (G9), attribue le
 * numéro et chaîne la pièce. Chaque écriture est auditée dans la même transaction.
 */
@Injectable()
export class EcrituresService {
  constructor(
    @Inject(ECRITURES) private readonly repo: EcrituresRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  private async dossier(dossierId: string): Promise<void> {
    if (!(await this.repo.dossierExiste(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
  }

  async journaux(dossierId: string): Promise<JournalVue[]> {
    await this.dossier(dossierId);
    return this.repo.journaux(dossierId);
  }

  async pieces(dossierId: string, filtre: FiltrePieces): Promise<PieceResume[]> {
    await this.dossier(dossierId);
    return this.repo.pieces(dossierId, filtre, PIECES_MAX);
  }

  async piece(dossierId: string, pieceId: string): Promise<PieceDetail> {
    const piece = await this.repo.piece(dossierId, pieceId);
    if (!piece) throw new DomainError('NOT_FOUND', 'Pièce introuvable');
    return piece;
  }

  /** `versionsImposees` : pour une contrepassation, la version de taxe de chaque ligne d'origine (D120, point 4). */
  private async preparer(dossierId: string, saisie: SaisiePiece, versionsImposees?: readonly (string | null)[]): Promise<DonneesPiece> {
    const lignesSaisies = saisie.lignes ?? [];
    const comptes = [...new Set(lignesSaisies.map((l) => l.compteId))];
    const codes = [...new Set(lignesSaisies.flatMap((l) => (l.taxe?.codeTaxeId ? [l.taxe.codeTaxeId] : [])))];
    const contexte = await this.repo.contexte(dossierId, saisie.journalId, comptes, codes);
    const decision = controlerSaisie(saisie, contexte, versionsImposees);
    if (!decision.ok) throw new DomainError('VALIDATION', decision.erreurs.join(' '));
    const versions = decision.versions;
    return {
      journalId: saisie.journalId,
      exerciceId: decision.exerciceId,
      datePiece: saisie.datePiece,
      libelle: saisie.libelle.trim(),
      referenceJustificatif: saisie.referenceJustificatif?.trim() || null,
      dateJustificatif: saisie.dateJustificatif || null,
      lignes: saisie.lignes.map((l, i) => {
        const versionId = versions[i];
        return {
          compteId: l.compteId,
          libelle: l.libelle?.trim() || null,
          debit: l.debit,
          credit: l.credit,
          taxe: l.taxe && versionId ? { codeTaxeId: l.taxe.codeTaxeId, versionId, base: l.taxe.base } : null,
        };
      }),
    };
  }

  private trace(d: DonneesPiece) {
    const t = totaux(d.lignes);
    const taxes = d.lignes.filter((l) => l.taxe).length;
    return {
      journalId: d.journalId,
      datePiece: d.datePiece,
      libelle: d.libelle,
      lignes: d.lignes.length,
      totalDebit: t.debit,
      totalCredit: t.credit,
      ...(taxes ? { lignesDeTaxe: taxes } : {}),
    };
  }

  /** Taxe d'une ligne lue, sous la forme d'une saisie (code et base). */
  private static saisieDeTaxe(l: { taxe: { codeTaxeId: string; base: number } | null }) {
    return l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null;
  }

  async creer(dossierId: string, saisie: SaisiePiece, acteur: ActorContext): Promise<PieceDetail> {
    if (!acteur.userId) throw new DomainError('FORBIDDEN', 'Auteur inconnu');
    const auteur = acteur.userId;
    return this.uow.run(async () => {
      await this.dossier(dossierId);
      const donnees = await this.preparer(dossierId, saisie);
      const id = await this.repo.creer(dossierId, donnees, auteur);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Piece',
        entityId: id,
        action: AuditAction.Create,
        newValue: { dossierId, statut: 'BROUILLON', ...this.trace(donnees) },
      });
      return this.piece(dossierId, id);
    });
  }

  /** Brouillon seulement, et seulement dans la version lue par l'auteur de la modification (sinon 409 : quelqu'un l'a changé). */
  private async brouillonVerrouille(dossierId: string, pieceId: string, version: string): Promise<void> {
    const etat = await this.repo.verrouiller(dossierId, pieceId);
    if (!etat) throw new DomainError('NOT_FOUND', 'Pièce introuvable');
    if (etat.statut !== 'BROUILLON') throw new DomainError('CONFLICT', 'Pièce validée : elle ne se modifie plus et ne se supprime pas (contrepasser).');
    if (etat.version !== version) throw new DomainError('CONFLICT', 'Le brouillon a été modifié entre-temps : rechargez-le avant de recommencer.');
  }

  private auteur(acteur: ActorContext): string {
    if (!acteur.userId) throw new DomainError('FORBIDDEN', 'Auteur inconnu');
    return acteur.userId;
  }

  async modifier(dossierId: string, pieceId: string, saisie: SaisiePiece, version: string, acteur: ActorContext): Promise<PieceDetail> {
    const auteur = this.auteur(acteur);
    return this.uow.run(async () => {
      await this.brouillonVerrouille(dossierId, pieceId, version);
      const avant = await this.piece(dossierId, pieceId);
      // Une contrepassation garde la version de taxe de son brouillon, celle de la pièce d'origine.
      const donnees = await this.preparer(dossierId, saisie, avant.pieceContrepassee ? avant.lignes.map((l) => l.taxe?.versionId ?? null) : undefined);
      const saisies = donnees.lignes.map((l) => ({ ...l, taxe: EcrituresService.saisieDeTaxe(l) }));
      const lues = avant.lignes.map((l) => ({ ...l, taxe: EcrituresService.saisieDeTaxe(l) }));
      if (avant.pieceContrepassee && (donnees.journalId !== avant.journal.id || !memesLignes(saisies, lues)))
        throw new DomainError(
          'VALIDATION',
          'Une contrepassation garde le journal et les lignes de la pièce d’origine : seuls la date, le libellé et le justificatif changent.',
        );
      await this.repo.remplacer(pieceId, donnees, apresModification(avant, auteur));
      const t = totaux(avant.lignes);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Piece',
        entityId: pieceId,
        action: AuditAction.Update,
        oldValue: {
          journalId: avant.journal.id,
          datePiece: avant.datePiece,
          libelle: avant.libelle,
          lignes: avant.lignes.length,
          totalDebit: t.debit,
          totalCredit: t.credit,
        },
        newValue: this.trace(donnees),
      });
      return this.piece(dossierId, pieceId);
    });
  }

  async supprimer(dossierId: string, pieceId: string, version: string, acteur: ActorContext): Promise<void> {
    await this.uow.run(async () => {
      await this.brouillonVerrouille(dossierId, pieceId, version);
      const avant = await this.piece(dossierId, pieceId);
      const refus = controlerSuppression(avant);
      if (refus.length) throw new DomainError('CONFLICT', refus.join(' '));
      await this.repo.supprimer(pieceId);
      const t = totaux(avant.lignes);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Piece',
        entityId: pieceId,
        action: AuditAction.Delete,
        oldValue: {
          dossierId,
          journalId: avant.journal.id,
          datePiece: avant.datePiece,
          libelle: avant.libelle,
          lignes: avant.lignes.length,
          totalDebit: t.debit,
          totalCredit: t.credit,
        },
      });
    });
  }

  /** Valide le brouillon dans la version lue par le validateur : numéro définitif, sceau, pièce désormais intangible. */
  async valider(dossierId: string, pieceId: string, version: string, acteur: ActorContext): Promise<PieceDetail> {
    const validateur = this.auteur(acteur);
    return this.uow.run(async () => {
      await this.brouillonVerrouille(dossierId, pieceId, version);
      const avant = await this.piece(dossierId, pieceId);
      const erreurs = controlerValidation(avant, validateur);
      if (erreurs.length) throw new DomainError('CONFLICT', erreurs.join(' '));
      await this.repo.valider(pieceId, validateur);
      const apres = await this.piece(dossierId, pieceId);
      const t = totaux(apres.lignes);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Piece',
        entityId: pieceId,
        action: AuditAction.Update,
        oldValue: { statut: 'BROUILLON' },
        newValue: {
          statut: 'VALIDEE',
          numero: apres.numero,
          journalId: apres.journal.id,
          datePiece: apres.datePiece,
          totalDebit: t.debit,
          totalCredit: t.credit,
          ...(apres.pieceContrepassee ? { pieceContrepasseeId: apres.pieceContrepassee.id } : {}),
        },
      });
      return apres;
    });
  }

  /**
   * Contrepasse une pièce validée : un brouillon dans le même journal, aux lignes inversées, daté par l'utilisateur (une
   * période ouverte). Il se valide ensuite comme toute pièce, par une autre personne que son auteur.
   */
  async contrepasser(dossierId: string, pieceId: string, datePiece: string, libelle: string | undefined, acteur: ActorContext): Promise<PieceDetail> {
    const auteur = this.auteur(acteur);
    return this.uow.run(async () => {
      const origine = await this.contrepassable(dossierId, pieceId);
      const id = await this.brouillonInverse(dossierId, origine, datePiece, libelle, auteur, acteur);
      return this.piece(dossierId, id);
    });
  }

  /**
   * « Corriger la pièce » (D128) : dans une seule transaction, le brouillon de contrepassation et un brouillon de la pièce corrigée,
   * prérempli avec le journal, le justificatif et les lignes de la pièce d'origine (taux de taxe en vigueur à la date choisie).
   * Les deux suivent le circuit normal : modification, puis validation par une autre personne. La pièce d'origine ne change pas.
   */
  async corriger(
    dossierId: string,
    pieceId: string,
    datePiece: string,
    acteur: ActorContext,
  ): Promise<{ contrepassation: PieceDetail; correction: PieceDetail }> {
    const auteur = this.auteur(acteur);
    return this.uow.run(async () => {
      const origine = await this.contrepassable(dossierId, pieceId);
      const inverse = await this.brouillonInverse(dossierId, origine, datePiece, undefined, auteur, acteur);
      const donnees = await this.preparer(dossierId, {
        journalId: origine.journal.id,
        datePiece,
        libelle: `Correction de ${origine.numero} : ${origine.libelle}`.slice(0, 300),
        referenceJustificatif: origine.referenceJustificatif ?? origine.numero,
        dateJustificatif: origine.dateJustificatif,
        lignes: origine.lignes.map((l) => ({
          compteId: l.compteId,
          libelle: l.libelle ?? null,
          debit: l.debit,
          credit: l.credit,
          taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,
        })),
      });
      const id = await this.repo.creer(dossierId, donnees, auteur, undefined, origine.id);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'Piece',
        entityId: id,
        action: AuditAction.Create,
        newValue: { dossierId, statut: 'BROUILLON', pieceCorrigeeId: origine.id, contrepassationId: inverse, ...this.trace(donnees) },
      });
      return { contrepassation: await this.piece(dossierId, inverse), correction: await this.piece(dossierId, id) };
    });
  }

  /** Pièce verrouillée, validée et pas encore contrepassée. */
  private async contrepassable(dossierId: string, pieceId: string): Promise<PieceDetail> {
    if (!(await this.repo.verrouiller(dossierId, pieceId))) throw new DomainError('NOT_FOUND', 'Pièce introuvable');
    const origine = await this.piece(dossierId, pieceId);
    const erreurs = controlerContrepassation(origine);
    if (erreurs.length) throw new DomainError('CONFLICT', erreurs.join(' '));
    return origine;
  }

  /** Brouillon inverse de la pièce d'origine, mêmes versions de taxe (D120), audité. */
  private async brouillonInverse(
    dossierId: string,
    origine: PieceDetail,
    datePiece: string,
    libelle: string | undefined,
    auteur: string,
    acteur: ActorContext,
  ): Promise<string> {
    const donnees = await this.preparer(
      dossierId,
      {
        journalId: origine.journal.id,
        datePiece,
        libelle: libelle?.trim() || `Contrepassation de ${origine.numero} : ${origine.libelle}`.slice(0, 300),
        referenceJustificatif: origine.numero,
        lignes: lignesInversees(origine.lignes.map((l) => ({ ...l, taxe: EcrituresService.saisieDeTaxe(l) }))),
      },
      origine.lignes.map((l) => l.taxe?.versionId ?? null),
    );
    const id = await this.repo.creer(dossierId, donnees, auteur, origine.id);
    await this.audit.record({
      actor: acteur,
      module: 'finance',
      entityType: 'Piece',
      entityId: id,
      action: AuditAction.Create,
      newValue: { dossierId, statut: 'BROUILLON', pieceContrepasseeId: origine.id, ...this.trace(donnees) },
    });
    return id;
  }
}

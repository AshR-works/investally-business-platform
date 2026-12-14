import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { controlerSaisie, SaisiePiece, totaux } from '../domain/piece';
import { DonneesPiece, ECRITURES, EcrituresRepository, FiltrePieces, JournalVue, PieceDetail, PieceResume } from './ports';

/** Au-delà, la liste demande un filtre plus étroit (journal, mois). */
export const PIECES_MAX = 500;

/**
 * Journaux et brouillons d'écriture (R1c-1, D111) : consulter, saisir, modifier et supprimer un brouillon. La validation, le
 * numéro et la contrepassation arrivent avec R1c-2. Chaque écriture est auditée dans la même transaction.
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

  private async preparer(dossierId: string, saisie: SaisiePiece): Promise<DonneesPiece> {
    const comptes = [...new Set((saisie.lignes ?? []).map((l) => l.compteId))];
    const contexte = await this.repo.contexte(dossierId, saisie.journalId, comptes);
    const decision = controlerSaisie(saisie, contexte);
    if (!decision.ok) throw new DomainError('VALIDATION', decision.erreurs.join(' '));
    return {
      journalId: saisie.journalId,
      exerciceId: decision.exerciceId,
      datePiece: saisie.datePiece,
      libelle: saisie.libelle.trim(),
      referenceJustificatif: saisie.referenceJustificatif?.trim() || null,
      dateJustificatif: saisie.dateJustificatif || null,
      lignes: saisie.lignes.map((l) => ({ compteId: l.compteId, libelle: l.libelle?.trim() || null, debit: l.debit, credit: l.credit })),
    };
  }

  private trace(d: DonneesPiece) {
    const t = totaux(d.lignes);
    return { journalId: d.journalId, datePiece: d.datePiece, libelle: d.libelle, lignes: d.lignes.length, totalDebit: t.debit, totalCredit: t.credit };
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

  async modifier(dossierId: string, pieceId: string, saisie: SaisiePiece, version: string, acteur: ActorContext): Promise<PieceDetail> {
    return this.uow.run(async () => {
      const avant = await this.piece(dossierId, pieceId);
      await this.brouillonVerrouille(dossierId, pieceId, version);
      const donnees = await this.preparer(dossierId, saisie);
      await this.repo.remplacer(pieceId, donnees);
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
      const avant = await this.piece(dossierId, pieceId);
      await this.brouillonVerrouille(dossierId, pieceId, version);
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
}

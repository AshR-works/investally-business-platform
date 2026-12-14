import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { DossierEdition, EditionsRepository, PeriodeEdition } from '../application/ports';
import type { CompteMouvemente, ExerciceBornes, Mouvement, PieceJournal } from '../domain/editions';

/** Numéro affiché d'une pièce validée : code du journal, année de début de l'exercice, six chiffres (D111). */
const NUMERO = `j.code || '-' || to_char(e.debut, 'YYYY') || '-' || lpad(p.numero::text, 6, '0')`;
/** Pièces validées du dossier dans l'exercice, jusqu'à la fin de la période. Les brouillons n'entrent dans aucune édition. */
const VALIDEES = `p.dossier_id = $1::uuid AND p.exercice_id = $2::uuid AND p.statut = 'VALIDEE' AND p.date_piece <= $3::date`;
const JOINTURES = `FROM comptabilite.ligne l
  JOIN comptabilite.piece p ON p.id = l.piece_id
  JOIN comptabilite.compte c ON c.id = l.compte_id
  JOIN comptabilite.journal j ON j.id = p.journal_id
  JOIN comptabilite.exercice e ON e.id = p.exercice_id`;

const n = (v: string | number | bigint): number => Number(v);

@Injectable()
export class PrismaEditions implements EditionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async dossier(dossierId: string): Promise<DossierEdition | null> {
    return this.prisma.db.dossier.findUnique({ where: { id: dossierId }, select: { raisonSociale: true, devise: true } });
  }

  async exercice(dossierId: string, exerciceId: string): Promise<ExerciceBornes | null> {
    const e = await this.prisma.db.exercice.findFirst({ where: { id: exerciceId, dossierId }, select: { id: true, debut: true, fin: true } });
    return e ? { id: e.id, debut: e.debut.toISOString().slice(0, 10), fin: e.fin.toISOString().slice(0, 10) } : null;
  }

  async soldesParCompte(dossierId: string, periode: PeriodeEdition, classe?: string): Promise<CompteMouvemente[]> {
    const lignes = await this.prisma.db.$queryRawUnsafe<{ numero: string; libelle: string; ad: string; ac: string; pd: string; pc: string }[]>(
      `SELECT c.numero, c.libelle,
              coalesce(sum(l.debit)  FILTER (WHERE p.date_piece <  $4::date), 0)::text AS ad,
              coalesce(sum(l.credit) FILTER (WHERE p.date_piece <  $4::date), 0)::text AS ac,
              coalesce(sum(l.debit)  FILTER (WHERE p.date_piece >= $4::date), 0)::text AS pd,
              coalesce(sum(l.credit) FILTER (WHERE p.date_piece >= $4::date), 0)::text AS pc
         ${JOINTURES}
        WHERE ${VALIDEES} AND ($5::text IS NULL OR left(c.numero, 1) = $5::text)
        GROUP BY c.numero, c.libelle`,
      dossierId,
      periode.exerciceId,
      periode.au,
      periode.du,
      classe ?? null,
    );
    return lignes.map((l) => ({
      numero: l.numero,
      libelle: l.libelle,
      anterieur: { debit: n(l.ad), credit: n(l.ac) },
      periode: { debit: n(l.pd), credit: n(l.pc) },
    }));
  }

  async mouvements(dossierId: string, periode: PeriodeEdition, comptes: { de?: string; a?: string }, limite: number): Promise<Mouvement[]> {
    const lignes = await this.prisma.db.$queryRawUnsafe<
      { numero: string; compte_libelle: string; date_piece: string; journal: string; numero_piece: string; libelle: string; debit: string; credit: string }[]
    >(
      `SELECT c.numero, c.libelle AS compte_libelle, p.date_piece::text AS date_piece, j.code AS journal, ${NUMERO} AS numero_piece,
              coalesce(l.libelle, p.libelle) AS libelle, l.debit::text AS debit, l.credit::text AS credit
         ${JOINTURES}
        WHERE ${VALIDEES}
          AND ($4::text IS NULL OR c.numero >= $4::text)
          AND ($5::text IS NULL OR left(c.numero, length($5::text)) <= $5::text)
        ORDER BY c.numero, p.date_piece, j.code, p.numero, l.rang
        LIMIT $6::int`,
      dossierId,
      periode.exerciceId,
      periode.au,
      comptes.de ?? null,
      comptes.a ?? null,
      limite + 1,
    );
    return lignes.map((l) => ({
      compteNumero: l.numero,
      compteLibelle: l.compte_libelle,
      datePiece: l.date_piece,
      journal: l.journal,
      numeroPiece: l.numero_piece,
      libelle: l.libelle,
      debit: n(l.debit),
      credit: n(l.credit),
    }));
  }

  async pieces(dossierId: string, periode: PeriodeEdition, journalId: string | undefined, limite: number): Promise<PieceJournal[]> {
    const lignes = await this.prisma.db.$queryRawUnsafe<
      {
        piece_id: string;
        journal: string;
        numero_piece: string;
        date_piece: string;
        piece_libelle: string;
        numero: string;
        compte_libelle: string;
        libelle: string | null;
        debit: string;
        credit: string;
      }[]
    >(
      `SELECT p.id AS piece_id, j.code AS journal, ${NUMERO} AS numero_piece, p.date_piece::text AS date_piece, p.libelle AS piece_libelle,
              c.numero, c.libelle AS compte_libelle, l.libelle, l.debit::text AS debit, l.credit::text AS credit
         ${JOINTURES}
        WHERE ${VALIDEES} AND p.date_piece >= $4::date AND ($5::uuid IS NULL OR p.journal_id = $5::uuid)
        ORDER BY j.code, p.numero, l.rang
        LIMIT $6::int`,
      dossierId,
      periode.exerciceId,
      periode.au,
      periode.du,
      journalId ?? null,
      limite + 1,
    );
    const pieces = new Map<string, PieceJournal>();
    for (const l of lignes) {
      const p = pieces.get(l.piece_id) ?? { journal: l.journal, numero: l.numero_piece, datePiece: l.date_piece, libelle: l.piece_libelle, lignes: [] };
      p.lignes.push({ compteNumero: l.numero, compteLibelle: l.compte_libelle, libelle: l.libelle, debit: n(l.debit), credit: n(l.credit) });
      pieces.set(l.piece_id, p);
    }
    return [...pieces.values()];
  }
}

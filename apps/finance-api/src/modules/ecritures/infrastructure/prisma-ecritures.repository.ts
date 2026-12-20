import { Injectable } from '@nestjs/common';
import { DomainError } from '@investally/noyau';
import { PrismaService } from '../../../platform/prisma.service';
import type { DonneesPiece, EcrituresRepository, EtatPiece, FiltrePieces, JournalVue, PieceDetail, PieceResume } from '../application/ports';
import { anomalies, type ContexteSaisie, numeroAffiche, type StatutPiece, type TypeJournal } from '../domain/piece';
import { ecrireTaux, montantTaxe } from '../../taxes';

const jour = (d: Date): string => d.toISOString().slice(0, 10);
const date = (texte: string): Date => new Date(`${texte}T00:00:00Z`);

/** Message d'une garde de la base (`pièce …`, `ligne : …`), sans le reste de l'erreur technique. */
export function gardeEcriture(error: unknown): string | null {
  const texte = error instanceof Error ? error.message : '';
  const trouve = /((?:pièce|ligne)[^\n"]*?:[^\n"]+)/.exec(texte);
  return trouve ? `Refusé par la base : ${trouve[1].trim()}` : null;
}

/** Taxe lue d'une ligne : taux en dix-millièmes de point (19,25 % → 192 500), écrit « 19,25 », et montant attendu au franc. */
function taxeDeLigne(l: {
  baseTaxe: bigint | null;
  codeTaxe: { id: string; code: string } | null;
  versionTaxe: { id: string; taux: { toString(): string } } | null;
}) {
  if (!l.codeTaxe || !l.versionTaxe || l.baseTaxe === null) return null;
  const taux = Math.round(Number(l.versionTaxe.taux.toString()) * 10_000);
  const base = Number(l.baseTaxe);
  return {
    codeTaxeId: l.codeTaxe.id,
    code: l.codeTaxe.code,
    versionId: l.versionTaxe.id,
    taux: ecrireTaux(taux),
    base,
    montantAttendu: montantTaxe(base, taux),
  };
}

/** Version d'une pièce : sa date de modification à la microseconde (une date JavaScript s'arrête à la milliseconde). */
const VERSION = `to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US')`;

@Injectable()
export class PrismaEcritures implements EcrituresRepository {
  constructor(private readonly prisma: PrismaService) {}

  async dossierExiste(dossierId: string): Promise<boolean> {
    return (await this.prisma.db.dossier.count({ where: { id: dossierId } })) > 0;
  }

  async journaux(dossierId: string): Promise<JournalVue[]> {
    const lignes = await this.prisma.db.journal.findMany({
      where: { dossierId },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, libelle: true, type: true, actif: true, compteContrepartie: { select: { id: true, numero: true, libelle: true } } },
    });
    return lignes.map((j) => ({ id: j.id, code: j.code, libelle: j.libelle, type: j.type as TypeJournal, actif: j.actif, contrepartie: j.compteContrepartie }));
  }

  async contexte(dossierId: string, journalId: string, compteIds: readonly string[], codeTaxeIds: readonly string[]): Promise<ContexteSaisie> {
    const [journal, exercices, comptes, codes] = await Promise.all([
      this.prisma.db.journal.findFirst({
        where: { id: journalId, dossierId },
        select: { id: true, code: true, type: true, actif: true, compteContrepartieId: true },
      }),
      this.prisma.db.exercice.findMany({ where: { dossierId }, select: { id: true, debut: true, fin: true, statut: true } }),
      this.prisma.db.compte.findMany({ where: { dossierId, id: { in: [...compteIds] } }, select: { id: true, numero: true, actif: true, collectif: true } }),
      codeTaxeIds.length
        ? this.prisma.db.codeTaxe.findMany({
            where: { dossierId, id: { in: [...codeTaxeIds] } },
            select: {
              id: true,
              code: true,
              actif: true,
              compteTaxeId: true,
              compteMiroirId: true,
              compteAttenteId: true,
              versions: { select: { id: true, valableDu: true, valableAu: true }, orderBy: { valableDu: 'asc' } },
            },
          })
        : Promise.resolve([]),
    ]);
    return {
      journal: journal ? { ...journal, type: journal.type as TypeJournal } : null,
      exercices: exercices.map((e) => ({ id: e.id, debut: jour(e.debut), fin: jour(e.fin), statut: e.statut as 'OUVERT' | 'CLOS' })),
      comptes: new Map(comptes.map((c) => [c.id, c])),
      codesTaxe: new Map(
        codes.map((c) => [
          c.id,
          {
            id: c.id,
            code: c.code,
            actif: c.actif,
            comptes: [c.compteTaxeId, c.compteMiroirId, c.compteAttenteId].filter((x): x is string => x !== null),
            versions: c.versions.map((v) => ({ id: v.id, valableDu: jour(v.valableDu), valableAu: v.valableAu ? jour(v.valableAu) : null })),
          },
        ]),
      ),
    };
  }

  async pieces(dossierId: string, filtre: FiltrePieces, limite: number): Promise<PieceResume[]> {
    let periode = {};
    if (filtre.mois) {
      const debut = date(`${filtre.mois}-01`);
      const suivant = new Date(Date.UTC(debut.getUTCFullYear(), debut.getUTCMonth() + 1, 1));
      periode = { datePiece: { gte: debut, lt: suivant } };
    }
    const lignes = await this.prisma.db.piece.findMany({
      where: { dossierId, ...(filtre.journalId ? { journalId: filtre.journalId } : {}), ...(filtre.statut ? { statut: filtre.statut } : {}), ...periode },
      orderBy: [{ datePiece: 'desc' }, { createdAt: 'desc' }],
      take: limite,
      select: {
        id: true,
        datePiece: true,
        libelle: true,
        statut: true,
        numero: true,
        pieceContrepasseeId: true,
        pieceCorrigeeId: true,
        journal: { select: { code: true } },
        exercice: { select: { debut: true } },
        lignes: { select: { debit: true, credit: true } },
        contrepassations: { select: { statut: true } },
      },
    });
    return lignes.map((p) => ({
      id: p.id,
      journal: p.journal.code,
      datePiece: jour(p.datePiece),
      libelle: p.libelle,
      statut: p.statut as StatutPiece,
      numero: numeroAffiche(p.journal.code, jour(p.exercice.debut), p.numero === null ? null : Number(p.numero)),
      totalDebit: p.lignes.reduce((s, l) => s + Number(l.debit), 0),
      totalCredit: p.lignes.reduce((s, l) => s + Number(l.credit), 0),
      lignes: p.lignes.length,
      estContrepassation: p.pieceContrepasseeId !== null,
      contrepassee: p.contrepassations.some((c) => c.statut === 'VALIDEE'),
      contrepassationEnAttente: p.contrepassations.some((c) => c.statut === 'BROUILLON'),
      estCorrection: p.pieceCorrigeeId !== null,
    }));
  }

  async piece(dossierId: string, pieceId: string): Promise<PieceDetail | null> {
    const p = await this.prisma.db.piece.findFirst({
      where: { id: pieceId, dossierId },
      select: {
        id: true,
        exerciceId: true,
        datePiece: true,
        libelle: true,
        referenceJustificatif: true,
        dateJustificatif: true,
        statut: true,
        numero: true,
        creePar: true,
        createdAt: true,
        modifieePar: true,
        validePar: true,
        valideLe: true,
        exercice: { select: { debut: true } },
        dossier: { select: { toleranceTaxe: true } },
        pieceContrepassee: { select: { id: true, numero: true, journal: { select: { code: true } }, exercice: { select: { debut: true } } } },
        contrepassations: { select: { id: true, numero: true, journal: { select: { code: true } }, exercice: { select: { debut: true } } } },
        pieceCorrigee: {
          select: {
            id: true,
            numero: true,
            journal: { select: { code: true } },
            exercice: { select: { debut: true } },
            contrepassations: { select: { statut: true } },
          },
        },
        pieceContrepasseeId: true,
        journal: { select: { id: true, code: true, libelle: true, compteContrepartieId: true, compteContrepartie: { select: { numero: true } } } },
        lignes: {
          orderBy: { rang: 'asc' },
          select: {
            rang: true,
            libelle: true,
            debit: true,
            credit: true,
            baseTaxe: true,
            compte: { select: { id: true, numero: true, libelle: true } },
            codeTaxe: { select: { id: true, code: true } },
            versionTaxe: { select: { id: true, taux: true } },
          },
        },
      },
    });
    if (!p) return null;
    const reference = (x: { id: string; numero: bigint | null; journal: { code: string }; exercice: { debut: Date } } | null | undefined) =>
      x ? { id: x.id, numero: numeroAffiche(x.journal.code, jour(x.exercice.debut), x.numero === null ? null : Number(x.numero)) } : null;
    const [{ version }] = await this.prisma.db.$queryRawUnsafe<{ version: string }[]>(
      `SELECT ${VERSION} AS version FROM comptabilite.piece WHERE id = $1::uuid`,
      p.id,
    );
    const lignes = p.lignes.map((l) => ({
      rang: l.rang,
      compteId: l.compte.id,
      compteNumero: l.compte.numero,
      compteLibelle: l.compte.libelle,
      libelle: l.libelle,
      debit: Number(l.debit),
      credit: Number(l.credit),
      taxe: taxeDeLigne(l),
    }));
    const statut = p.statut as StatutPiece;
    const journal = {
      id: p.journal.id,
      code: p.journal.code,
      libelle: p.journal.libelle,
      compteContrepartieId: p.journal.compteContrepartieId,
      contrepartieNumero: p.journal.compteContrepartie?.numero ?? null,
    };
    return {
      id: p.id,
      journal,
      exerciceId: p.exerciceId,
      datePiece: jour(p.datePiece),
      libelle: p.libelle,
      referenceJustificatif: p.referenceJustificatif,
      dateJustificatif: p.dateJustificatif ? jour(p.dateJustificatif) : null,
      statut,
      numero: numeroAffiche(p.journal.code, jour(p.exercice.debut), p.numero === null ? null : Number(p.numero)),
      creePar: p.creePar,
      creeLe: p.createdAt.toISOString(),
      modifieePar: p.modifieePar,
      validePar: p.validePar,
      valideLe: p.valideLe ? p.valideLe.toISOString() : null,
      pieceContrepassee: reference(p.pieceContrepassee),
      contrepassation: reference(p.contrepassations[0]),
      pieceCorrigee: p.pieceCorrigee
        ? { ...reference(p.pieceCorrigee)!, contrepassationValidee: p.pieceCorrigee.contrepassations.some((c) => c.statut === 'VALIDEE') }
        : null,
      correctionEnAttente: p.pieceContrepasseeId
        ? await this.prisma.db.piece.findFirst({ where: { pieceCorrigeeId: p.pieceContrepasseeId, statut: 'BROUILLON' }, select: { id: true } })
        : null,
      version,
      lignes,
      anomalies:
        statut === 'BROUILLON'
          ? anomalies(
              lignes.map((l) => ({ ...l, taxe: l.taxe && { code: l.taxe.code, base: l.taxe.base, montantAttendu: l.taxe.montantAttendu } })),
              journal,
              p.dossier.toleranceTaxe,
            )
          : [],
    };
  }

  async verrouiller(dossierId: string, pieceId: string): Promise<EtatPiece | null> {
    const [etat] = await this.prisma.db.$queryRawUnsafe<EtatPiece[]>(
      `SELECT statut, ${VERSION} AS version FROM comptabilite.piece WHERE id = $1::uuid AND dossier_id = $2::uuid FOR UPDATE`,
      pieceId,
      dossierId,
    );
    return etat ?? null;
  }

  private lignes(donnees: DonneesPiece) {
    return donnees.lignes.map((l, i) => ({
      rang: i + 1,
      compteId: l.compteId,
      libelle: l.libelle,
      debit: BigInt(l.debit),
      credit: BigInt(l.credit),
      codeTaxeId: l.taxe?.codeTaxeId ?? null,
      codeTaxeVersionId: l.taxe?.versionId ?? null,
      baseTaxe: l.taxe ? BigInt(l.taxe.base) : null,
    }));
  }

  private entete(donnees: DonneesPiece) {
    return {
      journalId: donnees.journalId,
      exerciceId: donnees.exerciceId,
      datePiece: date(donnees.datePiece),
      libelle: donnees.libelle,
      referenceJustificatif: donnees.referenceJustificatif,
      dateJustificatif: donnees.dateJustificatif ? date(donnees.dateJustificatif) : null,
    };
  }

  private async garder<T>(travail: () => Promise<T>): Promise<T> {
    try {
      return await travail();
    } catch (error) {
      const garde = gardeEcriture(error);
      if (garde) throw new DomainError('CONFLICT', garde);
      throw error;
    }
  }

  creer(dossierId: string, donnees: DonneesPiece, auteur: string, contrepasse?: string, corrigee?: string): Promise<string> {
    return this.garder(async () => {
      const cree = await this.prisma.db.piece.create({
        data: {
          dossierId,
          ...this.entete(donnees),
          creePar: auteur,
          ...(contrepasse ? { pieceContrepasseeId: contrepasse } : {}),
          ...(corrigee ? { pieceCorrigeeId: corrigee } : {}),
          lignes: { create: this.lignes(donnees) },
        },
        select: { id: true },
      });
      return cree.id;
    });
  }

  remplacer(pieceId: string, donnees: DonneesPiece, modifieePar: readonly string[]): Promise<void> {
    return this.garder(async () => {
      await this.prisma.db.ligne.deleteMany({ where: { pieceId } });
      await this.prisma.db.piece.update({
        where: { id: pieceId },
        data: { ...this.entete(donnees), modifieePar: [...modifieePar], lignes: { create: this.lignes(donnees) } },
      });
    });
  }

  valider(pieceId: string, validateur: string): Promise<void> {
    return this.garder(async () => {
      await this.prisma.db.piece.update({ where: { id: pieceId }, data: { statut: 'VALIDEE', validePar: validateur } });
    });
  }

  supprimer(pieceId: string): Promise<void> {
    return this.garder(async () => {
      await this.prisma.db.piece.delete({ where: { id: pieceId } });
    });
  }
}

import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../platform/prisma.service';
import type { IdentiteSociete, PeriodeExercice } from '../domain/societe';
import type { Copie, DemandeCreation, SocietesRepository, SocieteVue } from '../application/ports';

const CHAMPS = {
  id: true,
  raisonSociale: true,
  sigle: true,
  formeJuridique: true,
  identifiantFiscal: true,
  rccm: true,
  activite: true,
  regimeFiscal: true,
  devise: true,
  societeMereId: true,
  createdAt: true,
  societeMere: { select: { raisonSociale: true } },
} as const;
type Ligne = Prisma.DossierGetPayload<{ select: typeof CHAMPS }>;

const vue = (l: Ligne): SocieteVue => ({
  id: l.id,
  raisonSociale: l.raisonSociale,
  sigle: l.sigle,
  formeJuridique: l.formeJuridique,
  identifiantFiscal: l.identifiantFiscal,
  rccm: l.rccm,
  activite: l.activite,
  regimeFiscal: l.regimeFiscal,
  devise: l.devise,
  societeMereId: l.societeMereId,
  societeMere: l.societeMere?.raisonSociale ?? null,
  creeLe: l.createdAt.toISOString(),
});

const jour = (d: Date) => d.toISOString().slice(0, 10);
const date = (t: string) => new Date(`${t}T00:00:00Z`);

/**
 * Sociétés du groupe (G-b). La création copie, dans la transaction en cours, le plan de comptes, les journaux, les codes de taxe
 * (avec leurs versions datées) et les modèles d'écritures actifs (D130) de la société source, puis ouvre le premier exercice ; la base crée ses douze périodes et tient
 * toutes ses garanties (rattachement à un seul niveau, comptes, journaux, taxes, exercices).
 */
@Injectable()
export class PrismaSocietesRepository implements SocietesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async lister(): Promise<SocieteVue[]> {
    // Tête de groupe d'abord, puis ses sociétés rattachées par ordre de création.
    const lignes = await this.prisma.db.dossier.findMany({ select: CHAMPS, orderBy: { createdAt: 'asc' } });
    return lignes.map(vue).sort((a, b) => Number(a.societeMereId !== null) - Number(b.societeMereId !== null));
  }

  async lire(id: string): Promise<SocieteVue | null> {
    const l = await this.prisma.db.dossier.findUnique({ where: { id }, select: CHAMPS });
    return l ? vue(l) : null;
  }

  async exercices(dossierId: string): Promise<(PeriodeExercice & { statut: string })[]> {
    const lignes = await this.prisma.db.exercice.findMany({ where: { dossierId }, select: { debut: true, fin: true, statut: true } });
    return lignes.map((e) => ({ debut: jour(e.debut), fin: jour(e.fin), statut: e.statut }));
  }

  async creer(demande: DemandeCreation): Promise<{ id: string; exerciceId: string; copie: Copie }> {
    const db = this.prisma.db;
    const source = await db.dossier.findUniqueOrThrow({
      where: { id: demande.sourceId },
      select: { pays: true, zone: true, devise: true, longueurComptes: true, toleranceTaxe: true },
    });
    const { id } = await db.dossier.create({ data: { ...source, ...demande.identite, societeMereId: demande.societeMereId }, select: { id: true } });

    // Plan de comptes : tous les comptes, actifs ou non, avec leurs propriétés.
    const comptes = await db.compte.findMany({
      where: { dossierId: demande.sourceId },
      select: { id: true, numero: true, libelle: true, collectif: true, lettrable: true, actif: true },
      orderBy: { numero: 'asc' },
    });
    await db.compte.createMany({ data: comptes.map(({ id: _ancien, ...c }) => ({ ...c, dossierId: id })) });
    const nouveaux = new Map((await db.compte.findMany({ where: { dossierId: id }, select: { id: true, numero: true } })).map((c) => [c.numero, c.id]));
    const numeroDe = new Map(comptes.map((c) => [c.id, c.numero]));
    const correspondant = (ancien: string | null): string | null => (ancien === null ? null : (nouveaux.get(numeroDe.get(ancien) ?? '') ?? null));

    const journaux = await db.journal.findMany({
      where: { dossierId: demande.sourceId },
      select: { code: true, libelle: true, type: true, actif: true, compteContrepartieId: true },
      orderBy: { code: 'asc' },
    });
    await db.journal.createMany({
      data: journaux.map((j) => ({
        dossierId: id,
        code: j.code,
        libelle: j.libelle,
        type: j.type,
        actif: j.actif,
        compteContrepartieId: correspondant(j.compteContrepartieId),
      })),
    });

    const codes = await db.codeTaxe.findMany({
      where: { dossierId: demande.sourceId },
      select: {
        code: true,
        libelle: true,
        sens: true,
        compteTaxeId: true,
        compteMiroirId: true,
        compteAttenteId: true,
        exigibilite: true,
        prixTtc: true,
        rubriqueDeclaration: true,
        actif: true,
        versions: { select: { taux: true, tauxPrincipal: true, tauxAdditionnel: true, valableDu: true, valableAu: true }, orderBy: { valableDu: 'asc' } },
      },
      orderBy: { code: 'asc' },
    });
    let versionsTaxe = 0;
    for (const { versions, compteTaxeId, compteMiroirId, compteAttenteId, ...code } of codes) {
      await db.codeTaxe.create({
        data: {
          ...code,
          dossierId: id,
          compteTaxeId: correspondant(compteTaxeId) as string,
          compteMiroirId: correspondant(compteMiroirId),
          compteAttenteId: correspondant(compteAttenteId),
          versions: { create: versions },
        },
      });
      versionsTaxe += versions.length;
    }

    // Modèles d'écritures actifs (D130, 4a) : journal, comptes et codes de taxe repris par leur code ou leur numéro dans la nouvelle société.
    const journalDe = new Map((await db.journal.findMany({ where: { dossierId: id }, select: { id: true, code: true } })).map((j) => [j.code, j.id]));
    const codeDe = new Map((await db.codeTaxe.findMany({ where: { dossierId: id }, select: { id: true, code: true } })).map((c) => [c.code, c.id]));
    const ancienJournal = new Map(
      (await db.journal.findMany({ where: { dossierId: demande.sourceId }, select: { id: true, code: true } })).map((j) => [j.id, j.code]),
    );
    const ancienCode = new Map(
      (await db.codeTaxe.findMany({ where: { dossierId: demande.sourceId }, select: { id: true, code: true } })).map((c) => [c.id, c.code]),
    );
    const modeles = await db.modeleEcriture.findMany({
      where: { dossierId: demande.sourceId, actif: true },
      select: {
        nom: true,
        journalId: true,
        libelle: true,
        creePar: true,
        lignes: {
          select: { rang: true, compteId: true, libelle: true, sens: true, montant: true, codeTaxeId: true, baseTaxe: true },
          orderBy: { rang: 'asc' },
        },
      },
      orderBy: { nom: 'asc' },
    });
    for (const m of modeles) {
      const copie = await db.modeleEcriture.create({
        data: { dossierId: id, nom: m.nom, journalId: journalDe.get(ancienJournal.get(m.journalId) ?? '') as string, libelle: m.libelle, creePar: m.creePar },
        select: { id: true },
      });
      await db.ligneModele.createMany({
        data: m.lignes.map((l) => ({
          ...l,
          modeleId: copie.id,
          dossierId: id,
          compteId: correspondant(l.compteId) as string,
          codeTaxeId: l.codeTaxeId === null ? null : (codeDe.get(ancienCode.get(l.codeTaxeId) ?? '') ?? null),
        })),
      });
    }

    const exercice = await db.exercice.create({
      data: { dossierId: id, debut: date(demande.exercice.debut), fin: date(demande.exercice.fin) },
      select: { id: true },
    });
    return {
      id,
      exerciceId: exercice.id,
      copie: { comptes: comptes.length, journaux: journaux.length, codesTaxe: codes.length, versionsTaxe, modeles: modeles.length },
    };
  }

  async modifierIdentite(id: string, fiche: IdentiteSociete): Promise<SocieteVue> {
    return vue(await this.prisma.db.dossier.update({ where: { id }, data: fiche, select: CHAMPS }));
  }
}

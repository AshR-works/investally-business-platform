import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { CodeTaxeEnregistre, DossierTaxes, TaxesRepository } from '../application/ports';
import type { CodeExistant, DonneesCode } from '../domain/difference-taxes';
import { lireTaux, tauxPourLaBase } from '../domain/taux';
import type { Exigibilite, Sens, VersionLue } from '../domain/taxes-csv';

const RESUME = { id: true, raisonSociale: true, longueurComptes: true } as const;
const COMPTE = { select: { numero: true, libelle: true } } as const;

/** `Decimal` de la base → dix-millièmes de point. La base garantit un taux de 0 à 100 à quatre décimales (T3). */
const dixMilliemes = (valeur: { toString(): string }): number => {
  const taux = lireTaux(valeur.toString());
  if (taux === null) throw new Error(`Taux illisible en base : ${valeur.toString()}`);
  return taux;
};
const dixMilliemesOuNull = (valeur: { toString(): string } | null) => (valeur === null ? null : dixMilliemes(valeur));
const jour = (date: Date | null) => (date === null ? null : date.toISOString().slice(0, 10));
const date = (jourIso: string | null) => (jourIso === null ? null : new Date(`${jourIso}T00:00:00Z`));

const versionPourLaBase = (v: VersionLue) => ({
  taux: tauxPourLaBase(v.taux),
  tauxPrincipal: v.tauxPrincipal === null ? null : tauxPourLaBase(v.tauxPrincipal),
  tauxAdditionnel: v.tauxAdditionnel === null ? null : tauxPourLaBase(v.tauxAdditionnel),
  valableDu: date(v.valableDu)!,
  valableAu: date(v.valableAu),
});

const codePourLaBase = (d: DonneesCode) => ({
  libelle: d.libelle,
  sens: d.sens,
  compteTaxeId: d.compteTaxeId,
  compteMiroirId: d.compteMiroirId,
  compteAttenteId: d.compteAttenteId,
  exigibilite: d.exigibilite,
  prixTtc: d.prixTtc,
  rubriqueDeclaration: d.rubrique,
  actif: d.actif,
});

/** Codes de taxe. Les garanties de fond (comptes du dossier, versions sans chevauchement, rien de supprimé) sont aussi en base (T1 à T5). */
@Injectable()
export class PrismaTaxes implements TaxesRepository {
  constructor(private readonly prisma: PrismaService) {}

  dossiers(): Promise<DossierTaxes[]> {
    return this.prisma.db.dossier.findMany({ select: RESUME, orderBy: { createdAt: 'asc' } });
  }

  dossier(id: string): Promise<DossierTaxes | null> {
    return this.prisma.db.dossier.findUnique({ where: { id }, select: RESUME });
  }

  async comptes(dossierId: string): Promise<Map<string, string>> {
    const comptes = await this.prisma.db.compte.findMany({ where: { dossierId }, select: { id: true, numero: true } });
    return new Map(comptes.map((c) => [c.numero, c.id]));
  }

  async codesExistants(dossierId: string): Promise<CodeExistant[]> {
    const [codes, utilisations] = await Promise.all([
      this.prisma.db.codeTaxe.findMany({ where: { dossierId }, include: { versions: true } }),
      // Dernière pièce validée qui applique chaque version (R1e-2a, RG-TVA-06) : la base refuse aussi (T8), ceci donne un message par ligne.
      this.prisma.db.$queryRawUnsafe<{ version_id: string; derniere: Date }[]>(
        `SELECT l.code_taxe_version_id AS version_id, max(p.date_piece) AS derniere
           FROM comptabilite.ligne l JOIN comptabilite.piece p ON p.id = l.piece_id
          WHERE p.dossier_id = $1::uuid AND p.statut = 'VALIDEE' AND l.code_taxe_version_id IS NOT NULL
          GROUP BY l.code_taxe_version_id`,
        dossierId,
      ),
    ]);
    const derniere = new Map(utilisations.map((u) => [u.version_id, jour(u.derniere)]));
    return codes.map((c) => ({
      id: c.id,
      code: c.code,
      libelle: c.libelle,
      sens: c.sens as Sens,
      compteTaxeId: c.compteTaxeId,
      compteMiroirId: c.compteMiroirId,
      compteAttenteId: c.compteAttenteId,
      exigibilite: c.exigibilite as Exigibilite | null,
      prixTtc: c.prixTtc,
      rubrique: c.rubriqueDeclaration,
      actif: c.actif,
      versions: c.versions.map((v) => ({
        id: v.id,
        taux: dixMilliemes(v.taux),
        tauxPrincipal: dixMilliemesOuNull(v.tauxPrincipal),
        tauxAdditionnel: dixMilliemesOuNull(v.tauxAdditionnel),
        valableDu: jour(v.valableDu)!,
        valableAu: jour(v.valableAu),
        derniereUtilisation: derniere.get(v.id) ?? null,
      })),
    }));
  }

  async creerCode(dossierId: string, donnees: DonneesCode): Promise<string> {
    const { id } = await this.prisma.db.codeTaxe.create({ data: { dossierId, code: donnees.code, ...codePourLaBase(donnees) }, select: { id: true } });
    return id;
  }

  async modifierCode(dossierId: string, id: string, donnees: DonneesCode): Promise<void> {
    await this.prisma.db.codeTaxe.update({ where: { id, dossierId }, data: codePourLaBase(donnees) });
  }

  async creerVersion(codeTaxeId: string, version: VersionLue): Promise<void> {
    await this.prisma.db.codeTaxeVersion.create({ data: { codeTaxeId, ...versionPourLaBase(version) } });
  }

  async modifierVersion(id: string, version: VersionLue): Promise<void> {
    await this.prisma.db.codeTaxeVersion.update({ where: { id }, data: versionPourLaBase(version) });
  }

  async comptesOuverts(dossierId: string): Promise<Map<string, string>> {
    const comptes = await this.prisma.db.compte.findMany({ where: { dossierId, actif: true, collectif: false }, select: { id: true, numero: true } });
    return new Map(comptes.map((c) => [c.numero, c.id]));
  }

  async changerEtat(dossierId: string, id: string, actif: boolean): Promise<boolean> {
    const { count } = await this.prisma.db.codeTaxe.updateMany({ where: { id, dossierId }, data: { actif } });
    return count === 1;
  }

  async tolerance(dossierId: string): Promise<number | null> {
    const d = await this.prisma.db.dossier.findUnique({ where: { id: dossierId }, select: { toleranceTaxe: true } });
    return d ? d.toleranceTaxe : null;
  }

  async reglerTolerance(dossierId: string, tolerance: number): Promise<void> {
    await this.prisma.db.dossier.update({ where: { id: dossierId }, data: { toleranceTaxe: tolerance } });
  }

  async lister(dossierId: string): Promise<CodeTaxeEnregistre[]> {
    const codes = await this.prisma.db.codeTaxe.findMany({
      where: { dossierId },
      include: { compteTaxe: COMPTE, compteMiroir: COMPTE, compteAttente: COMPTE, versions: { orderBy: { valableDu: 'asc' } } },
      orderBy: { code: 'asc' },
    });
    return codes.map((c) => ({
      id: c.id,
      code: c.code,
      libelle: c.libelle,
      sens: c.sens as Sens,
      compteTaxe: c.compteTaxe,
      compteMiroir: c.compteMiroir,
      compteAttente: c.compteAttente,
      exigibilite: c.exigibilite as Exigibilite | null,
      prixTtc: c.prixTtc,
      rubrique: c.rubriqueDeclaration,
      actif: c.actif,
      versions: c.versions.map((v) => ({
        id: v.id,
        taux: dixMilliemes(v.taux),
        tauxPrincipal: dixMilliemesOuNull(v.tauxPrincipal),
        tauxAdditionnel: dixMilliemesOuNull(v.tauxAdditionnel),
        valableDu: jour(v.valableDu)!,
        valableAu: jour(v.valableAu),
      })),
    }));
  }
}

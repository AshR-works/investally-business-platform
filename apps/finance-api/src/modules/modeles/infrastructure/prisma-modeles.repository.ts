import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { ModeleVue, ModelesRepository } from '../application/ports';
import type { LigneControlee, ModeleControle, Referentiel } from '../domain/modele';

const CHAMPS = {
  id: true,
  nom: true,
  journalId: true,
  libelle: true,
  actif: true,
  version: true,
  lignes: {
    select: { rang: true, compteId: true, libelle: true, sens: true, montant: true, codeTaxeId: true, baseTaxe: true },
    orderBy: { rang: 'asc' as const },
  },
};

const lignesEnBase = (dossierId: string, modeleId: string, lignes: readonly LigneControlee[]) =>
  lignes.map((l) => ({
    modeleId,
    dossierId,
    rang: l.rang,
    compteId: l.compteId,
    libelle: l.libelle,
    sens: l.sens,
    montant: l.montant === null ? null : BigInt(l.montant),
    codeTaxeId: l.codeTaxeId,
    baseTaxe: l.base === null ? null : BigInt(l.base),
  }));

/** Modèles d'écritures (D130) : lecture avec le journal, les comptes et les codes de taxe de la société ; la base tient M1 à M5. */
@Injectable()
export class PrismaModeles implements ModelesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async dossierExiste(dossierId: string): Promise<boolean> {
    return (await this.prisma.db.dossier.count({ where: { id: dossierId } })) === 1;
  }

  async lister(dossierId: string, inactifs: boolean): Promise<ModeleVue[]> {
    const modeles = await this.prisma.db.modeleEcriture.findMany({
      where: { dossierId, ...(inactifs ? {} : { actif: true }) },
      select: CHAMPS,
    });
    const tries = modeles.sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
    return this.vues(dossierId, tries);
  }

  async lire(dossierId: string, id: string): Promise<ModeleVue | null> {
    const m = await this.prisma.db.modeleEcriture.findFirst({ where: { id, dossierId }, select: CHAMPS });
    return m ? (await this.vues(dossierId, [m]))[0] : null;
  }

  private async vues(
    dossierId: string,
    modeles: Awaited<ReturnType<typeof this.prisma.db.modeleEcriture.findMany<{ select: typeof CHAMPS }>>>,
  ): Promise<ModeleVue[]> {
    if (!modeles.length) return [];
    const db = this.prisma.db;
    const [journaux, comptes, codes] = await Promise.all([
      db.journal.findMany({ where: { dossierId, id: { in: [...new Set(modeles.map((m) => m.journalId))] } }, select: { id: true, code: true, libelle: true } }),
      db.compte.findMany({
        where: { dossierId, id: { in: [...new Set(modeles.flatMap((m) => m.lignes.map((l) => l.compteId)))] } },
        select: { id: true, numero: true, libelle: true },
      }),
      db.codeTaxe.findMany({
        where: { dossierId, id: { in: [...new Set(modeles.flatMap((m) => m.lignes.flatMap((l) => (l.codeTaxeId ? [l.codeTaxeId] : []))))] } },
        select: { id: true, code: true },
      }),
    ]);
    const journal = new Map(journaux.map((j) => [j.id, j]));
    const compte = new Map(comptes.map((c) => [c.id, c]));
    const code = new Map(codes.map((c) => [c.id, c]));
    return modeles.map((m) => ({
      id: m.id,
      nom: m.nom,
      journal: journal.get(m.journalId)!,
      libelle: m.libelle,
      actif: m.actif,
      version: m.version,
      lignes: m.lignes.map((l) => ({
        rang: l.rang,
        compte: compte.get(l.compteId)!,
        libelle: l.libelle,
        sens: l.sens as 'D' | 'C',
        montant: l.montant === null ? null : Number(l.montant),
        codeTaxe: l.codeTaxeId ? code.get(l.codeTaxeId)! : null,
        base: l.baseTaxe === null ? null : Number(l.baseTaxe),
      })),
    }));
  }

  async referentiel(dossierId: string): Promise<Referentiel> {
    const db = this.prisma.db;
    const [journaux, comptes, codes] = await Promise.all([
      db.journal.findMany({ where: { dossierId }, select: { id: true, code: true, actif: true, type: true } }),
      db.compte.findMany({ where: { dossierId }, select: { id: true, numero: true, actif: true, collectif: true } }),
      db.codeTaxe.findMany({ where: { dossierId }, select: { id: true, code: true, actif: true } }),
    ]);
    return {
      journaux: new Map(journaux.map(({ id, ...j }) => [id, j])),
      comptes: new Map(comptes.map(({ id, ...c }) => [id, c])),
      codesTaxe: new Map(codes.map(({ id, ...c }) => [id, c])),
    };
  }

  async autresNoms(dossierId: string, saufId?: string): Promise<string[]> {
    const lignes = await this.prisma.db.modeleEcriture.findMany({ where: { dossierId, ...(saufId ? { id: { not: saufId } } : {}) }, select: { nom: true } });
    return lignes.map((l) => l.nom);
  }

  async creer(dossierId: string, modele: ModeleControle, creePar: string): Promise<string> {
    const db = this.prisma.db;
    const { id } = await db.modeleEcriture.create({
      data: { dossierId, nom: modele.nom, journalId: modele.journalId, libelle: modele.libelle, creePar },
      select: { id: true },
    });
    await db.ligneModele.createMany({ data: lignesEnBase(dossierId, id, modele.lignes) });
    return id;
  }

  async modifier(dossierId: string, id: string, versionLue: number, modele: ModeleControle): Promise<boolean> {
    const db = this.prisma.db;
    const { count } = await db.modeleEcriture.updateMany({
      where: { id, dossierId, version: versionLue },
      data: { nom: modele.nom, journalId: modele.journalId, libelle: modele.libelle, version: { increment: 1 } },
    });
    if (count !== 1) return false;
    await db.ligneModele.deleteMany({ where: { modeleId: id, dossierId } });
    await db.ligneModele.createMany({ data: lignesEnBase(dossierId, id, modele.lignes) });
    return true;
  }

  async changerEtat(dossierId: string, id: string, versionLue: number, actif: boolean): Promise<boolean> {
    const { count } = await this.prisma.db.modeleEcriture.updateMany({
      where: { id, dossierId, version: versionLue },
      data: { actif, version: { increment: 1 } },
    });
    return count === 1;
  }
}

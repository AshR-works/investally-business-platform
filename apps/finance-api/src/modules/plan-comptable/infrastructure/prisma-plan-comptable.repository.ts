import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { CompteVue, DossierResume, PlanComptableRepository } from '../application/ports';
import type { CompteExistant, ModificationCompte } from '../domain/difference-plan';
import type { SaisieCompte } from '../domain/nouveau-compte';
import type { LignePlan } from '../domain/plan-csv';

const RESUME = { id: true, raisonSociale: true, devise: true, longueurComptes: true } as const;
const VUE = { id: true, numero: true, libelle: true, collectif: true, lettrable: true, actif: true } as const;

/** Dossiers et plan de comptes. Les règles de fond (longueur des numéros, compte mouvementé figé) sont aussi gardées en base. */
@Injectable()
export class PrismaPlanComptable implements PlanComptableRepository {
  constructor(private readonly prisma: PrismaService) {}

  dossiers(): Promise<DossierResume[]> {
    return this.prisma.db.dossier.findMany({ select: RESUME, orderBy: { createdAt: 'asc' } });
  }

  dossier(id: string): Promise<DossierResume | null> {
    return this.prisma.db.dossier.findUnique({ where: { id }, select: RESUME });
  }

  async comptesExistants(dossierId: string): Promise<CompteExistant[]> {
    const comptes = await this.prisma.db.compte.findMany({ where: { dossierId }, select: { ...VUE, _count: { select: { lignes: true } } } });
    return comptes.map(({ _count, ...c }) => ({ ...c, mouvemente: _count.lignes > 0 }));
  }

  async creer(dossierId: string, comptes: readonly LignePlan[]): Promise<void> {
    if (comptes.length === 0) return;
    await this.prisma.db.compte.createMany({
      data: comptes.map((c) => ({ dossierId, numero: c.numero, libelle: c.libelle, collectif: c.collectif, lettrable: c.lettrable, actif: c.actif })),
    });
  }

  async modifier(dossierId: string, comptes: readonly ModificationCompte[]): Promise<void> {
    for (const c of comptes) {
      await this.prisma.db.compte.update({
        where: { id: c.id, dossierId },
        data: { libelle: c.libelle, lettrable: c.lettrable, actif: c.actif, collectif: c.collectif, updatedAt: new Date() },
      });
    }
  }

  async creerUn(dossierId: string, compte: SaisieCompte): Promise<CompteVue | null> {
    // ON CONFLICT DO NOTHING plutôt qu'une exception : une erreur SQL annulerait la transaction de l'audit.
    const { count } = await this.prisma.db.compte.createMany({ data: [{ dossierId, ...compte, actif: true }], skipDuplicates: true });
    if (count === 0) return null;
    return this.prisma.db.compte.findUnique({ where: { dossierId_numero: { dossierId, numero: compte.numero } }, select: VUE });
  }

  lister(dossierId: string, filtre: { classe?: number; recherche?: string }): Promise<CompteVue[]> {
    const recherche = filtre.recherche?.trim();
    return this.prisma.db.compte.findMany({
      where: {
        dossierId,
        ...(filtre.classe ? { numero: { startsWith: String(filtre.classe) } } : {}),
        ...(recherche ? { OR: [{ numero: { startsWith: recherche } }, { libelle: { contains: recherche, mode: 'insensitive' as const } }] } : {}),
      },
      select: VUE,
      orderBy: { numero: 'asc' },
    });
  }
}

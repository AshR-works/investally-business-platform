import { Injectable } from '@nestjs/common';
import { DomainError } from '@investally/noyau';
import { PrismaService } from '../../../platform/prisma.service';
import type { DossierDetail, ExerciceVue, ExercicesRepository } from '../application/ports';
import type { StatutExercice } from '../domain/exercice';

const jour = (d: Date): string => d.toISOString().slice(0, 10);
const horodatage = (d: Date | null): string | null => (d ? d.toISOString() : null);

/** Message d'une garde de la base (`exercice : …`), sans le reste de l'erreur technique. */
export function gardeExercice(error: unknown): string | null {
  const texte = error instanceof Error ? error.message : '';
  const trouve = /exercice : ([^\n"]+)/.exec(texte);
  return trouve ? `Refusé par la base : ${trouve[1].trim()}` : null;
}

@Injectable()
export class PrismaExercices implements ExercicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  dossier(id: string): Promise<DossierDetail | null> {
    return this.prisma.db.dossier.findUnique({
      where: { id },
      select: { id: true, raisonSociale: true, pays: true, zone: true, devise: true, longueurComptes: true, identifiantFiscal: true, rccm: true },
    });
  }

  async exercices(dossierId: string): Promise<ExerciceVue[]> {
    const lignes = await this.prisma.db.exercice.findMany({
      where: { dossierId },
      orderBy: { debut: 'asc' },
      select: {
        id: true,
        debut: true,
        fin: true,
        statut: true,
        closLe: true,
        periodes: { orderBy: { mois: 'asc' }, select: { mois: true, statut: true, closeLe: true } },
      },
    });
    return lignes.map((e) => ({
      id: e.id,
      debut: jour(e.debut),
      fin: jour(e.fin),
      statut: e.statut as StatutExercice,
      closLe: horodatage(e.closLe),
      periodes: e.periodes.map((p) => ({ mois: jour(p.mois), statut: p.statut as 'OUVERTE' | 'CLOSE', closeLe: horodatage(p.closeLe) })),
    }));
  }

  async ouvrir(dossierId: string, debut: string, fin: string): Promise<string> {
    try {
      const cree = await this.prisma.db.exercice.create({
        data: { dossierId, debut: new Date(`${debut}T00:00:00Z`), fin: new Date(`${fin}T00:00:00Z`) },
        select: { id: true },
      });
      return cree.id;
    } catch (error) {
      const garde = gardeExercice(error);
      if (garde) throw new DomainError('CONFLICT', garde);
      throw error;
    }
  }
}

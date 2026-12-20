import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../platform/prisma.service';
import type { Portee } from '../../identite';
import type { HabilitationsRepository, HabilitationVue } from '../application/ports';

const CHAMPS = {
  id: true,
  personneId: true,
  portee: true,
  dossierId: true,
  accordeeLe: true,
  accordeePar: true,
  retireeLe: true,
  retireePar: true,
  dossier: { select: { raisonSociale: true } },
} as const;
type Ligne = Prisma.HabilitationGetPayload<{ select: typeof CHAMPS }>;

const vue = (l: Ligne): HabilitationVue => ({
  id: l.id,
  personneId: l.personneId,
  portee: l.portee as Portee,
  dossierId: l.dossierId,
  raisonSociale: l.dossier?.raisonSociale ?? null,
  accordeeLe: l.accordeeLe.toISOString(),
  accordeePar: l.accordeePar,
  retireeLe: l.retireeLe?.toISOString() ?? null,
  retireePar: l.retireePar,
});

/** Écriture des habilitations (D124). Les garanties H1 à H4 sont aussi tenues par la base. */
@Injectable()
export class PrismaHabilitationsRepository implements HabilitationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async lister(): Promise<HabilitationVue[]> {
    const lignes = await this.prisma.db.habilitation.findMany({ select: CHAMPS, orderBy: [{ accordeeLe: 'desc' }, { id: 'desc' }] });
    return lignes.map(vue);
  }

  async lire(id: string): Promise<HabilitationVue | null> {
    const l = await this.prisma.db.habilitation.findUnique({ where: { id }, select: CHAMPS });
    return l ? vue(l) : null;
  }

  async dossierExiste(dossierId: string): Promise<boolean> {
    return (await this.prisma.db.dossier.count({ where: { id: dossierId } })) > 0;
  }

  async accorder(demande: { personneId: string; portee: Portee; dossierId: string | null }, par: string | null): Promise<HabilitationVue | null> {
    // H2 : une habilitation active identique existe déjà. Lu avant l'insertion pour ne pas faire échouer la transaction ; l'index
    // unique de la base tranche les demandes simultanées.
    const existante = await this.prisma.db.habilitation.count({
      where: { personneId: demande.personneId, dossierId: demande.dossierId, retireeLe: null },
    });
    if (existante > 0) return null;
    const l = await this.prisma.db.habilitation.create({ data: { ...demande, accordeePar: par }, select: CHAMPS });
    return vue(l);
  }

  async retirer(id: string, par: string | null): Promise<HabilitationVue> {
    const l = await this.prisma.db.habilitation.update({ where: { id }, data: { retireeLe: new Date(), retireePar: par }, select: CHAMPS });
    return vue(l);
  }
}

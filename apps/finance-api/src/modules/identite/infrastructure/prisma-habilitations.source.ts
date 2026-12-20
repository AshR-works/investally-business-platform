import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { SourceHabilitations } from '../application/ports';
import type { HabilitationActive, Portee } from '../domain/perimetre';

/** Lecture des habilitations actives et des têtes de groupe (D124). L'écriture appartient au module des sociétés. */
@Injectable()
export class PrismaHabilitationsSource implements SourceHabilitations {
  constructor(private readonly prisma: PrismaService) {}

  async actives(personneId: string): Promise<HabilitationActive[]> {
    const lignes = await this.prisma.db.habilitation.findMany({ where: { personneId, retireeLe: null }, select: { portee: true, dossierId: true } });
    return lignes.map((l) => ({ portee: l.portee as Portee, dossierId: l.dossierId }));
  }

  async tetesDeGroupe(): Promise<string[]> {
    return (await this.prisma.db.dossier.findMany({ where: { societeMereId: null }, select: { id: true } })).map((d) => d.id);
  }
}

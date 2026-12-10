import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { EquipeDeLOrganigramme } from '../../identite';

/**
 * Portée « Équipe » dans la RH (LC-3, D88) : les comptes liés aux fiches dont le responsable, dans l'organigramme RH, est
 * la fiche de l'appelant. La hiérarchie des comptes n'intervient plus. Un appelant sans fiche n'a pas d'équipe.
 */
@Injectable()
export class PrismaEquipe implements EquipeDeLOrganigramme {
  constructor(private readonly prisma: PrismaService) {}

  async membresDe(userId: string): Promise<string[]> {
    const moi = await this.prisma.db.employee.findFirst({ where: { userId }, select: { id: true } });
    if (!moi) return [];
    const membres = await this.prisma.db.employee.findMany({ where: { managerEmployeeId: moi.id, userId: { not: null } }, select: { userId: true } });
    return membres.flatMap((m) => (m.userId ? [m.userId] : []));
  }
}

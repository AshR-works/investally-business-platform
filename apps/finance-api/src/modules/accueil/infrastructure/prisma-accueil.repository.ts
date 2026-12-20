import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { CompteursBrouillons, ExerciceOuvert, SocieteLue } from '../domain/accueil';
import type { DepotAccueil } from '../application/ports';

const jour = (d: Date): string => d.toISOString().slice(0, 10);

@Injectable()
export class PrismaAccueil implements DepotAccueil {
  constructor(private readonly prisma: PrismaService) {}

  societes(): Promise<SocieteLue[]> {
    return this.prisma.db.dossier.findMany({ select: { id: true, raisonSociale: true, societeMereId: true }, orderBy: { createdAt: 'asc' } });
  }

  async exercicesOuverts(): Promise<ExerciceOuvert[]> {
    const lignes = await this.prisma.db.exercice.findMany({
      where: { statut: 'OUVERT' },
      select: { id: true, dossierId: true, debut: true, fin: true },
    });
    return lignes.map((e) => ({ id: e.id, dossierId: e.dossierId, debut: jour(e.debut), fin: jour(e.fin) }));
  }

  async compteurs(utilisateur: string): Promise<CompteursBrouillons[]> {
    const lignes = await this.prisma.db.$queryRaw<{ dossierId: string; mes: number; autres: number }[]>`
      SELECT dossier_id AS "dossierId",
             count(*) FILTER (WHERE cree_par = ${utilisateur}::uuid OR ${utilisateur}::uuid = ANY (modifiee_par))::int AS mes,
             count(*) FILTER (WHERE cree_par <> ${utilisateur}::uuid AND NOT (${utilisateur}::uuid = ANY (modifiee_par)))::int AS autres
        FROM comptabilite.piece
       WHERE statut = 'BROUILLON'
       GROUP BY dossier_id`;
    return lignes.map((l) => ({ dossierId: l.dossierId, mesBrouillons: l.mes, brouillonsDesAutres: l.autres }));
  }
}

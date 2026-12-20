import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../platform/prisma.service';
import type { ControlesChaine } from '../application/ports';
import type { EtatDossier } from '../domain/alerte-integrite';
import type { ControleChaine, OrigineControle, ResultatControle } from '../domain/controle-chaine';

interface Ligne {
  id: string;
  dossierId: string;
  lanceLe: Date;
  origine: string;
  lancePar: string | null;
  resultat: string;
  piecesControlees: bigint;
  pieceEnDefaut: string | null;
  rangEnDefaut: bigint | null;
  anomalie: string | null;
}

const versDomaine = (l: Ligne): ControleChaine => ({
  id: l.id,
  dossierId: l.dossierId,
  lanceLe: l.lanceLe,
  origine: l.origine as OrigineControle,
  lancePar: l.lancePar,
  resultat: l.resultat as ResultatControle,
  piecesControlees: Number(l.piecesControlees),
  pieceEnDefaut: l.pieceEnDefaut,
  rangEnDefaut: l.rangEnDefaut === null ? null : Number(l.rangEnDefaut),
  anomalie: l.anomalie,
});

/**
 * Trace des contrôles dans `comptabilite.controle_chaine`. L'insertion ne fournit que le dossier, l'origine et l'auteur : le
 * déclencheur `controle_chaine_calcul` remplit le résultat, relu par `RETURNING`.
 */
@Injectable()
export class PrismaControlesChaine implements ControlesChaine {
  constructor(private readonly prisma: PrismaService) {}

  async lancer(dossierId: string, origine: OrigineControle, lancePar: string | null): Promise<ControleChaine> {
    const [ligne] = await this.prisma.db.$queryRaw<Ligne[]>`
      INSERT INTO comptabilite.controle_chaine (dossier_id, origine, lance_par, resultat, pieces_controlees)
      VALUES (${dossierId}::uuid, ${origine}, ${lancePar}::uuid, 'DEFAUT', 0)
      RETURNING id, dossier_id AS "dossierId", lance_le AS "lanceLe", origine, lance_par AS "lancePar", resultat,
                pieces_controlees AS "piecesControlees", piece_en_defaut AS "pieceEnDefaut", rang_en_defaut AS "rangEnDefaut", anomalie`;
    return versDomaine(ligne);
  }

  async lister(filtre: { dossierId?: string; dossierIds?: readonly string[]; limite: number }): Promise<ControleChaine[]> {
    const lignes = await this.prisma.db.controleChaine.findMany({
      where: {
        ...(filtre.dossierId ? { dossierId: filtre.dossierId } : {}),
        ...(filtre.dossierIds ? { AND: [{ dossierId: { in: [...filtre.dossierIds] } }] } : {}),
      },
      orderBy: [{ lanceLe: 'desc' }, { id: 'desc' }],
      take: filtre.limite,
    });
    return lignes.map(versDomaine);
  }

  async dossierExiste(dossierId: string): Promise<boolean> {
    return (await this.prisma.db.dossier.count({ where: { id: dossierId } })) > 0;
  }

  async etatsDesDossiers(): Promise<EtatDossier[]> {
    const dossiers = await this.prisma.db.dossier.findMany({ select: { id: true, raisonSociale: true, createdAt: true }, orderBy: { createdAt: 'asc' } });
    // Dernier contrôle de chaque dossier (index `controle_chaine_dossier_date`).
    const derniers = await this.prisma.db.$queryRaw<Ligne[]>`
      SELECT DISTINCT ON (dossier_id) id, dossier_id AS "dossierId", lance_le AS "lanceLe", origine, lance_par AS "lancePar", resultat,
             pieces_controlees AS "piecesControlees", piece_en_defaut AS "pieceEnDefaut", rang_en_defaut AS "rangEnDefaut", anomalie
        FROM comptabilite.controle_chaine
       ORDER BY dossier_id, lance_le DESC, id DESC`;
    const parDossier = new Map(derniers.map((l) => [l.dossierId, versDomaine(l)]));
    return dossiers.map((d) => ({ dossierId: d.id, raisonSociale: d.raisonSociale, creeLe: d.createdAt, dernier: parDossier.get(d.id) ?? null }));
  }

  async dossiers(): Promise<string[]> {
    return (await this.prisma.db.dossier.findMany({ select: { id: true }, orderBy: { createdAt: 'asc' } })).map((d) => d.id);
  }
}

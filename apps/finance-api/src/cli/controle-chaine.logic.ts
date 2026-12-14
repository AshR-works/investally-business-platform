import type { ControleChaine } from '../modules/integrite';

/** Code de sortie de la tâche de nuit : 0 tout est conforme ; 2 au moins un défaut ; 3 un dossier n'a pas pu être contrôlé. */
export function codeDeSortie(bilan: { controles: ControleChaine[]; echecs: string[] }): number {
  if (bilan.echecs.length > 0) return 3;
  return bilan.controles.some((c) => c.resultat === 'DEFAUT') ? 2 : 0;
}

/**
 * Lignes du journal de la tâche (sortie standard, lue par l'exploitation) : identifiants et résultats seulement, aucune donnée
 * comptable (ni libellé, ni montant).
 */
export function lignesDuBilan(bilan: { controles: ControleChaine[]; echecs: string[] }): string[] {
  const lignes = bilan.controles.map((c) =>
    c.resultat === 'CONFORME'
      ? `CONFORME dossier=${c.dossierId} pieces=${c.piecesControlees} controle=${c.id}`
      : `DEFAUT dossier=${c.dossierId} pieces=${c.piecesControlees} controle=${c.id} rang=${c.rangEnDefaut ?? '-'} anomalie="${c.anomalie}"`,
  );
  for (const dossier of bilan.echecs) lignes.push(`ECHEC dossier=${dossier} (contrôle impossible, voir les journaux de la base)`);
  lignes.push(
    `bilan : ${bilan.controles.length} contrôle(s), ${bilan.controles.filter((c) => c.resultat === 'DEFAUT').length} défaut(s), ${bilan.echecs.length} échec(s)`,
  );
  return lignes;
}

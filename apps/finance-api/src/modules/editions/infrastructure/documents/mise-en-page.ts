import type { LigneTableau, Tableau } from '../../application/ports';

/** Une page du PDF : report des pages précédentes en tête, lignes, montant à reporter en pied (colonnes cumulées seulement). */
export interface PageEdition {
  /** Cumul des pages précédentes, par colonne (null hors colonnes cumulées) ; absent sur la première page. */
  report: (number | null)[] | null;
  lignes: LigneTableau[];
  /** Cumul depuis la première page, à reporter sur la suivante ; absent sur la dernière page. */
  aReporter: (number | null)[] | null;
}

/**
 * Découpe un tableau en pages (format D111, comme Sage) : quand la ligne suivante ne tient plus, la page se ferme sur « À reporter »
 * (cumul des lignes `cumulee` depuis le début) et la suivante s'ouvre sur « Report » du même montant. Sans colonne cumulée, pas de report.
 * Les totaux qui ferment le tableau restent avec la dernière ligne de détail : jamais une page qui ne porte que le report et le total.
 * Pure : les hauteurs viennent du moteur PDF, ce qui permet de tester la découpe sans lui.
 */
export function mettreEnPages(tableau: Tableau, hauteur: (ligne: LigneTableau) => number, hauteurUtile: number, hauteurReport: number): PageEdition[] {
  const cumulees = tableau.colonnes.map((c, i) => (c.cumul ? i : -1)).filter((i) => i >= 0);
  const avecReport = cumulees.length > 0;
  const cumul = tableau.colonnes.map(() => 0);
  const instantane = (): (number | null)[] => tableau.colonnes.map((c, i) => (c.cumul ? cumul[i] : null));
  const pages: PageEdition[] = [];
  let page: PageEdition = { report: null, lignes: [], aReporter: null };
  // Place réservée en pied pour « À reporter » : une ligne de report doit toujours pouvoir fermer la page.
  const reserve = avecReport ? hauteurReport : 0;
  let reste = hauteurUtile - reserve;
  // Début du bloc de totaux final : la ligne qui le précède doit avoir la place de l'emmener avec elle.
  let finale = tableau.lignes.length;
  while (finale > 0 && tableau.lignes[finale - 1].genre === 'total') finale--;
  const hauteurFinale = tableau.lignes.slice(finale).reduce((n, l) => n + hauteur(l), 0);
  tableau.lignes.forEach((ligne, rang) => {
    const h = hauteur(ligne);
    const besoin = h + (rang === finale - 1 ? hauteurFinale : 0);
    if (besoin > reste && page.lignes.length > 0 && rang < finale) {
      if (avecReport) page.aReporter = instantane();
      pages.push(page);
      page = { report: avecReport ? instantane() : null, lignes: [], aReporter: null };
      reste = hauteurUtile - reserve - (avecReport ? hauteurReport : 0);
    }
    page.lignes.push(ligne);
    reste -= h;
    if (ligne.cumulee) for (const i of cumulees) cumul[i] += typeof ligne.cellules[i] === 'number' ? ligne.cellules[i] : 0;
  });
  pages.push(page);
  return pages;
}

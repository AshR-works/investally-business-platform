/**
 * Commun au CRM (exports d'administration) et à la Finance (éditions, R1d).
 * CSV pour tableur français (Excel, LibreOffice) : séparateur « ; », guillemets si nécessaire, fin de ligne CRLF, UTF-8 **avec marque d'ordre des octets (BOM)**
 * pour que les accents soient lus correctement.
 *
 * **Injection de formule** : une cellule de texte qui commence par `=`, `+`, `-`, `@` (ou une tabulation / un retour chariot) serait interprétée comme une formule
 * par le tableur, ce qui permet d'exécuter une commande ou de siphonner des données depuis un fichier d'audit ouvert par un administrateur. Elle est neutralisée
 * par une apostrophe en tête (la valeur s'affiche telle quelle, sans être évaluée). Les nombres et les booléens ne sont jamais du texte libre.
 */
export type CsvCell = string | number | boolean | null | undefined;

const BOM = '\uFEFF';
const SEPARATOR = ';';
const FORMULA_START = /^[=+\-@\t\r]/;

/** Neutralise une cellule de texte qui serait lue comme une formule. */
export function neutralizeCell(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

/** Une cellule prête à être écrite : `oui` / `non` pour un booléen, vide pour l'absence, texte neutralisé et guillemeté si besoin. */
export function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'oui' : 'non';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  const text = neutralizeCell(value);
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Le fichier complet : marque d'ordre des octets, en-tête, lignes ; les lignes dont la longueur n'est pas celle de l'en-tête sont refusées (une colonne décalée fausse un audit). */
export function toCsv(header: readonly string[], rows: readonly (readonly CsvCell[])[]): string {
  for (const row of rows) {
    if (row.length !== header.length) throw new Error(`Ligne de ${row.length} colonnes pour un en-tête de ${header.length}`);
  }
  return `${BOM}${[header, ...rows].map((line) => line.map(csvCell).join(SEPARATOR)).join('\r\n')}\r\n`;
}

/**
 * Lecture (Finance : imports du plan de comptes et des codes de taxe). Découpe un texte CSV en lignes de cellules (guillemets doubles,
 * guillemets doublés, retours à la ligne dans une cellule).
 */
export function decouperCsv(texte: string, separateur: string): string[][] {
  const lignes: string[][] = [];
  let cellule = '';
  let ligne: string[] = [];
  let entreGuillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (entreGuillemets) {
      if (c === '"' && texte[i + 1] === '"') {
        cellule += '"';
        i++;
      } else if (c === '"') entreGuillemets = false;
      else cellule += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === separateur) {
      ligne.push(cellule);
      cellule = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i++;
      ligne.push(cellule);
      lignes.push(ligne);
      ligne = [];
      cellule = '';
    } else cellule += c;
  }
  if (cellule !== '' || ligne.length > 0) {
    ligne.push(cellule);
    lignes.push(ligne);
  }
  return lignes;
}

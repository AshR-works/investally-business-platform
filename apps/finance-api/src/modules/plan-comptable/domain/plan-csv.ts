/**
 * Lecture d'un plan de comptes au format CSV (R1b-1, D109), avant tout accès à la base. Fonctions pures : le fichier est lu en entier,
 * et la moindre erreur refuse tout l'import (pas d'import partiel d'un plan de comptes).
 *
 * Colonnes reconnues par leur titre, quelle que soit leur place (accents et majuscules ignorés) : « Numéro » et « Libellé »
 * obligatoires ; « Collectif », « Lettrable » et « Actif » facultatives (Oui ou Non). Les autres colonnes (classe, rubrique,
 * commentaires du plan rapproché…) sont ignorées. Séparateur « ; » (Excel en français) ou « , », détecté sur la ligne de titres.
 */

/** Un compte tel que lu dans le fichier. */
export interface LignePlan {
  /** Rang de la ligne dans le fichier (titres = ligne 1), pour les messages d'erreur. */
  ligne: number;
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
  actif: boolean;
}

export interface LecturePlan {
  comptes: LignePlan[];
  erreurs: string[];
}

export const LIBELLE_MAX = 200;
export const COMPTES_MAX = 20_000;

const sansAccent = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

const COLONNES: Record<string, keyof Omit<LignePlan, 'ligne'>> = {
  numero: 'numero',
  'n° compte': 'numero',
  'numero de compte': 'numero',
  libelle: 'libelle',
  designation: 'libelle',
  collectif: 'collectif',
  lettrable: 'lettrable',
  actif: 'actif',
};

/** Découpe un texte CSV en lignes de cellules (guillemets doubles, guillemets doublés, retours à la ligne dans une cellule). */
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

function oui(valeur: string | undefined, parDefaut: boolean): boolean | null {
  const v = sansAccent(valeur ?? '');
  if (v === '') return parDefaut;
  if (v === 'oui' || v === 'o') return true;
  if (v === 'non' || v === 'n') return false;
  return null;
}

/** Lit le fichier et contrôle chaque compte contre la longueur des numéros du dossier (RG-PC). */
export function lirePlanCsv(texte: string, longueurComptes: number): LecturePlan {
  const propre = texte.replace(/^\uFEFF/, '');
  const premiere = propre.split(/\r?\n/, 1)[0] ?? '';
  const separateur = premiere.split(';').length >= premiere.split(',').length ? ';' : ',';
  const [titres = [], ...corps] = decouperCsv(propre, separateur);
  const index = new Map<keyof Omit<LignePlan, 'ligne'>, number>();
  titres.forEach((titre, i) => {
    const champ = COLONNES[sansAccent(titre)];
    if (champ && !index.has(champ)) index.set(champ, i);
  });
  const erreurs: string[] = [];
  if (!index.has('numero') || !index.has('libelle')) {
    return { comptes: [], erreurs: ['Colonnes « Numéro » et « Libellé » introuvables sur la première ligne'] };
  }
  const comptes: LignePlan[] = [];
  const vus = new Map<string, number>();
  corps.forEach((cellules, i) => {
    const rang = i + 2;
    if (cellules.every((c) => c.trim() === '')) return;
    const cell = (champ: keyof Omit<LignePlan, 'ligne'>) => (index.has(champ) ? cellules[index.get(champ)!]?.trim() : undefined);
    const numero = cell('numero') ?? '';
    const libelle = cell('libelle') ?? '';
    if (!/^[1-9][0-9]*$/.test(numero)) erreurs.push(`Ligne ${rang} : numéro « ${numero} » invalide (chiffres seulement, sans 0 en tête)`);
    else if (numero.length !== longueurComptes) erreurs.push(`Ligne ${rang} : le compte ${numero} doit compter ${longueurComptes} chiffres`);
    if (libelle === '') erreurs.push(`Ligne ${rang} : libellé vide`);
    else if (libelle.length > LIBELLE_MAX) erreurs.push(`Ligne ${rang} : libellé de plus de ${LIBELLE_MAX} caractères`);
    const collectif = oui(cell('collectif'), false);
    const lettrable = oui(cell('lettrable'), false);
    const actif = oui(cell('actif'), true);
    for (const [nom, valeur] of [
      ['Collectif', collectif],
      ['Lettrable', lettrable],
      ['Actif', actif],
    ] as const) {
      if (valeur === null) erreurs.push(`Ligne ${rang} : « ${nom} » doit valoir Oui ou Non`);
    }
    const deja = vus.get(numero);
    if (deja !== undefined) erreurs.push(`Ligne ${rang} : le compte ${numero} figure déjà ligne ${deja}`);
    else vus.set(numero, rang);
    comptes.push({ ligne: rang, numero, libelle, collectif: collectif ?? false, lettrable: lettrable ?? false, actif: actif ?? true });
  });
  if (comptes.length === 0 && erreurs.length === 0) erreurs.push('Aucun compte dans le fichier');
  if (comptes.length > COMPTES_MAX) erreurs.push(`Plus de ${COMPTES_MAX} comptes : fichier refusé`);
  return { comptes: erreurs.length ? [] : comptes, erreurs };
}

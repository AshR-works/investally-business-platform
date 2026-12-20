/**
 * Société du groupe Investally (D124, ADR-0025) : fiche d'identité et création d'une société rattachée (G-b, défauts D127).
 * Règles pures, sans base ni framework.
 */

/** Fiche d'identité. Seule la raison sociale est obligatoire ; un champ vide vaut « non renseigné ». */
export interface IdentiteSociete {
  raisonSociale: string;
  sigle: string | null;
  formeJuridique: string | null;
  /** NIU, numéro d'identifiant unique de l'administration fiscale. */
  identifiantFiscal: string | null;
  rccm: string | null;
  activite: string | null;
  regimeFiscal: string | null;
}

export type ChampIdentite = keyof IdentiteSociete;

/** Longueur maximale de chaque champ, celle de la base. */
export const LONGUEURS: Readonly<Record<ChampIdentite, number>> = {
  raisonSociale: 200,
  sigle: 20,
  formeJuridique: 60,
  identifiantFiscal: 40,
  rccm: 60,
  activite: 200,
  regimeFiscal: 60,
};

const LIBELLES: Readonly<Record<ChampIdentite, string>> = {
  raisonSociale: 'La raison sociale',
  sigle: 'Le sigle',
  formeJuridique: 'La forme juridique',
  identifiantFiscal: 'Le NIU',
  rccm: 'Le RCCM',
  activite: "L'activité",
  regimeFiscal: 'Le régime fiscal',
};

const CHAMPS = Object.keys(LONGUEURS) as ChampIdentite[];

/** Espaces de tête et de fin retirés, espaces multiples réduits ; un texte vide devient `null`. */
const nettoyer = (texte: string | null | undefined): string | null => {
  const t = (texte ?? '').replace(/\s+/g, ' ').trim();
  return t === '' ? null : t;
};

/** Fiche nettoyée (la raison sociale vide reste une chaîne vide, refusée par `erreursIdentite`). */
export function normaliserIdentite(saisie: Partial<Record<ChampIdentite, string | null>>): IdentiteSociete {
  const fiche = Object.fromEntries(CHAMPS.map((c) => [c, nettoyer(saisie[c])])) as Record<ChampIdentite, string | null>;
  return { ...fiche, raisonSociale: fiche.raisonSociale ?? '' } as IdentiteSociete;
}

/** Erreurs d'une fiche nettoyée, dans l'ordre des champs. */
export function erreursIdentite(fiche: IdentiteSociete): string[] {
  const erreurs: string[] = [];
  if (fiche.raisonSociale.length < 2) erreurs.push('La raison sociale est obligatoire (2 caractères au moins).');
  for (const c of CHAMPS) {
    const v = fiche[c];
    if (v !== null && v.length > LONGUEURS[c]) erreurs.push(`${LIBELLES[c]} dépasse ${LONGUEURS[c]} caractères.`);
  }
  return erreurs;
}

/** Champs qui changent entre deux fiches, avec leur ancienne et leur nouvelle valeur (pour l'audit). */
export function differences(avant: IdentiteSociete, apres: IdentiteSociete): { avant: Partial<IdentiteSociete>; apres: Partial<IdentiteSociete> } {
  const a: Record<string, string | null> = {};
  const b: Record<string, string | null> = {};
  for (const c of CHAMPS) {
    if (avant[c] !== apres[c]) {
      a[c] = avant[c];
      b[c] = apres[c];
    }
  }
  return { avant: a as Partial<IdentiteSociete>, apres: b as Partial<IdentiteSociete> };
}

/** Deux raisons sociales désignent la même société : sans casse ni accents, espaces réduits. */
export const memeNom = (a: string, b: string): boolean => cle(a) === cle(b);
const cle = (nom: string) =>
  nom
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fr');

/** Exercice d'une société, dates `AAAA-MM-JJ`. */
export interface PeriodeExercice {
  debut: string;
  fin: string;
}

/**
 * Premier exercice de la société créée (G-5) : par défaut, les dates de l'exercice de la société copiée qui contient la date du
 * jour, sinon son exercice ouvert le plus récent, sinon son exercice le plus récent ; à défaut, l'année civile en cours.
 */
export function premierExercice(exercicesSource: readonly (PeriodeExercice & { statut: string })[], aujourdhui: string): PeriodeExercice {
  const recents = [...exercicesSource].sort((x, y) => y.debut.localeCompare(x.debut));
  const choisi = recents.find((e) => e.debut <= aujourdhui && aujourdhui <= e.fin) ?? recents.find((e) => e.statut === 'OUVERT') ?? recents[0];
  if (choisi) return { debut: choisi.debut, fin: choisi.fin };
  const annee = aujourdhui.slice(0, 4);
  return { debut: `${annee}-01-01`, fin: `${annee}-12-31` };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const estDate = (t: string) => DATE.test(t) && new Date(`${t}T00:00:00Z`).toISOString().slice(0, 10) === t;

/** Erreur d'un exercice demandé à la création (les deux dates ou aucune), ou `null`. La base tient les autres règles (D101). */
export function erreurExercice(debut: string | undefined, fin: string | undefined): string | null {
  if (debut === undefined && fin === undefined) return null;
  if (debut === undefined || fin === undefined) return "Donnez les deux dates de l'exercice, ou aucune.";
  if (!estDate(debut) || !estDate(fin)) return 'Date invalide (AAAA-MM-JJ, jour du calendrier).';
  if (fin <= debut) return "La fin de l'exercice doit suivre son début.";
  return null;
}

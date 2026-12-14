/**
 * Ouverture d'un exercice (R1b-2), avant tout accès à la base. Dates au format `AAAA-MM-JJ`, sans heure ni fuseau.
 * Règles de D101, déjà tenues par la base (garde `exercice_garde`) et vérifiées ici pour un message clair :
 * exercices contigus (le suivant commence le lendemain du précédent), fin après le début, deux exercices ouverts au plus.
 * La durée est libre (premier exercice court ou long, D101).
 */

export type StatutExercice = 'OUVERT' | 'CLOS';

export interface ExerciceExistant {
  debut: string;
  fin: string;
  statut: StatutExercice;
}

export interface DemandeOuverture {
  /** Obligatoire pour le premier exercice du dossier ; sinon déduit du précédent et, s'il est donné, doit lui correspondre. */
  debut?: string;
  fin: string;
}

export type ResultatOuverture = { ok: true; debut: string; fin: string } | { ok: false; erreur: string };

export const OUVERTS_MAX = 2;
const FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/** Vrai si la chaîne est une date du calendrier (2026-02-30 est refusée). */
export function estDate(texte: string): boolean {
  if (!FORMAT.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

/** Date + `jours` jours, au format `AAAA-MM-JJ`. */
export function ajouterJours(date: string, jours: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

/** Fin proposée par défaut : un an moins un jour après le début (exercice de douze mois). */
export function finParDefaut(debut: string): string {
  const d = new Date(`${debut}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Début imposé de l'exercice suivant : le lendemain de la dernière fin, ou `null` pour le premier exercice. */
export function debutSuivant(exercices: readonly ExerciceExistant[]): string | null {
  if (exercices.length === 0) return null;
  const derniereFin = exercices.map((e) => e.fin).reduce((a, b) => (a > b ? a : b));
  return ajouterJours(derniereFin, 1);
}

/** Décide si l'exercice demandé peut s'ouvrir, et avec quelles dates. */
export function preparerOuverture(exercices: readonly ExerciceExistant[], demande: DemandeOuverture): ResultatOuverture {
  if (exercices.filter((e) => e.statut === 'OUVERT').length >= OUVERTS_MAX) {
    return { ok: false, erreur: `Deux exercices sont déjà ouverts : clôturez le plus ancien avant d’en ouvrir un autre.` };
  }
  if (!estDate(demande.fin)) return { ok: false, erreur: 'Date de fin invalide (AAAA-MM-JJ).' };
  if (demande.debut !== undefined && !estDate(demande.debut)) return { ok: false, erreur: 'Date de début invalide (AAAA-MM-JJ).' };
  const impose = debutSuivant(exercices);
  if (impose === null && demande.debut === undefined) return { ok: false, erreur: 'Premier exercice du dossier : la date de début est obligatoire.' };
  if (impose !== null && demande.debut !== undefined && demande.debut !== impose) {
    return { ok: false, erreur: `L’exercice suivant commence obligatoirement le ${impose}, lendemain du précédent.` };
  }
  const debut = impose ?? demande.debut!;
  if (demande.fin <= debut) return { ok: false, erreur: 'La date de fin doit suivre la date de début.' };
  return { ok: true, debut, fin: demande.fin };
}

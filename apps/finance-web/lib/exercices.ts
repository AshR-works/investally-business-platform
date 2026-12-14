import { api } from '@investally/ui/lib/api';

/** Droits du dossier et de ses exercices (R1b-2, valeurs par défaut à confirmer). */
export const DROIT_EXERCICES = 'finance.fiscalyear.read';
export const DROIT_OUVRIR = 'finance.fiscalyear.open';

export interface DossierDetail {
  id: string;
  raisonSociale: string;
  pays: string;
  zone: string;
  devise: string;
  longueurComptes: number;
  identifiantFiscal: string | null;
  rccm: string | null;
}

export interface Periode {
  mois: string;
  statut: 'OUVERTE' | 'CLOSE';
  closeLe: string | null;
}

export interface Exercice {
  id: string;
  debut: string;
  fin: string;
  statut: 'OUVERT' | 'CLOS';
  closLe: string | null;
  periodes: Periode[];
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** `2026-03-01` → « mars 2026 » (abrégé) ; aucune conversion de fuseau : la date est lue telle quelle. */
export function libelleMois(mois: string, long = false): string {
  const [annee, m] = mois.split('-');
  return `${(long ? MOIS_LONGS : MOIS)[Number(m) - 1]} ${annee}`;
}

/** `2026-12-31` → « 31/12/2026 ». */
export const dateCourte = (date: string): string => date.split('-').reverse().join('/');

/** Fin proposée : un an moins un jour après le début (même règle que l'API). */
export function finParDefaut(debut: string): string {
  const d = new Date(`${debut}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Début imposé de l'exercice suivant (lendemain de la dernière fin), ou `null` pour le premier. */
export function debutSuivant(exercices: readonly Exercice[]): string | null {
  if (exercices.length === 0) return null;
  const fin = exercices.map((e) => e.fin).reduce((a, b) => (a > b ? a : b));
  const d = new Date(`${fin}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Deux exercices ouverts au plus (D101) : au-delà, le bouton d'ouverture est remplacé par une explication. */
export const peutOuvrirEncore = (exercices: readonly Exercice[]): boolean => exercices.filter((e) => e.statut === 'OUVERT').length < 2;

export const lireDossier = (id: string): Promise<DossierDetail> => api<DossierDetail>(`/dossiers/${encodeURIComponent(id)}`);
export const lireExercices = (id: string): Promise<Exercice[]> => api<Exercice[]>(`/dossiers/${encodeURIComponent(id)}/exercices`);
export const ouvrirExercice = (id: string, corps: { debut?: string; fin: string }): Promise<Exercice> =>
  api<Exercice>(`/dossiers/${encodeURIComponent(id)}/exercices`, { method: 'POST', body: corps });

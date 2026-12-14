import type { StatutExercice } from '../domain/exercice';

export const EXERCICES = Symbol('EXERCICES');

/** Identité du dossier, telle qu'affichée (aucune donnée comptable). */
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

export interface PeriodeVue {
  /** Premier jour du mois, `AAAA-MM-JJ`. */
  mois: string;
  statut: 'OUVERTE' | 'CLOSE';
  closeLe: string | null;
}

export interface ExerciceVue {
  id: string;
  debut: string;
  fin: string;
  statut: StatutExercice;
  closLe: string | null;
  periodes: PeriodeVue[];
}

/** Dossiers, exercices et périodes (`comptabilite.dossier`, `.exercice`, `.periode`). */
export interface ExercicesRepository {
  dossier(id: string): Promise<DossierDetail | null>;
  /** Exercices du dossier, du plus ancien au plus récent, avec leurs périodes. */
  exercices(dossierId: string): Promise<ExerciceVue[]>;
  /** Crée l'exercice ; la base crée ses périodes et refuse ce que D101 interdit (`CONFLICT`). */
  ouvrir(dossierId: string, debut: string, fin: string): Promise<string>;
}

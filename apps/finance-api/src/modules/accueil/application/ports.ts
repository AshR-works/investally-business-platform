import type { CompteursBrouillons, ExerciceOuvert, SocieteLue } from '../domain/accueil';

export const DEPOT_ACCUEIL = Symbol('DEPOT_ACCUEIL');

/** Lectures de l'accueil (G-c) : trois requêtes pour toutes les sociétés, quel que soit leur nombre. */
export interface DepotAccueil {
  societes(): Promise<SocieteLue[]>;
  exercicesOuverts(): Promise<ExerciceOuvert[]>;
  /** Brouillons par société : créés ou modifiés par `utilisateur`, et les autres. */
  compteurs(utilisateur: string): Promise<CompteursBrouillons[]>;
}

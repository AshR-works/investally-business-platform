import type { ControleChaine, OrigineControle } from '../domain/controle-chaine';

export const CONTROLES_CHAINE = Symbol('CONTROLES_CHAINE');

/** Trace des contrôles d'intégrité (table `comptabilite.controle_chaine`, en ajout seul). */
export interface ControlesChaine {
  /** Lance un contrôle : la base rejoue la chaîne et écrit elle-même le résultat. */
  lancer(dossierId: string, origine: OrigineControle, lancePar: string | null): Promise<ControleChaine>;
  /** Contrôles les plus récents d'abord, d'un dossier ou de tous. */
  lister(filtre: { dossierId?: string; limite: number }): Promise<ControleChaine[]>;
  dossierExiste(dossierId: string): Promise<boolean>;
  /** Tous les dossiers, pour la tâche planifiée. */
  dossiers(): Promise<string[]>;
}
export type { ControleChaine, OrigineControle, ResultatControle } from '../domain/controle-chaine';

import type { CompteMouvemente, ExerciceBornes, Mouvement, PieceJournal } from '../domain/editions';

export type { Balance, CompteGrandLivre, Journal, Montants } from '../domain/editions';

export const EDITIONS = Symbol('EDITIONS');

export interface PeriodeEdition {
  exerciceId: string;
  du: string;
  au: string;
}

/** Pièces validées du dossier (`comptabilite.piece`, `.ligne`, `.compte`), lues pour les éditions. */
export interface EditionsRepository {
  dossierExiste(dossierId: string): Promise<boolean>;
  /** L'exercice, s'il appartient au dossier (sinon « introuvable »). */
  exercice(dossierId: string, exerciceId: string): Promise<ExerciceBornes | null>;
  /** Par compte : mouvements de l'exercice avant `du`, puis de `du` à `au` ; `classe` : premier chiffre du numéro. */
  soldesParCompte(dossierId: string, periode: PeriodeEdition, classe?: string): Promise<CompteMouvemente[]>;
  /** Lignes validées de l'exercice jusqu'à `au`, des comptes compris entre `compteDe` et `compteA` (préfixes) ; au plus `limite` + 1. */
  mouvements(dossierId: string, periode: PeriodeEdition, comptes: { de?: string; a?: string }, limite: number): Promise<Mouvement[]>;
  /** Pièces validées de la période, avec leurs lignes ; au plus `limite` + 1 lignes au total. */
  pieces(dossierId: string, periode: PeriodeEdition, journalId: string | undefined, limite: number): Promise<PieceJournal[]>;
}

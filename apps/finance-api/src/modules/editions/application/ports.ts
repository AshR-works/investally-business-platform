import type { CompteMouvemente, ExerciceBornes, Mouvement, PieceJournal } from '../domain/editions';

export type { Balance, CompteGrandLivre, Journal, Montants } from '../domain/editions';

import type { Tableau } from './tableaux';

export type { Cellule, Colonne, LigneTableau, Tableau } from './tableaux';

export const EDITIONS = Symbol('EDITIONS');
export const GENERATEUR_DOCUMENT = Symbol('GENERATEUR_DOCUMENT');
/** Heure de l'édition imprimée dans l'en-tête (remplaçable dans les tests). */
export const HORLOGE_EDITIONS = Symbol('HORLOGE_EDITIONS');

export interface DossierEdition {
  raisonSociale: string;
  devise: string;
}

/** En-tête d'un document d'édition : ce qui identifie la page imprimée ou le classeur. */
export interface EnTeteEdition {
  titre: string;
  dossier: string;
  devise: string;
  du: string;
  au: string;
  /** Filtres appliqués, en clair (« Classe 6 »). */
  precisions: string[];
  editeLe: Date;
}

export interface DocumentEdition {
  entete: EnTeteEdition;
  tableau: Tableau;
}

/** Générateur des documents bureautiques (D112) : derrière ce port, les bibliothèques se remplacent sans toucher aux éditions. */
export interface GenerateurDocument {
  /** PDF A4 paysage : en-tête et titres de colonnes sur chaque page, numéros de page, report de page des colonnes cumulées. */
  pdf(document: DocumentEdition): Promise<Buffer>;
  /** Classeur Excel : nombres typés, colonnes dimensionnées, totaux en gras, titres de colonnes figés et répétés à l'impression. */
  excel(document: DocumentEdition): Promise<Buffer>;
}

export interface PeriodeEdition {
  exerciceId: string;
  du: string;
  au: string;
}

/** Pièces validées du dossier (`comptabilite.piece`, `.ligne`, `.compte`), lues pour les éditions. */
export interface EditionsRepository {
  /** Le dossier, ou null s'il n'existe pas. */
  dossier(dossierId: string): Promise<DossierEdition | null>;
  /** L'exercice, s'il appartient au dossier (sinon « introuvable »). */
  exercice(dossierId: string, exerciceId: string): Promise<ExerciceBornes | null>;
  /** Par compte : mouvements de l'exercice avant `du`, puis de `du` à `au` ; `classe` : premier chiffre du numéro. */
  soldesParCompte(dossierId: string, periode: PeriodeEdition, classe?: string): Promise<CompteMouvemente[]>;
  /** Lignes validées de l'exercice jusqu'à `au`, des comptes compris entre `compteDe` et `compteA` (préfixes) ; au plus `limite` + 1. */
  mouvements(dossierId: string, periode: PeriodeEdition, comptes: { de?: string; a?: string }, limite: number): Promise<Mouvement[]>;
  /** Pièces validées de la période, avec leurs lignes ; au plus `limite` + 1 lignes au total. */
  pieces(dossierId: string, periode: PeriodeEdition, journalId: string | undefined, limite: number): Promise<PieceJournal[]>;
}

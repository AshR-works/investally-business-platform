import type { CompteMouvemente, ExerciceBornes, Mouvement, PieceJournal } from '../domain/editions';

export type { Balance, CompteGrandLivre, Journal, Montants, NiveauBalance } from '../domain/editions';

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
  /** Édition provisoire (D128) : nombre de brouillons compris ; absent pour une édition sur les seules pièces validées. */
  provisoire?: { brouillons: number };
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
  /** Édition provisoire (RAF-2, D128) : les brouillons du dossier s'ajoutent aux pièces validées. */
  provisoire?: boolean;
}

/** Pièces validées du dossier (`comptabilite.piece`, `.ligne`, `.compte`), lues pour les éditions. */
export interface EditionsRepository {
  /** Le dossier, ou null s'il n'existe pas. */
  dossier(dossierId: string): Promise<DossierEdition | null>;
  /** L'exercice, s'il appartient au dossier (sinon « introuvable »). */
  exercice(dossierId: string, exerciceId: string): Promise<ExerciceBornes | null>;
  /**
   * Par compte : mouvements de l'exercice avant `du`, puis de `du` à `au` ; `classe` : premier chiffre du numéro. Avec
   * `sansMouvement` (R1g, D133), les comptes actifs du plan qui n'ont aucun mouvement s'ajoutent, à zéro.
   */
  soldesParCompte(dossierId: string, periode: PeriodeEdition, classe?: string, sansMouvement?: boolean): Promise<CompteMouvemente[]>;
  /** Intitulé de chaque racine : celui du compte du plan de ce numéro, ou complété de zéros (« 40 » → « 400000 ») ; absent sinon. */
  intitulesRacines(dossierId: string, racines: readonly string[]): Promise<Record<string, string>>;
  /** Lignes validées de l'exercice jusqu'à `au`, des comptes compris entre `compteDe` et `compteA` (préfixes) ; au plus `limite` + 1. */
  mouvements(dossierId: string, periode: PeriodeEdition, comptes: { de?: string; a?: string }, limite: number): Promise<Mouvement[]>;
  /** Pièces validées de la période, avec leurs lignes ; au plus `limite` + 1 lignes au total. */
  pieces(dossierId: string, periode: PeriodeEdition, journalId: string | undefined, limite: number): Promise<PieceJournal[]>;
  /** Brouillons de l'exercice datés de `depuis` à `au` (du journal, s'il est donné), qu'ils soient compris dans l'édition ou non. */
  brouillons(dossierId: string, exerciceId: string, depuis: string | null, au: string, journalId?: string): Promise<number>;
}

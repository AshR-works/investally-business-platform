import type { ContexteSaisie, StatutPiece, TypeJournal } from '../domain/piece';

// Bornes de la saisie, reprises par la présentation (qui n'importe pas le domaine directement).
export { LIBELLE_MAX, LIGNES_MAX, REFERENCE_MAX } from '../domain/piece';
export type { SaisiePiece } from '../domain/piece';

export const ECRITURES = Symbol('ECRITURES');

export interface JournalVue {
  id: string;
  code: string;
  libelle: string;
  type: TypeJournal;
  actif: boolean;
  contrepartie: { id: string; numero: string; libelle: string } | null;
}

export interface FiltrePieces {
  journalId?: string;
  /** `AAAA-MM`. */
  mois?: string;
  statut?: StatutPiece;
}

export interface PieceResume {
  id: string;
  journal: string;
  datePiece: string;
  libelle: string;
  statut: StatutPiece;
  /** Numéro affiché (`AC-2026-000001`), `null` pour un brouillon. */
  numero: string | null;
  totalDebit: number;
  totalCredit: number;
  lignes: number;
  /** La pièce contrepasse une autre pièce (R1c-2). */
  estContrepassation: boolean;
  /** La contrepassation de cette pièce est validée : elle est annulée en comptabilité. */
  contrepassee: boolean;
  /** Une contrepassation de cette pièce existe en brouillon, pas encore validée (D128). */
  contrepassationEnAttente: boolean;
  /** La pièce corrige une pièce validée (D128). */
  estCorrection: boolean;
}

/** Taxe d'une ligne (R1e-2a, D120) : code, version appliquée, taux écrit « 19,25 », base et montant attendu au franc. */
export interface TaxeLigneVue {
  codeTaxeId: string;
  code: string;
  versionId: string;
  taux: string;
  base: number;
  montantAttendu: number;
}

export interface LigneVue {
  rang: number;
  compteId: string;
  compteNumero: string;
  compteLibelle: string;
  libelle: string | null;
  debit: number;
  credit: number;
  taxe: TaxeLigneVue | null;
}

export interface PieceDetail {
  id: string;
  journal: { id: string; code: string; libelle: string; compteContrepartieId: string | null; contrepartieNumero: string | null };
  exerciceId: string;
  datePiece: string;
  libelle: string;
  referenceJustificatif: string | null;
  dateJustificatif: string | null;
  statut: StatutPiece;
  numero: string | null;
  creePar: string;
  creeLe: string;
  /** Comptes qui ont modifié le brouillon : ni eux ni l'auteur ne le valident (R1c-2, D111). */
  modifieePar: string[];
  validePar: string | null;
  valideLe: string | null;
  /** Pièce d'origine, si celle-ci est une contrepassation. */
  pieceContrepassee: { id: string; numero: string | null } | null;
  /** Contrepassation de cette pièce, validée ou en brouillon. */
  contrepassation: { id: string; numero: string | null } | null;
  /** Pièce d'origine, si celle-ci est une pièce corrigée (D128), et l'état de sa contrepassation. */
  pieceCorrigee: { id: string; numero: string | null; contrepassationValidee: boolean } | null;
  /** Sur un brouillon de contrepassation : la pièce corrigée en brouillon qui l'accompagne (D128). */
  correctionEnAttente: { id: string } | null;
  /** Jeton de concurrence : la date de dernière modification, à la microseconde. Une modification qui ne le présente pas est refusée. */
  version: string;
  lignes: LigneVue[];
  /** Ce qui empêche la validation ; vide pour une pièce validée. */
  anomalies: string[];
}

export interface DonneesPiece {
  journalId: string;
  exerciceId: string;
  datePiece: string;
  libelle: string;
  referenceJustificatif: string | null;
  dateJustificatif: string | null;
  lignes: {
    compteId: string;
    libelle: string | null;
    debit: number;
    credit: number;
    taxe: { codeTaxeId: string; versionId: string; base: number } | null;
  }[];
}

export interface EtatPiece {
  statut: StatutPiece;
  version: string;
}

/** Journaux, pièces et lignes du dossier (`comptabilite.journal`, `.piece`, `.ligne`). */
export interface EcrituresRepository {
  dossierExiste(dossierId: string): Promise<boolean>;
  journaux(dossierId: string): Promise<JournalVue[]>;
  /** Journal, exercices, comptes et codes de taxe cités, tous limités au dossier : un identifiant d'un autre dossier est « introuvable ». */
  contexte(dossierId: string, journalId: string, compteIds: readonly string[], codeTaxeIds: readonly string[]): Promise<ContexteSaisie>;
  pieces(dossierId: string, filtre: FiltrePieces, limite: number): Promise<PieceResume[]>;
  piece(dossierId: string, pieceId: string): Promise<PieceDetail | null>;
  /** Verrouille la pièce jusqu'à la fin de la transaction ; `null` si elle n'est pas dans le dossier. */
  verrouiller(dossierId: string, pieceId: string): Promise<EtatPiece | null>;
  /** `contrepasse` : la pièce validée que ce brouillon contrepasse. */
  creer(dossierId: string, donnees: DonneesPiece, auteur: string, contrepasse?: string, corrigee?: string): Promise<string>;
  /** Remplace l'en-tête et toutes les lignes d'un brouillon verrouillé ; `modifieePar` : la liste des auteurs après la modification. */
  remplacer(pieceId: string, donnees: DonneesPiece, modifieePar: readonly string[]): Promise<void>;
  /** Passe le brouillon verrouillé à « validée » : la base vérifie, numérote et chaîne. */
  valider(pieceId: string, validateur: string): Promise<void>;
  supprimer(pieceId: string): Promise<void>;
}

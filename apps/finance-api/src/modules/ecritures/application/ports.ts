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
}

export interface LigneVue {
  rang: number;
  compteId: string;
  compteNumero: string;
  compteLibelle: string;
  libelle: string | null;
  debit: number;
  credit: number;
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
  /** Jeton de concurrence : la date de dernière modification, à la microseconde. Une modification qui ne le présente pas est refusée. */
  version: string;
  lignes: LigneVue[];
  /** Ce qui empêchera la validation (R1c-2) ; vide pour une pièce validée. */
  anomalies: string[];
}

export interface DonneesPiece {
  journalId: string;
  exerciceId: string;
  datePiece: string;
  libelle: string;
  referenceJustificatif: string | null;
  dateJustificatif: string | null;
  lignes: { compteId: string; libelle: string | null; debit: number; credit: number }[];
}

export interface EtatPiece {
  statut: StatutPiece;
  version: string;
}

/** Journaux, pièces et lignes du dossier (`comptabilite.journal`, `.piece`, `.ligne`). */
export interface EcrituresRepository {
  dossierExiste(dossierId: string): Promise<boolean>;
  journaux(dossierId: string): Promise<JournalVue[]>;
  /** Journal, exercices et comptes cités, tous limités au dossier : un identifiant d'un autre dossier est « introuvable ». */
  contexte(dossierId: string, journalId: string, compteIds: readonly string[]): Promise<ContexteSaisie>;
  pieces(dossierId: string, filtre: FiltrePieces, limite: number): Promise<PieceResume[]>;
  piece(dossierId: string, pieceId: string): Promise<PieceDetail | null>;
  /** Verrouille la pièce jusqu'à la fin de la transaction ; `null` si elle n'est pas dans le dossier. */
  verrouiller(dossierId: string, pieceId: string): Promise<EtatPiece | null>;
  creer(dossierId: string, donnees: DonneesPiece, auteur: string): Promise<string>;
  /** Remplace l'en-tête et toutes les lignes d'un brouillon verrouillé. */
  remplacer(pieceId: string, donnees: DonneesPiece): Promise<void>;
  supprimer(pieceId: string): Promise<void>;
}

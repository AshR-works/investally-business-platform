import { api } from '@investally/ui/lib/api';

/** Droits des journaux et des écritures (R1c-1, R1c-2, D111, valeurs par défaut à confirmer). */
export const DROIT_ECRITURES = 'finance.entry.read';
export const DROIT_SAISIR = 'finance.entry.create';
export const DROIT_VALIDER = 'finance.entry.validate';

export type TypeJournal = 'ACHATS' | 'VENTES' | 'BANQUE' | 'MOBILE_MONEY' | 'CAISSE' | 'OD' | 'A_NOUVEAUX' | 'PAIE';
export type StatutPiece = 'BROUILLON' | 'VALIDEE';

export interface Journal {
  id: string;
  code: string;
  libelle: string;
  type: TypeJournal;
  actif: boolean;
  contrepartie: { id: string; numero: string; libelle: string } | null;
}

export interface PieceResume {
  id: string;
  journal: string;
  datePiece: string;
  libelle: string;
  statut: StatutPiece;
  numero: string | null;
  totalDebit: number;
  totalCredit: number;
  lignes: number;
  estContrepassation: boolean;
  contrepassee: boolean;
}

export interface LigneVue {
  rang: number;
  compteId: string;
  compteNumero: string;
  compteLibelle: string;
  libelle: string | null;
  debit: number;
  credit: number;
  /** Taxe de la ligne (R1e-2a) : code, version appliquée, taux écrit « 19,25 », base et montant attendu au franc. */
  taxe?: { codeTaxeId: string; code: string; versionId: string; taux: string; base: number; montantAttendu: number } | null;
}

export interface PieceDetail {
  id: string;
  journal: { id: string; code: string; libelle: string; compteContrepartieId: string | null; contrepartieNumero: string | null };
  datePiece: string;
  libelle: string;
  referenceJustificatif: string | null;
  dateJustificatif: string | null;
  statut: StatutPiece;
  numero: string | null;
  creePar: string;
  modifieePar: string[];
  validePar: string | null;
  valideLe: string | null;
  pieceContrepassee: { id: string; numero: string | null } | null;
  contrepassation: { id: string; numero: string | null } | null;
  version: string;
  lignes: LigneVue[];
  anomalies: string[];
}

/**
 * Ce que l'utilisateur peut faire d'une pièce (R1c-2, D111) : l'API le vérifie de nouveau, l'écran ne fait que l'annoncer.
 * Personne ne valide une pièce qu'il a créée ou modifiée ; une pièce validée se contrepasse une fois.
 */
export function actionsPossibles(piece: PieceDetail, utilisateur: string | undefined, droits: { saisir: boolean; valider: boolean }) {
  const brouillon = piece.statut === 'BROUILLON';
  const auteur = !!utilisateur && (piece.creePar === utilisateur || piece.modifieePar.includes(utilisateur));
  return {
    modifier: brouillon && droits.saisir,
    valider: brouillon && droits.valider && !auteur && piece.anomalies.length === 0,
    /** Raison affichée quand le droit de valider existe mais que la validation n'est pas possible. */
    pourquoiPasValider:
      !brouillon || !droits.valider
        ? null
        : auteur
          ? 'Vous avez saisi ou modifié cette pièce : une autre personne habilitée la valide.'
          : piece.anomalies.length
            ? 'Corrigez les anomalies avant la validation.'
            : null,
    contrepasser: !brouillon && droits.saisir && piece.contrepassation === null,
  };
}

/** Ligne en cours de saisie : les montants sont gardés en texte tant que l'utilisateur tape. */
export interface LigneSaisie {
  compteId: string;
  libelle: string;
  debit: string;
  credit: string;
  /** Taxe d'une ligne existante, gardée telle quelle (R1e-2a) : sans elle, une modification à l'écran l'effacerait sans prévenir. */
  taxe?: { codeTaxeId: string; base: number } | null;
}

export interface Saisie {
  journalId: string;
  datePiece: string;
  libelle: string;
  referenceJustificatif: string;
  dateJustificatif: string;
  lignes: LigneSaisie[];
}

/** Journaux où l'on saisit : actifs, hors à-nouveaux (alimenté par la clôture et la reprise). */
export const journauxDeSaisie = (journaux: readonly Journal[]): Journal[] => journaux.filter((j) => j.actif && j.type !== 'A_NOUVEAUX');

/** « 1 250 000 » ou « 1250000 » → 1250000 ; vide → 0 ; tout autre texte (décimales, signe, lettres) → `null`. */
export function lireMontant(texte: string): number | null {
  const net = texte.replace(/[\s  ]/g, '');
  if (net === '') return 0;
  if (!/^\d{1,14}$/.test(net)) return null;
  return Number(net);
}

/** 1250000 → « 1 250 000 » (espace fine insécable, comme l'affichage français). */
export const montant = (n: number): string => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n);

export interface Bilan {
  debit: number;
  credit: number;
  ecart: number;
  /** Lignes dont un montant est illisible (1-indexées). */
  illisibles: number[];
}

export function bilan(lignes: readonly LigneSaisie[]): Bilan {
  let debit = 0;
  let credit = 0;
  const illisibles: number[] = [];
  lignes.forEach((l, i) => {
    const d = lireMontant(l.debit);
    const c = lireMontant(l.credit);
    if (d === null || c === null) illisibles.push(i + 1);
    else {
      debit += d;
      credit += c;
    }
  });
  return { debit, credit, ecart: debit - credit, illisibles };
}

/**
 * Ligne qui équilibre la pièce sur le compte de contrepartie du journal (D111) : au crédit si le débit dépasse, au débit sinon.
 * `null` si la pièce est déjà équilibrée ou si le journal n'a pas de contrepartie.
 */
export function ligneDeContrepartie(lignes: readonly LigneSaisie[], contrepartieId: string | null): LigneSaisie | null {
  const b = bilan(lignes);
  if (!contrepartieId || b.ecart === 0 || b.illisibles.length) return null;
  return { compteId: contrepartieId, libelle: '', debit: b.ecart < 0 ? String(-b.ecart) : '', credit: b.ecart > 0 ? String(b.ecart) : '' };
}

/** Même règle que l'API (R1c-1) : ce qui empêchera la validation, affiché pendant la saisie. */
export function anomalies(lignes: readonly LigneSaisie[], contrepartie: { id: string; numero: string } | null): string[] {
  const resultat: string[] = [];
  const b = bilan(lignes);
  const remplies = lignes.filter((l) => l.compteId);
  if (remplies.length < 2) resultat.push('Au moins deux lignes sont nécessaires.');
  if (!b.illisibles.length && b.ecart !== 0) resultat.push(`Pièce déséquilibrée : débit ${montant(b.debit)}, crédit ${montant(b.credit)}.`);
  if (contrepartie && !lignes.some((l) => l.compteId === contrepartie.id))
    resultat.push(`Aucune ligne sur le compte de contrepartie du journal (${contrepartie.numero}).`);
  return resultat;
}

/** Corps envoyé à l'API, ou la liste des erreurs à corriger avant l'envoi. */
export function corpsDeSaisie(s: Saisie): { ok: true; corps: Record<string, unknown> } | { ok: false; erreurs: string[] } {
  const erreurs: string[] = [];
  if (!s.journalId) erreurs.push('Choisissez un journal.');
  if (!s.datePiece) erreurs.push('La date de la pièce est obligatoire.');
  if (!s.libelle.trim()) erreurs.push('Le libellé de la pièce est obligatoire.');
  const lignes = s.lignes.filter((l) => l.compteId || l.debit.trim() || l.credit.trim() || l.libelle.trim());
  if (!lignes.length) erreurs.push('Saisissez au moins une ligne.');
  lignes.forEach((l, i) => {
    const d = lireMontant(l.debit);
    const c = lireMontant(l.credit);
    if (!l.compteId) erreurs.push(`Ligne ${i + 1} : choisissez un compte.`);
    if (d === null || c === null) erreurs.push(`Ligne ${i + 1} : montant en francs entiers, sans décimale ni signe.`);
    else if (d > 0 === c > 0) erreurs.push(`Ligne ${i + 1} : un montant au débit ou au crédit, pas les deux, pas aucun.`);
  });
  if (erreurs.length) return { ok: false, erreurs };
  return {
    ok: true,
    corps: {
      journalId: s.journalId,
      datePiece: s.datePiece,
      libelle: s.libelle.trim(),
      referenceJustificatif: s.referenceJustificatif.trim() || null,
      dateJustificatif: s.dateJustificatif || null,
      lignes: lignes.map((l) => ({
        compteId: l.compteId,
        libelle: l.libelle.trim() || null,
        debit: lireMontant(l.debit),
        credit: lireMontant(l.credit),
        ...(l.taxe ? { taxe: { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } } : {}),
      })),
    },
  };
}

export const ligneVide = (): LigneSaisie => ({ compteId: '', libelle: '', debit: '', credit: '' });

/** Saisie pré-remplie d'une pièce existante, ou vide pour une nouvelle pièce (date du jour, deux lignes vides). */
export function saisieDe(piece: PieceDetail | null, journalParDefaut: string, aujourdhui: string): Saisie {
  if (!piece)
    return {
      journalId: journalParDefaut,
      datePiece: aujourdhui,
      libelle: '',
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes: [ligneVide(), ligneVide()],
    };
  return {
    journalId: piece.journal.id,
    datePiece: piece.datePiece,
    libelle: piece.libelle,
    referenceJustificatif: piece.referenceJustificatif ?? '',
    dateJustificatif: piece.dateJustificatif ?? '',
    lignes: piece.lignes.map((l) => ({
      compteId: l.compteId,
      libelle: l.libelle ?? '',
      debit: l.debit ? String(l.debit) : '',
      credit: l.credit ? String(l.credit) : '',
      ...(l.taxe ? { taxe: { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } } : {}),
    })),
  };
}

const d = (id: string) => `/dossiers/${encodeURIComponent(id)}`;

export function adressePieces(dossierId: string, filtre: { journal?: string; mois?: string; statut?: string }): string {
  const q = new URLSearchParams();
  if (filtre.journal) q.set('journal', filtre.journal);
  if (filtre.mois) q.set('mois', filtre.mois);
  if (filtre.statut) q.set('statut', filtre.statut);
  const s = q.toString();
  return `${d(dossierId)}/pieces${s ? `?${s}` : ''}`;
}

export const lireJournaux = (dossierId: string): Promise<Journal[]> => api<Journal[]>(`${d(dossierId)}/journaux`);
export const lirePieces = (dossierId: string, filtre: { journal?: string; mois?: string; statut?: string }): Promise<PieceResume[]> =>
  api<PieceResume[]>(adressePieces(dossierId, filtre));
export const lirePiece = (dossierId: string, id: string): Promise<PieceDetail> => api<PieceDetail>(`${d(dossierId)}/pieces/${encodeURIComponent(id)}`);
export const creerPiece = (dossierId: string, corps: Record<string, unknown>): Promise<PieceDetail> =>
  api<PieceDetail>(`${d(dossierId)}/pieces`, { method: 'POST', body: corps });
export const modifierPiece = (dossierId: string, id: string, corps: Record<string, unknown>, version: string): Promise<PieceDetail> =>
  api<PieceDetail>(`${d(dossierId)}/pieces/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...corps, version } });
export const supprimerPiece = (dossierId: string, id: string, version: string): Promise<void> =>
  api<void>(`${d(dossierId)}/pieces/${encodeURIComponent(id)}?version=${encodeURIComponent(version)}`, { method: 'DELETE' });
export const validerPiece = (dossierId: string, id: string, version: string): Promise<PieceDetail> =>
  api<PieceDetail>(`${d(dossierId)}/pieces/${encodeURIComponent(id)}/validation`, { method: 'POST', body: { version } });
export const contrepasserPiece = (dossierId: string, id: string, datePiece: string, libelle?: string): Promise<PieceDetail> =>
  api<PieceDetail>(`${d(dossierId)}/pieces/${encodeURIComponent(id)}/contrepassation`, {
    method: 'POST',
    body: libelle ? { datePiece, libelle } : { datePiece },
  });

/**
 * Pièce comptable (D111) : règles de saisie des brouillons (R1c-1), anomalies, validation et contrepassation (R1c-2).
 * Les garanties de la base (équilibre et numéro à la validation, pièce validée intangible, compte du dossier) restent en place.
 */

export const LIBELLE_MAX = 300;
export const REFERENCE_MAX = 100;
export const LIGNES_MAX = 200;
/** 10 000 milliards de francs CFA : borne de bon sens, bien en deçà de la limite des entiers de JavaScript. */
export const MONTANT_MAX = 10_000_000_000_000;

export type TypeJournal = 'ACHATS' | 'VENTES' | 'BANQUE' | 'MOBILE_MONEY' | 'CAISSE' | 'OD' | 'A_NOUVEAUX' | 'PAIE';
export type StatutPiece = 'BROUILLON' | 'VALIDEE';

export interface LigneSaisie {
  compteId: string;
  libelle?: string | null;
  debit: number;
  credit: number;
}

export interface SaisiePiece {
  journalId: string;
  datePiece: string;
  libelle: string;
  referenceJustificatif?: string | null;
  dateJustificatif?: string | null;
  lignes: LigneSaisie[];
}

export interface JournalContexte {
  id: string;
  code: string;
  type: TypeJournal;
  actif: boolean;
  compteContrepartieId: string | null;
}

export interface ExerciceContexte {
  id: string;
  debut: string;
  fin: string;
  statut: 'OUVERT' | 'CLOS';
}

export interface CompteContexte {
  id: string;
  numero: string;
  actif: boolean;
  collectif: boolean;
}

export interface ContexteSaisie {
  journal: JournalContexte | null;
  exercices: ExerciceContexte[];
  comptes: ReadonlyMap<string, CompteContexte>;
}

export type Decision = { ok: true; exerciceId: string } | { ok: false; erreurs: string[] };

/** Date réelle du calendrier, au format `AAAA-MM-JJ`. */
export function estDate(texte: unknown): texte is string {
  if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

const montantValide = (m: unknown): m is number => typeof m === 'number' && Number.isSafeInteger(m) && m >= 0 && m <= MONTANT_MAX;

/** Règles d'un brouillon : ce qui empêche de l'enregistrer. Un brouillon peut rester déséquilibré (voir `anomalies`). */
export function controlerSaisie(saisie: SaisiePiece, contexte: ContexteSaisie): Decision {
  const erreurs: string[] = [];
  const libelle = (saisie.libelle ?? '').trim();
  if (!libelle) erreurs.push('Le libellé de la pièce est obligatoire.');
  if (libelle.length > LIBELLE_MAX) erreurs.push(`Le libellé de la pièce dépasse ${LIBELLE_MAX} caractères.`);
  if ((saisie.referenceJustificatif ?? '').length > REFERENCE_MAX) erreurs.push(`La référence du justificatif dépasse ${REFERENCE_MAX} caractères.`);
  if (saisie.dateJustificatif && !estDate(saisie.dateJustificatif)) erreurs.push('Date du justificatif invalide (AAAA-MM-JJ).');

  const j = contexte.journal;
  if (!j) erreurs.push('Journal introuvable dans ce dossier.');
  else if (!j.actif) erreurs.push(`Le journal ${j.code} est inactif.`);
  else if (j.type === 'A_NOUVEAUX') erreurs.push('Le journal des à-nouveaux n’est alimenté que par la clôture et la reprise.');

  let exerciceId: string | null = null;
  if (!estDate(saisie.datePiece)) erreurs.push('Date de la pièce invalide (AAAA-MM-JJ, jour du calendrier).');
  else {
    const exercice = contexte.exercices.find((e) => e.debut <= saisie.datePiece && saisie.datePiece <= e.fin);
    if (!exercice) erreurs.push('Aucun exercice du dossier ne couvre cette date.');
    else if (exercice.statut !== 'OUVERT') erreurs.push('L’exercice de cette date est clos.');
    else exerciceId = exercice.id;
  }

  const lignes = saisie.lignes ?? [];
  if (lignes.length === 0) erreurs.push('La pièce doit avoir au moins une ligne.');
  if (lignes.length > LIGNES_MAX) erreurs.push(`La pièce dépasse ${LIGNES_MAX} lignes.`);
  lignes.slice(0, LIGNES_MAX).forEach((l, i) => {
    const n = i + 1;
    const compte = contexte.comptes.get(l.compteId);
    if (!compte) erreurs.push(`Ligne ${n} : compte introuvable dans ce dossier.`);
    else if (!compte.actif) erreurs.push(`Ligne ${n} : le compte ${compte.numero} est inactif.`);
    else if (compte.collectif) erreurs.push(`Ligne ${n} : le compte ${compte.numero} est collectif ; la saisie avec un tiers arrive avec l’étape 2.`);
    if (!montantValide(l.debit) || !montantValide(l.credit)) erreurs.push(`Ligne ${n} : montant invalide (francs entiers, positifs).`);
    else if (l.debit > 0 === l.credit > 0) erreurs.push(`Ligne ${n} : un montant au débit ou au crédit, pas les deux, pas aucun.`);
    if ((l.libelle ?? '').length > LIBELLE_MAX) erreurs.push(`Ligne ${n} : libellé trop long (${LIBELLE_MAX} caractères au plus).`);
  });

  if (erreurs.length || !exerciceId) return { ok: false, erreurs };
  return { ok: true, exerciceId };
}

export interface Totaux {
  debit: number;
  credit: number;
  ecart: number;
}

export function totaux(lignes: readonly { debit: number; credit: number }[]): Totaux {
  const debit = lignes.reduce((s, l) => s + l.debit, 0);
  const credit = lignes.reduce((s, l) => s + l.credit, 0);
  return { debit, credit, ecart: debit - credit };
}

/**
 * Ce qui empêchera la validation (R1c-2) : moins de deux lignes, déséquilibre, journal de trésorerie sans ligne sur son compte de
 * contrepartie (D111). Affiché pendant la saisie ; n'empêche pas d'enregistrer le brouillon.
 */
export function anomalies(
  lignes: readonly { compteId: string; debit: number; credit: number }[],
  journal: { compteContrepartieId: string | null; contrepartieNumero?: string | null },
): string[] {
  const resultat: string[] = [];
  if (lignes.length < 2) resultat.push('Au moins deux lignes sont nécessaires.');
  const t = totaux(lignes);
  if (t.ecart !== 0) resultat.push(`Pièce déséquilibrée : débit ${t.debit}, crédit ${t.credit}.`);
  if (journal.compteContrepartieId && !lignes.some((l) => l.compteId === journal.compteContrepartieId)) {
    resultat.push(`Aucune ligne sur le compte de contrepartie du journal${journal.contrepartieNumero ? ` (${journal.contrepartieNumero})` : ''}.`);
  }
  return resultat;
}

/** Numéro affiché d'une pièce validée (D111) : code du journal, année de début de l'exercice, six chiffres. `AC-2026-000001`. */
export function numeroAffiche(code: string, debutExercice: string, numero: number | null): string | null {
  if (numero === null) return null;
  return `${code}-${debutExercice.slice(0, 4)}-${String(numero).padStart(6, '0')}`;
}

// ───────────────────────────── validation et contrepassation (R1c-2, D111) ─────────────────────────────

/** Ce que la validation doit savoir d'une pièce : son état, ses auteurs et ce qui l'empêche d'être validée. */
export interface PieceAValider {
  statut: StatutPiece;
  creePar: string;
  modifieePar: readonly string[];
  anomalies: readonly string[];
}

/** Auteurs d'un brouillon : celui qui l'a créé et chaque compte qui l'a modifié. */
export const auteurs = (p: Pick<PieceAValider, 'creePar' | 'modifieePar'>): string[] => [...new Set([p.creePar, ...p.modifieePar])];

/**
 * Personne ne valide une pièce qu'il a saisie ou modifiée (D111, règle à soumettre au RCCI) ; une pièce ne se valide
 * qu'en brouillon et sans anomalie. La base vérifie à nouveau l'auteur, l'équilibre, la période et attribue le numéro.
 */
export function controlerValidation(piece: PieceAValider, validateur: string): string[] {
  if (piece.statut !== 'BROUILLON') return ['Pièce déjà validée.'];
  const erreurs: string[] = [];
  if (auteurs(piece).includes(validateur)) erreurs.push('Vous avez saisi ou modifié cette pièce : une autre personne habilitée doit la valider.');
  if (piece.anomalies.length) erreurs.push(`Pièce non validable : ${piece.anomalies.join(' ')}`);
  return erreurs;
}

/** Auteurs après une modification : l'auteur de la modification s'y ajoute (une seule fois). */
export function apresModification(p: Pick<PieceAValider, 'creePar' | 'modifieePar'>, acteur: string): string[] {
  return acteur === p.creePar || p.modifieePar.includes(acteur) ? [...p.modifieePar] : [...p.modifieePar, acteur];
}

/** Lignes de la contrepassation : les mêmes comptes, débit et crédit inversés, dans le même ordre. */
export function lignesInversees<T extends { compteId: string; libelle?: string | null; debit: number; credit: number }>(lignes: readonly T[]): LigneSaisie[] {
  return lignes.map((l) => ({ compteId: l.compteId, libelle: l.libelle ?? null, debit: l.credit, credit: l.debit }));
}

/** Une contrepassation garde les lignes de sa pièce d'origine : seuls la date, le libellé et le justificatif changent. */
export function memesLignes(
  a: readonly { compteId: string; debit: number; credit: number }[],
  b: readonly { compteId: string; debit: number; credit: number }[],
): boolean {
  return a.length === b.length && a.every((l, i) => l.compteId === b[i].compteId && l.debit === b[i].debit && l.credit === b[i].credit);
}

/** Pièce validée qui peut être contrepassée : pas encore contrepassée (un brouillon de contrepassation compte). */
export function controlerContrepassation(piece: { statut: StatutPiece; contrepassation: { numero: string | null } | null }): string[] {
  if (piece.statut !== 'VALIDEE') return ['Seule une pièce validée se contrepasse : un brouillon se modifie ou se supprime.'];
  if (piece.contrepassation)
    return [
      piece.contrepassation.numero
        ? `Pièce déjà contrepassée (${piece.contrepassation.numero}).`
        : 'Un brouillon de contrepassation existe déjà pour cette pièce : validez-le ou supprimez-le.',
    ];
  return [];
}

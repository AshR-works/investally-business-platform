/**
 * Pièce comptable (D111) : règles de saisie des brouillons (R1c-1), anomalies, validation et contrepassation (R1c-2), taxe portée
 * par les lignes (R1e-2a, D120).
 * Les garanties de la base (équilibre et numéro à la validation, pièce validée intangible, compte du dossier) restent en place.
 */

export const LIBELLE_MAX = 300;
export const REFERENCE_MAX = 100;
export const LIGNES_MAX = 200;
/** 10 000 milliards de francs CFA : borne de bon sens, bien en deçà de la limite des entiers de JavaScript. */
export const MONTANT_MAX = 10_000_000_000_000;

export type TypeJournal = 'ACHATS' | 'VENTES' | 'BANQUE' | 'MOBILE_MONEY' | 'CAISSE' | 'OD' | 'A_NOUVEAUX' | 'PAIE';
export type StatutPiece = 'BROUILLON' | 'VALIDEE';

/** Taxe d'une ligne (R1e-2a) : le code et la base, en francs ; la version appliquée est choisie par la date de la pièce. */
export interface TaxeSaisie {
  codeTaxeId: string;
  base: number;
}

export interface LigneSaisie {
  compteId: string;
  libelle?: string | null;
  debit: number;
  credit: number;
  /** Seulement sur la ligne de taxe (D120, point 1). */
  taxe?: TaxeSaisie | null;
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

export interface VersionTaxeContexte {
  id: string;
  valableDu: string;
  valableAu: string | null;
}

export interface CodeTaxeContexte {
  id: string;
  code: string;
  actif: boolean;
  /** Comptes admis sur une ligne de ce code : compte de taxe, compte miroir et compte d'attente (ceux qui existent). */
  comptes: readonly string[];
  versions: readonly VersionTaxeContexte[];
}

export interface ContexteSaisie {
  journal: JournalContexte | null;
  exercices: ExerciceContexte[];
  comptes: ReadonlyMap<string, CompteContexte>;
  /** Codes de taxe cités par la saisie, limités au dossier. */
  codesTaxe: ReadonlyMap<string, CodeTaxeContexte>;
}

/** `versions` : la version de taxe appliquée à chaque ligne, dans l'ordre des lignes (`null` sans taxe). */
export type Decision = { ok: true; exerciceId: string; versions: (string | null)[] } | { ok: false; erreurs: string[] };

/** Version valable à une date, bornes comprises (fin absente : sans fin). */
export function versionValable<T extends VersionTaxeContexte>(versions: readonly T[], date: string): T | undefined {
  return versions.find((v) => v.valableDu <= date && (v.valableAu === null || date <= v.valableAu));
}

const dateFrancaise = (date: string): string => date.split('-').reverse().join('/');

/** Date réelle du calendrier, au format `AAAA-MM-JJ`. */
export function estDate(texte: unknown): texte is string {
  if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(`${texte}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

const montantValide = (m: unknown): m is number => typeof m === 'number' && Number.isSafeInteger(m) && m >= 0 && m <= MONTANT_MAX;

/**
 * Règles d'un brouillon : ce qui empêche de l'enregistrer. Un brouillon peut rester déséquilibré (voir `anomalies`).
 * `versionsImposees` (contrepassation) : la version de taxe de chaque ligne de la pièce d'origine, gardée telle quelle (D120, point 4).
 */
export function controlerSaisie(saisie: SaisiePiece, contexte: ContexteSaisie, versionsImposees?: readonly (string | null)[]): Decision {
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
  const versions: (string | null)[] = [];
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
    versions.push(controlerTaxe(l, n, contexte, estDate(saisie.datePiece) ? saisie.datePiece : null, versionsImposees?.[i], erreurs));
  });

  if (erreurs.length || !exerciceId) return { ok: false, erreurs };
  return { ok: true, exerciceId, versions };
}

/** Taxe d'une ligne : la version appliquée, ou `null` (sans taxe, ou refusée : l'erreur est ajoutée). */
function controlerTaxe(
  l: LigneSaisie,
  n: number,
  contexte: ContexteSaisie,
  date: string | null,
  imposee: string | null | undefined,
  erreurs: string[],
): string | null {
  if (!l.taxe) return null;
  const { codeTaxeId, base } = l.taxe;
  if (typeof base !== 'number' || !Number.isSafeInteger(base) || base <= 0 || base > MONTANT_MAX) {
    erreurs.push(`Ligne ${n} : base de taxe invalide (francs entiers, strictement positifs).`);
    return null;
  }
  const code = contexte.codesTaxe.get(codeTaxeId);
  if (!code) {
    erreurs.push(`Ligne ${n} : code de taxe introuvable dans ce dossier.`);
    return null;
  }
  if (!code.comptes.includes(l.compteId)) {
    const numero = contexte.comptes.get(l.compteId)?.numero ?? 'choisi';
    erreurs.push(`Ligne ${n} : le compte ${numero} n’est ni le compte de taxe, ni le compte miroir, ni le compte d’attente du code ${code.code}.`);
    return null;
  }
  if (imposee) {
    if (code.versions.some((v) => v.id === imposee)) return imposee;
    erreurs.push(`Ligne ${n} : la version de taxe d’origine n’appartient pas au code ${code.code}.`);
    return null;
  }
  if (!code.actif) {
    erreurs.push(`Ligne ${n} : le code de taxe ${code.code} est inactif.`);
    return null;
  }
  if (!date) return null;
  const version = versionValable(code.versions, date);
  if (!version) {
    erreurs.push(`Ligne ${n} : aucun taux du code ${code.code} n’est valable le ${dateFrancaise(date)}.`);
    return null;
  }
  return version.id;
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
 * Écart admis par défaut entre le montant d'une ligne de taxe et la base fois le taux, arrondi au franc (RG-TVA-07). Depuis D122, la
 * valeur est réglée par dossier par le responsable financier (0 à 10 F) ; celle-ci est la valeur de départ.
 */
export const TOLERANCE_TAXE_DEFAUT = 1;

/** Fin du message d'écart : « (1 F d’écart au plus) », ou « (aucun écart admis) » à 0 F. */
export const ecartAdmis = (tolerance: number): string => (tolerance === 0 ? 'aucun écart admis' : `${tolerance} F d’écart au plus`);

/**
 * Ce qui empêchera la validation (R1c-2) : moins de deux lignes, déséquilibre, journal de trésorerie sans ligne sur son compte de
 * contrepartie (D111), ligne de taxe dont le montant s'écarte du calcul de plus que la tolérance du dossier (R1e-2a, D122). Affiché pendant la saisie ;
 * n'empêche pas d'enregistrer le brouillon.
 */
export function anomalies(
  lignes: readonly { compteId: string; debit: number; credit: number; taxe?: { code: string; base: number; montantAttendu: number } | null }[],
  journal: { compteContrepartieId: string | null; contrepartieNumero?: string | null },
  tolerance: number = TOLERANCE_TAXE_DEFAUT,
): string[] {
  const resultat: string[] = [];
  if (lignes.length < 2) resultat.push('Au moins deux lignes sont nécessaires.');
  const t = totaux(lignes);
  if (t.ecart !== 0) resultat.push(`Pièce déséquilibrée : débit ${t.debit}, crédit ${t.credit}.`);
  if (journal.compteContrepartieId && !lignes.some((l) => l.compteId === journal.compteContrepartieId)) {
    resultat.push(`Aucune ligne sur le compte de contrepartie du journal${journal.contrepartieNumero ? ` (${journal.contrepartieNumero})` : ''}.`);
  }
  lignes.forEach((l, i) => {
    if (!l.taxe) return;
    const montant = l.debit + l.credit;
    if (Math.abs(montant - l.taxe.montantAttendu) > tolerance)
      resultat.push(
        `Ligne ${i + 1} : taxe ${l.taxe.code} de ${montant} F pour une base de ${l.taxe.base} F, ${l.taxe.montantAttendu} F attendus (${ecartAdmis(tolerance)}).`,
      );
  });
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
  /** Pièce corrigée (D128) : la pièce d'origine et l'état de sa contrepassation. */
  pieceCorrigee?: { numero: string | null; contrepassationValidee: boolean } | null;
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
  if (piece.pieceCorrigee && !piece.pieceCorrigee.contrepassationValidee)
    erreurs.push(`Validez d’abord la contrepassation de la pièce ${piece.pieceCorrigee.numero} : sinon l’opération compterait deux fois.`);
  return erreurs;
}

/** Un brouillon de contrepassation ne se supprime pas tant que la pièce corrigée qui l'accompagne existe en brouillon (D128). */
export function controlerSuppression(piece: { correctionEnAttente?: { id: string } | null }): string[] {
  return piece.correctionEnAttente
    ? ['Cette contrepassation accompagne une pièce corrigée en brouillon : supprimez d’abord la pièce corrigée, ou validez les deux.']
    : [];
}

/** Auteurs après une modification : l'auteur de la modification s'y ajoute (une seule fois). */
export function apresModification(p: Pick<PieceAValider, 'creePar' | 'modifieePar'>, acteur: string): string[] {
  return acteur === p.creePar || p.modifieePar.includes(acteur) ? [...p.modifieePar] : [...p.modifieePar, acteur];
}

type TaxeDeLigne = { codeTaxeId: string; base: number } | null | undefined;

/** Lignes de la contrepassation : les mêmes comptes, débit et crédit inversés, dans le même ordre ; la taxe et sa base sont gardées. */
export function lignesInversees<T extends { compteId: string; libelle?: string | null; debit: number; credit: number; taxe?: TaxeDeLigne }>(
  lignes: readonly T[],
): LigneSaisie[] {
  return lignes.map((l) => ({
    compteId: l.compteId,
    libelle: l.libelle ?? null,
    debit: l.credit,
    credit: l.debit,
    taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,
  }));
}

const memeTaxe = (a: TaxeDeLigne, b: TaxeDeLigne): boolean => (!a || !b ? !a && !b : a.codeTaxeId === b.codeTaxeId && a.base === b.base);

/** Une contrepassation garde les lignes de sa pièce d'origine (taxe comprise) : seuls la date, le libellé et le justificatif changent. */
export function memesLignes(
  a: readonly { compteId: string; debit: number; credit: number; taxe?: TaxeDeLigne }[],
  b: readonly { compteId: string; debit: number; credit: number; taxe?: TaxeDeLigne }[],
): boolean {
  return (
    a.length === b.length &&
    a.every((l, i) => l.compteId === b[i].compteId && l.debit === b[i].debit && l.credit === b[i].credit && memeTaxe(l.taxe, b[i].taxe))
  );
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

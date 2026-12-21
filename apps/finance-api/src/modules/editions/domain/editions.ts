/**
 * Éditions comptables (R1d, FIN-EDI-01) : balance générale, grand livre et journal, calculés sur les pièces **validées** ; en
 * édition provisoire (RAF-2, D128), avec aussi les brouillons du dossier, marqués comme tels.
 * Fonctions pures : la base fournit les mouvements, ce module les met en forme et vérifie les équilibres.
 *
 * Colonnes de la balance : celles du format de référence retenu par D111 (balance Sage) : mouvements antérieurs à la période
 * (dans l'exercice), mouvements de la période, soldes cumulés débiteur ou créditeur ; au total, **les deux totaux de soldes**
 * et le solde net (écart volontaire avec Sage, D111).
 */

export interface Montants {
  debit: number;
  credit: number;
}

export interface Periode {
  exerciceId: string;
  /** Bornes incluses, `AAAA-MM-JJ`, dans l'exercice. */
  du: string;
  au: string;
}

export interface ExerciceBornes {
  id: string;
  debut: string;
  fin: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const estDate = (t: string): boolean => DATE.test(t) && !Number.isNaN(Date.parse(`${t}T00:00:00Z`)) && new Date(`${t}T00:00:00Z`).toISOString().startsWith(t);

/** La période demandée : deux dates réelles, dans l'ordre, dans l'exercice choisi. */
export function controlerPeriode(exercice: ExerciceBornes, du: string, au: string): string[] {
  if (!estDate(du) || !estDate(au)) return ['Dates invalides (AAAA-MM-JJ).'];
  const erreurs: string[] = [];
  if (du > au) erreurs.push('La date de début suit la date de fin.');
  if (du < exercice.debut || au > exercice.fin) erreurs.push(`La période doit rester dans l’exercice (${exercice.debut} au ${exercice.fin}).`);
  return erreurs;
}

/** Solde cumulé d'un compte, côté débiteur ou créditeur (jamais les deux). */
export function solde(m: Montants): { debiteur: number; crediteur: number } {
  const net = m.debit - m.credit;
  return { debiteur: net > 0 ? net : 0, crediteur: net < 0 ? -net : 0 };
}

export const somme = (a: Montants, b: Montants): Montants => ({ debit: a.debit + b.debit, credit: a.credit + b.credit });
const ZERO: Montants = { debit: 0, credit: 0 };

// ───────────────────────────── balance générale ─────────────────────────────

export interface CompteMouvemente {
  numero: string;
  libelle: string;
  anterieur: Montants;
  periode: Montants;
}

/**
 * Genre d'une ligne de balance (R1g, D133) : un compte du plan, un sous-total (de classe ou de racine à deux chiffres) ou une
 * racine regroupée. Les sous-totaux et les regroupements additionnent les soldes des comptes, débiteurs d'un côté et créditeurs de
 * l'autre, comme le total général : les totaux ne changent pas avec le niveau de détail.
 */
export type GenreLigneBalance = 'compte' | 'sous-total' | 'regroupement';

export interface LigneBalance extends CompteMouvemente {
  soldeDebiteur: number;
  soldeCrediteur: number;
  /** Absent sur un compte (édition d'avant R1g, inchangée). */
  genre?: Exclude<GenreLigneBalance, 'compte'>;
}

export interface Balance {
  lignes: LigneBalance[];
  totaux: { anterieur: Montants; periode: Montants; soldesDebiteurs: number; soldesCrediteurs: number; soldeNet: number };
  /** Débits égaux aux crédits dans chaque colonne, et soldes débiteurs égaux aux soldes créditeurs (toute pièce validée est équilibrée). */
  equilibree: boolean;
}

/**
 * Balance des comptes, par numéro. Par défaut, un compte sans aucun mouvement jusqu'à la fin de la période n'y figure pas ; avec
 * `sansMouvement` (R1g, D133), il y figure, à zéro.
 */
export function balance(comptes: readonly CompteMouvemente[], options: { sansMouvement?: boolean } = {}): Balance {
  const lignes = comptes
    .filter((c) => options.sansMouvement || c.anterieur.debit + c.anterieur.credit + c.periode.debit + c.periode.credit > 0)
    .sort((a, b) => a.numero.localeCompare(b.numero))
    .map((c) => {
      const s = solde(somme(c.anterieur, c.periode));
      return { ...c, soldeDebiteur: s.debiteur, soldeCrediteur: s.crediteur };
    });
  const anterieur = lignes.reduce((t, l) => somme(t, l.anterieur), ZERO);
  const periode = lignes.reduce((t, l) => somme(t, l.periode), ZERO);
  const soldesDebiteurs = lignes.reduce((t, l) => t + l.soldeDebiteur, 0);
  const soldesCrediteurs = lignes.reduce((t, l) => t + l.soldeCrediteur, 0);
  return {
    lignes,
    totaux: { anterieur, periode, soldesDebiteurs, soldesCrediteurs, soldeNet: soldesDebiteurs - soldesCrediteurs },
    equilibree: anterieur.debit === anterieur.credit && periode.debit === periode.credit && soldesDebiteurs === soldesCrediteurs,
  };
}

/** Niveau de détail de la balance (R1g, D133) : les comptes seuls, les comptes avec sous-totaux, ou une ligne par racine. */
export type NiveauBalance = 'comptes' | 'sous-totaux' | 'regroupee';
export const NIVEAUX_BALANCE: readonly NiveauBalance[] = ['comptes', 'sous-totaux', 'regroupee'];
/** Longueurs de racine d'une balance regroupée ; deux chiffres par défaut. */
export const LONGUEURS_RACINE: readonly number[] = [2, 3, 4];

/** Intitulés des classes du plan SYSCOHADA révisé. */
export const CLASSES_SYSCOHADA: Readonly<Record<string, string>> = {
  '1': 'Comptes de ressources durables',
  '2': 'Comptes d’actif immobilisé',
  '3': 'Comptes de stocks',
  '4': 'Comptes de tiers',
  '5': 'Comptes de trésorerie',
  '6': 'Comptes de charges des activités ordinaires',
  '7': 'Comptes de produits des activités ordinaires',
  '8': 'Comptes des autres charges et des autres produits',
  '9': 'Comptes des engagements hors bilan et de la comptabilité analytique',
};

/** Racines dont la balance a besoin pour nommer ses lignes : à deux chiffres pour les sous-totaux, de la longueur choisie si regroupée. */
export function racinesBalance(lignes: readonly LigneBalance[], niveau: NiveauBalance, longueur = 2): string[] {
  if (niveau === 'comptes') return [];
  const n = niveau === 'regroupee' ? longueur : 2;
  return [...new Set(lignes.map((l) => l.numero.slice(0, n)))];
}

const cumuler = (numero: string, libelle: string, genre: 'sous-total' | 'regroupement', lignes: readonly LigneBalance[]): LigneBalance => ({
  numero,
  libelle,
  genre,
  anterieur: lignes.reduce((t, l) => somme(t, l.anterieur), ZERO),
  periode: lignes.reduce((t, l) => somme(t, l.periode), ZERO),
  soldeDebiteur: lignes.reduce((t, l) => t + l.soldeDebiteur, 0),
  soldeCrediteur: lignes.reduce((t, l) => t + l.soldeCrediteur, 0),
});

const parRacine = (lignes: readonly LigneBalance[], n: number): [string, LigneBalance[]][] => {
  const groupes = new Map<string, LigneBalance[]>();
  for (const l of lignes) groupes.set(l.numero.slice(0, n), [...(groupes.get(l.numero.slice(0, n)) ?? []), l]);
  return [...groupes.entries()];
};

/**
 * Lignes d'une balance au niveau de détail demandé (R1g, D133), sans toucher à ses totaux. « sous-totaux » : sous chaque racine à
 * deux chiffres, son total, puis sous chaque classe, le sien. « regroupee » : une ligne par racine de `longueur` chiffres. Une racine
 * prend l'intitulé donné par `intitules` (compte du plan de ce numéro), sinon « Comptes 40 ».
 */
export function presenterBalance(b: Balance, niveau: NiveauBalance, longueur = 2, intitules: Readonly<Record<string, string>> = {}): Balance {
  const nom = (racine: string) => intitules[racine] ?? `Comptes ${racine}`;
  if (niveau === 'comptes') return b;
  if (niveau === 'regroupee') return { ...b, lignes: parRacine(b.lignes, longueur).map(([r, liste]) => cumuler(r, nom(r), 'regroupement', liste)) };
  const lignes = parRacine(b.lignes, 1).flatMap(([classe, comptes]) => [
    ...parRacine(comptes, 2).flatMap(([r, liste]) => [...liste, cumuler(r, `Total ${r} : ${nom(r)}`, 'sous-total', liste)]),
    cumuler(classe, `Total classe ${classe} : ${CLASSES_SYSCOHADA[classe] ?? 'hors plan'}`, 'sous-total', comptes),
  ]);
  return { ...b, lignes };
}

// ───────────────────────────── grand livre ─────────────────────────────

/** Une ligne d'écriture validée (ou d'un brouillon, en édition provisoire), avec sa pièce. */
export interface Mouvement {
  compteNumero: string;
  compteLibelle: string;
  datePiece: string;
  journal: string;
  numeroPiece: string;
  libelle: string;
  debit: number;
  credit: number;
  /** Ligne d'un brouillon (édition provisoire, D128) : la pièce n'a pas de numéro. */
  brouillon?: boolean;
}

export interface LigneGrandLivre extends Omit<Mouvement, 'compteNumero' | 'compteLibelle'> {
  /** Solde progressif après la ligne : positif débiteur, négatif créditeur. */
  solde: number;
}

export interface CompteGrandLivre {
  numero: string;
  libelle: string;
  /** Mouvements de l'exercice avant la période, repris en une ligne. */
  report: Montants;
  lignes: LigneGrandLivre[];
  totalPeriode: Montants;
  soldeFinal: { debiteur: number; crediteur: number };
}

/**
 * Grand livre de la période : par compte, le report des mouvements antérieurs, puis chaque ligne dans l'ordre (date, journal,
 * numéro) avec le solde progressif. `mouvements` couvre l'exercice jusqu'à la fin de la période ; un compte sans mouvement dans la
 * période mais avec un report y figure (son solde existe).
 */
export function grandLivre(mouvements: readonly Mouvement[], du: string): { comptes: CompteGrandLivre[]; totalPeriode: Montants } {
  const parCompte = new Map<string, Mouvement[]>();
  for (const m of mouvements) parCompte.set(m.compteNumero, [...(parCompte.get(m.compteNumero) ?? []), m]);
  const ordre = (a: Mouvement, b: Mouvement) =>
    a.datePiece.localeCompare(b.datePiece) ||
    a.journal.localeCompare(b.journal) ||
    Number(!!a.brouillon) - Number(!!b.brouillon) ||
    a.numeroPiece.localeCompare(b.numeroPiece);
  const comptes = [...parCompte.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([numero, liste]) => {
      const report = liste.filter((m) => m.datePiece < du).reduce((t, m) => somme(t, m), ZERO);
      let courant = report.debit - report.credit;
      const lignes = liste
        .filter((m) => m.datePiece >= du)
        .sort(ordre)
        .map(({ compteNumero: _n, compteLibelle: _l, ...m }) => {
          courant += m.debit - m.credit;
          return { ...m, solde: courant };
        });
      const totalPeriode = lignes.reduce((t, l) => somme(t, l), ZERO);
      return { numero, libelle: liste[0].compteLibelle, report, lignes, totalPeriode, soldeFinal: solde(somme(report, totalPeriode)) };
    });
  return { comptes, totalPeriode: comptes.reduce((t, c) => somme(t, c.totalPeriode), ZERO) };
}

/** Total d'une racine du grand livre (R1g, D133) : report, mouvements de la période et solde, tous comptes de la racine confondus. */
export function totalRacine(comptes: readonly CompteGrandLivre[]): {
  report: Montants;
  totalPeriode: Montants;
  soldeFinal: { debiteur: number; crediteur: number };
} {
  const report = comptes.reduce((t, c) => somme(t, c.report), ZERO);
  const totalPeriode = comptes.reduce((t, c) => somme(t, c.totalPeriode), ZERO);
  return { report, totalPeriode, soldeFinal: solde(somme(report, totalPeriode)) };
}

// ───────────────────────────── journal ─────────────────────────────

export interface PieceJournal {
  /** Identifiant de la pièce : deux brouillons portent le même numéro affiché. */
  id: string;
  journal: string;
  numero: string;
  datePiece: string;
  libelle: string;
  lignes: { compteNumero: string; compteLibelle: string; libelle: string | null; debit: number; credit: number }[];
  /** Brouillon (édition provisoire, D128) : placé après les pièces validées de son journal, par date. */
  brouillon?: boolean;
}

export interface Journal {
  pieces: (PieceJournal & { total: Montants })[];
  /** Totaux par code de journal, puis général. */
  parJournal: { journal: string; pieces: number; total: Montants }[];
  total: Montants;
  equilibre: boolean;
}

/**
 * Journal de la période : pièces par journal puis par numéro, les brouillons (édition provisoire) ensuite, par date ; totalisées. Un
 * journal équilibré a autant de débit que de crédit.
 */
export function journal(pieces: readonly PieceJournal[]): Journal {
  const triees = [...pieces]
    .sort(
      (a, b) =>
        a.journal.localeCompare(b.journal) ||
        Number(!!a.brouillon) - Number(!!b.brouillon) ||
        (a.brouillon ? a.datePiece.localeCompare(b.datePiece) : a.numero.localeCompare(b.numero)),
    )
    .map((p) => ({ ...p, total: p.lignes.reduce((t, l) => somme(t, l), ZERO) }));
  const codes = [...new Set(triees.map((p) => p.journal))];
  const parJournal = codes.map((code) => {
    const liste = triees.filter((p) => p.journal === code);
    return { journal: code, pieces: liste.length, total: liste.reduce((t, p) => somme(t, p.total), ZERO) };
  });
  const total = parJournal.reduce((t, j) => somme(t, j.total), ZERO);
  return { pieces: triees, parJournal, total, equilibre: total.debit === total.credit && triees.every((p) => p.total.debit === p.total.credit) };
}

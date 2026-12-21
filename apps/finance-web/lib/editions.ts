import { api } from '@investally/ui/lib/api';

/** Droits des éditions (R1d, valeurs par défaut à confirmer) : consultation par les huit rôles, export par trois. */
export const DROIT_EDITIONS = 'finance.report.read';
export const DROIT_EXPORTER = 'finance.report.export';

export type NomEdition = 'balance' | 'grand-livre' | 'journal';
export const EDITIONS: readonly { value: NomEdition; label: string }[] = [
  { value: 'balance', label: 'Balance générale' },
  { value: 'grand-livre', label: 'Grand livre' },
  { value: 'journal', label: 'Journal' },
];

export interface Montants {
  debit: number;
  credit: number;
}

/** Portée de l'édition (RAF-2, D128) : provisoire ou non, et le nombre de brouillons de la période (compris, ou laissés de côté). */
export interface Portee {
  provisoire?: boolean;
  brouillons?: number;
}

/** Niveau de détail de la balance (R1g, D133, défauts à confirmer). */
export type NiveauBalance = 'comptes' | 'sous-totaux' | 'regroupee';
export const NIVEAUX: readonly { value: NiveauBalance; label: string }[] = [
  { value: 'comptes', label: 'Comptes' },
  { value: 'sous-totaux', label: 'Comptes avec sous-totaux' },
  { value: 'regroupee', label: 'Regroupée par racine' },
];
export const LONGUEURS_RACINE = ['2', '3', '4'] as const;

export interface Balance extends Portee {
  /** `genre` absent : un compte ; « sous-total » (classe ou racine à deux chiffres) ; « regroupement » (balance regroupée). */
  lignes: {
    numero: string;
    libelle: string;
    anterieur: Montants;
    periode: Montants;
    soldeDebiteur: number;
    soldeCrediteur: number;
    genre?: 'sous-total' | 'regroupement';
  }[];
  totaux: { anterieur: Montants; periode: Montants; soldesDebiteurs: number; soldesCrediteurs: number; soldeNet: number };
  equilibree: boolean; /** Mise en forme renvoyée par l'API (R1g, D133). */
  niveau?: NiveauBalance;
  longueurRacine?: number;
  sansMouvement?: boolean;
}

export interface GrandLivre extends Portee {
  comptes: {
    numero: string;
    libelle: string;
    report: Montants;
    lignes: { datePiece: string; journal: string; numeroPiece: string; libelle: string; debit: number; credit: number; solde: number; brouillon?: boolean }[];
    totalPeriode: Montants;
    soldeFinal: { debiteur: number; crediteur: number };
  }[];
  totalPeriode: Montants;
  /** Grand livre par racine (R1g, D133) : le total de tous les comptes de la racine. */
  racine?: { racine: string; intitule: string | null; report: Montants; totalPeriode: Montants; soldeFinal: { debiteur: number; crediteur: number } };
}

export interface JournalEdition extends Portee {
  pieces: {
    id?: string;
    brouillon?: boolean;
    journal: string;
    numero: string;
    datePiece: string;
    libelle: string;
    lignes: { compteNumero: string; compteLibelle: string; libelle: string | null; debit: number; credit: number }[];
    total: Montants;
  }[];
  parJournal: { journal: string; pieces: number; total: Montants }[];
  total: Montants;
  equilibre: boolean;
}

export interface FiltreEdition {
  exercice: string;
  du: string;
  au: string;
  classe?: string;
  journal?: string;
  compteDe?: string;
  compteA?: string;
  /** Édition provisoire (D128) : les brouillons s'ajoutent aux pièces validées. Décochée par défaut. */
  provisoire?: boolean;
  /** Balance (R1g, D133) : niveau de détail, « comptes » par défaut ; longueur des racines si regroupée ; comptes sans mouvement. */
  niveau?: NiveauBalance;
  longueurRacine?: string;
  sansMouvement?: boolean;
  /** Grand livre (R1g, D133) : tous les comptes qui commencent par ces chiffres ; remplace la plage de comptes. */
  racine?: string;
}

/** Période par défaut : du début de l'exercice à aujourd'hui (ou à la fin de l'exercice s'il est passé ou à venir). */
export function periodeParDefaut(exercice: { debut: string; fin: string }, aujourdhui: string): { du: string; au: string } {
  const au = aujourdhui >= exercice.debut && aujourdhui <= exercice.fin ? aujourdhui : exercice.fin;
  return { du: exercice.debut, au };
}

/**
 * Seuls les filtres de l'édition choisie partent ; avec un format, l'adresse de l'export : la classe, le niveau de détail et les comptes
 * sans mouvement pour la balance, la racine ou sinon la plage de comptes pour le grand livre, le journal pour le journal.
 */
export function adresseEdition(dossierId: string, nom: NomEdition, f: FiltreEdition, format?: FormatExport): string {
  const q = new URLSearchParams({ exercice: f.exercice, du: f.du, au: f.au });
  if (nom === 'balance' && f.classe) q.set('classe', f.classe);
  if (nom === 'balance' && f.niveau && f.niveau !== 'comptes') q.set('niveau', f.niveau);
  if (nom === 'balance' && f.niveau === 'regroupee' && f.longueurRacine) q.set('longueurRacine', f.longueurRacine);
  if (nom === 'balance' && f.sansMouvement) q.set('sansMouvement', 'true');
  if (nom === 'grand-livre' && f.racine) q.set('racine', f.racine);
  if (nom === 'grand-livre' && !f.racine && f.compteDe) q.set('compteDe', f.compteDe);
  if (nom === 'grand-livre' && !f.racine && f.compteA) q.set('compteA', f.compteA);
  if (nom === 'journal' && f.journal) q.set('journal', f.journal);
  if (f.provisoire) q.set('provisoire', 'true');
  return `/dossiers/${encodeURIComponent(dossierId)}/editions/${nom}${format ? `/${format}` : ''}?${q.toString()}`;
}

/** Phrase sur la portée d'une édition affichée : les brouillons compris (provisoire) ou laissés de côté ; null s'il n'y en a aucun hors provisoire. */
export function phrasePortee(p: Portee): string | null {
  const n = p.brouillons ?? 0;
  const brouillons = `${n} brouillon${n > 1 ? 's' : ''}`;
  if (p.provisoire)
    return n
      ? `Édition provisoire : pièces validées et ${brouillons}, qui peuvent encore changer. Elle ne vaut pas édition comptable.`
      : 'Édition provisoire : aucun brouillon sur la période, elle ne comprend que des pièces validées.';
  return n
    ? `${brouillons} de la période ${n > 1 ? 'ne sont pas compris' : 'n’est pas compris'} : cochez « Inclure les brouillons » pour une édition provisoire.`
    : null;
}

/** Solde progressif signé → « 1 200 000 D » ou « 300 000 C » ; zéro sans côté. */
export function soldeSigne(solde: number, format: (n: number) => string): string {
  if (solde === 0) return '0';
  return `${format(Math.abs(solde))} ${solde > 0 ? 'D' : 'C'}`;
}

export const lireEdition = <T>(dossierId: string, nom: NomEdition, f: FiltreEdition): Promise<T> => api<T>(adresseEdition(dossierId, nom, f));

export type FormatExport = 'csv' | 'pdf' | 'xlsx';
/** Formats d'export (R1d-2, D112) : CSV pour tableur, PDF avec report de page, classeur Excel. */
export const FORMATS: readonly { value: FormatExport; label: string; type: string }[] = [
  { value: 'csv', label: 'CSV', type: 'text/csv;charset=utf-8' },
  { value: 'pdf', label: 'PDF', type: 'application/pdf' },
  { value: 'xlsx', label: 'Excel', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
];

/** Télécharge l'export : le serveur contrôle le droit et trace l'export ; le navigateur enregistre le fichier. */
export async function exporterEdition(dossierId: string, nom: NomEdition, f: FiltreEdition, format: FormatExport): Promise<string> {
  const blob = await api<Blob>(adresseEdition(dossierId, nom, f, format), { blob: true });
  const fichier = `finance-${nom}${f.provisoire ? '-provisoire' : ''}-${f.du}-au-${f.au}.${format}`;
  const url = URL.createObjectURL(new Blob([blob], { type: FORMATS.find((x) => x.value === format)!.type }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = fichier;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return fichier;
}

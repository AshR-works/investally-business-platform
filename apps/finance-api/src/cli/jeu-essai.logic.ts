/**
 * Jeu d'essai du RAF (D117) : un fichier CSV d'écritures, hors du dépôt, rejoué dans la pile locale à la place des écritures de
 * démonstration. Chaque pièce est saisie puis validée comme à l'écran ; la pile vérifie ensuite que la numérotation obtenue est celle
 * du fichier et que les totaux sont identiques au franc près. Format (séparateur « ; », une ligne par ligne d'écriture) :
 *   piece;date;journal;libelle;compte;debit;credit
 * Une pièce = toutes les lignes portant le même numéro ; elles ont la même date et le même journal, et la pièce est équilibrée.
 */

export interface LigneEssai {
  compte: string;
  debit: number;
  credit: number;
}

export interface PieceEssai {
  /** Numéro attendu après validation (celui du fichier). */
  numero: string;
  date: string;
  journal: string;
  libelle: string;
  lignes: LigneEssai[];
}

export interface JeuEssai {
  pieces: PieceEssai[];
  erreurs: string[];
}

const COLONNES = ['piece', 'date', 'journal', 'libelle', 'compte', 'debit', 'credit'] as const;

const dateValide = (d: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);

/** Lit le fichier ; les erreurs portent le numéro de ligne du fichier (en-tête = ligne 1). Les pièces gardent l'ordre du fichier. */
export function lireJeuEssai(texte: string): JeuEssai {
  const erreurs: string[] = [];
  const lignes = texte.replace(/^﻿/, '').split(/\r?\n/);
  const entete = (lignes[0] ?? '').split(';').map((c) => c.trim().toLowerCase());
  if (COLONNES.some((c, i) => entete[i] !== c)) return { pieces: [], erreurs: [`En-tête attendu : ${COLONNES.join(';')}`] };
  const pieces = new Map<string, PieceEssai>();
  lignes.slice(1).forEach((brute, i) => {
    const n = i + 2;
    if (!brute.trim()) return;
    const champs = brute.split(';').map((c) => c.trim());
    if (champs.length !== COLONNES.length) return void erreurs.push(`Ligne ${n} : ${COLONNES.length} colonnes attendues.`);
    const [numero, date, journal, libelle, compte, debitTexte, creditTexte] = champs as [string, string, string, string, string, string, string];
    const montant = (t: string): number | null => (/^\d{1,15}$/.test(t || '0') ? Number(t || '0') : null);
    const debit = montant(debitTexte);
    const credit = montant(creditTexte);
    if (!numero) erreurs.push(`Ligne ${n} : numéro de pièce manquant.`);
    if (!dateValide(date)) erreurs.push(`Ligne ${n} : date invalide (AAAA-MM-JJ).`);
    if (!journal) erreurs.push(`Ligne ${n} : journal manquant.`);
    if (!/^\d+$/.test(compte)) erreurs.push(`Ligne ${n} : compte invalide.`);
    if (debit === null || credit === null) erreurs.push(`Ligne ${n} : montant invalide (francs entiers).`);
    else if (debit > 0 === credit > 0) erreurs.push(`Ligne ${n} : un débit ou un crédit, pas les deux ni aucun.`);
    const piece = pieces.get(numero) ?? { numero, date, journal, libelle, lignes: [] };
    if (piece.date !== date || piece.journal !== journal) erreurs.push(`Ligne ${n} : la pièce ${numero} change de date ou de journal.`);
    piece.lignes.push({ compte, debit: debit ?? 0, credit: credit ?? 0 });
    pieces.set(numero, piece);
  });
  for (const p of pieces.values()) {
    const d = p.lignes.reduce((s, l) => s + l.debit, 0);
    const c = p.lignes.reduce((s, l) => s + l.credit, 0);
    if (p.lignes.length < 2) erreurs.push(`Pièce ${p.numero} : au moins deux lignes.`);
    if (d !== c) erreurs.push(`Pièce ${p.numero} : déséquilibrée (débit ${d}, crédit ${c}).`);
  }
  if (!pieces.size && !erreurs.length) erreurs.push('Aucune écriture dans le fichier.');
  return { pieces: [...pieces.values()], erreurs };
}

/** Comptes et journaux du fichier absents du dossier : rien n'est rejoué s'il en manque (le plan du RAF fait foi, D116). */
export function manquesDuDossier(pieces: readonly PieceEssai[], comptes: ReadonlySet<string>, journaux: ReadonlySet<string>): string[] {
  const c = new Set(pieces.flatMap((p) => p.lignes.map((l) => l.compte)).filter((x) => !comptes.has(x)));
  const j = new Set(pieces.map((p) => p.journal).filter((x) => !journaux.has(x)));
  return [...[...c].sort().map((x) => `compte ${x} absent du plan`), ...[...j].sort().map((x) => `journal ${x} absent`)];
}

export interface BilanJeuEssai {
  dejaPresentes: number;
  validees: number;
  total: number;
  /** Pièces dont le numéro obtenu diffère du fichier : « attendu → obtenu ». */
  ecartsDeNumero: string[];
}

export const totalDebit = (pieces: readonly PieceEssai[]): number => pieces.reduce((s, p) => s + p.lignes.reduce((t, l) => t + l.debit, 0), 0);

const francs = (n: number): string => n.toLocaleString('fr-FR').replace(/ | /g, ' ');

export function lignesDuBilanJeuEssai(b: BilanJeuEssai): string[] {
  if (b.dejaPresentes) return [`ℹ Jeu d'essai : le dossier a déjà ${b.dejaPresentes} pièce(s), rien n'est ajouté.`];
  const lignes = [`✔ Jeu d'essai du RAF : ${b.validees} pièce(s) saisies et validées, ${francs(b.total)} F au débit comme au crédit.`];
  if (b.ecartsDeNumero.length) lignes.push(`⚠ Numérotation différente du fichier : ${b.ecartsDeNumero.join(', ')}.`);
  else lignes.push('✔ Numéros de pièce identiques au fichier.');
  return lignes;
}

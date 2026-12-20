/**
 * Saisie rapide d'une pièce (R1f-1, D114, valeurs par défaut D123) : compte cherché par numéro ou libellé, calculs dans les montants,
 * solde automatique avec « = », duplication d'une pièce et base hors taxe retrouvée depuis un montant toutes taxes comprises.
 * Fonctions pures : l'écran les appelle, l'API contrôle de nouveau tout ce qui est enregistré.
 */
import { bilan, type Journal, journauxDeSaisie, type LigneSaisie, type PieceDetail, type Saisie } from './ecritures';
import { estUnCalcul, evaluerMontant } from './montant-saisi';
import { TAUX_MAX, tauxEnDixMilliemes } from './taxes';

export interface CompteChoisissable {
  id: string;
  numero: string;
  libelle: string;
}

/** Nombre de comptes proposés à la fois sous le champ de recherche. */
export const PROPOSITIONS_MAX = 30;

/** Minuscules sans accents : « Échéance » et « echeance » se retrouvent. */
export const normaliser = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Texte affiché pour un compte choisi : « 571000 — Caisse ». */
export const libelleDuCompte = (c: CompteChoisissable): string => `${c.numero} — ${c.libelle}`;

/**
 * Comptes proposés pour un texte tapé : des chiffres cherchent le début du numéro (« 57 » → 571000, 572000…) ; des mots cherchent dans
 * le libellé, chaque mot devant y figurer (« banq clien » → « Banque – Compte espèces de la clientèle »). Rangés par numéro.
 */
export function filtrerComptes<T extends CompteChoisissable>(comptes: readonly T[], texte: string, max = PROPOSITIONS_MAX): T[] {
  const q = normaliser(texte.replace(/\s+—.*$/, ''));
  const tries = [...comptes].sort((a, b) => a.numero.localeCompare(b.numero));
  if (!q) return tries.slice(0, max);
  if (/^\d+$/.test(q)) return tries.filter((c) => c.numero.startsWith(q)).slice(0, max);
  const mots = q.split(/\s+/);
  return tries.filter((c) => mots.every((m) => normaliser(`${c.numero} ${c.libelle}`).includes(m))).slice(0, max);
}

/** Compte désigné sans ambiguïté par le texte : son numéro exact, son libellé affiché, ou une seule proposition possible. */
export function compteDesigne<T extends CompteChoisissable>(comptes: readonly T[], texte: string): T | null {
  const q = texte.trim();
  if (!q) return null;
  const exact = comptes.find((c) => c.numero === q || libelleDuCompte(c) === q);
  if (exact) return exact;
  const proposes = filtrerComptes(comptes, q, 2);
  return proposes.length === 1 ? proposes[0] : null;
}

/**
 * Montant tapé dans une case débit ou crédit, lu à la sortie du champ : un calcul est remplacé par son résultat au franc, un nombre simple
 * reste tel quel. Erreur expliquée si le calcul est illisible ; le texte est alors gardé pour que l'utilisateur le corrige.
 */
export function montantSaisi(texte: string): { texte: string; erreur: string | null } {
  if (!estUnCalcul(texte)) return { texte, erreur: null };
  const r = evaluerMontant(texte);
  return r.ok ? { texte: String(r.valeur), erreur: null } : { texte, erreur: r.erreur };
}

/**
 * « = » tapé dans une case vide : le montant qui équilibre la pièce de ce côté, calculé sur les autres lignes. `null` si rien ne manque de
 * ce côté (la pièce est équilibrée, ou c'est l'autre colonne qu'il faut compléter) ou si un montant est illisible.
 */
export function soldePour(lignes: readonly LigneSaisie[], index: number, cote: 'debit' | 'credit'): string | null {
  const autres = lignes.map((l, k) => (k === index ? { ...l, debit: '', credit: '' } : l));
  const b = bilan(autres);
  if (b.illisibles.length) return null;
  const manque = cote === 'debit' ? b.credit - b.debit : b.debit - b.credit;
  return manque > 0 ? String(manque) : null;
}

/**
 * Nouvelle pièce copiée d'une pièce existante (D114) : même journal s'il est encore ouvert à la saisie, même libellé et mêmes lignes, taxes
 * comprises (leur taux sera celui en vigueur à la nouvelle date) ; date du jour, sans justificatif ni numéro. Rien n'est enregistré avant
 * « Enregistrer le brouillon ».
 */
export function saisieDupliquee(piece: PieceDetail, journaux: readonly Journal[], aujourdhui: string): Saisie {
  const ouverts = journauxDeSaisie(journaux);
  return {
    journalId: ouverts.some((j) => j.id === piece.journal.id) ? piece.journal.id : (ouverts[0]?.id ?? ''),
    datePiece: aujourdhui,
    libelle: piece.libelle,
    referenceJustificatif: '',
    dateJustificatif: '',
    lignes: piece.lignes.map((l) => ({
      compteId: l.compteId,
      libelle: l.libelle ?? '',
      debit: l.debit ? String(l.debit) : '',
      credit: l.credit ? String(l.credit) : '',
      ...(l.taxe ? { taxe: { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base, code: l.taxe.code, taux: l.taxe.taux } } : {}),
    })),
  };
}

/** Une pièce se duplique si l'on peut saisir ; une contrepassation ne se duplique pas (elle se crée depuis la pièce d'origine). */
export const duplicable = (piece: PieceDetail | null, peutSaisir: boolean): boolean => !!piece && peutSaisir && !piece.pieceContrepassee;

/**
 * Base hors taxe d'un montant toutes taxes comprises (assistant de taxe, D114) : TTC ÷ (1 + taux), arrondie au franc, la moitié vers le
 * haut. La taxe est ensuite calculée sur cette base, comme toujours (T7) ; base + taxe peut donc s'écarter du TTC d'un franc.
 */
export function baseDepuisTtc(ttc: number, taux: string): number | null {
  const t = tauxEnDixMilliemes(taux);
  if (t === null || !Number.isSafeInteger(ttc) || ttc <= 0) return null;
  const d = BigInt(TAUX_MAX);
  const diviseur = d + BigInt(t);
  return Number((2n * BigInt(ttc) * d + diviseur) / (2n * diviseur));
}

/** Événement envoyé par la touche F2 quand l'écran des écritures est déjà ouvert : il ouvre une nouvelle pièce. */
export const EVENEMENT_NOUVELLE_PIECE = 'finance:nouvelle-piece';

/** Adresse qui ouvre une nouvelle pièce à l'arrivée sur l'écran des écritures (F2 depuis un autre écran). */
export const demandeNouvellePiece = (recherche: string): boolean => new URLSearchParams(recherche).get('nouvelle') === '1';

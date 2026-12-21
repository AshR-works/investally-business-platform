/**
 * Modèles d'écritures (D130, option B ; valeurs par défaut D131). Fonctions pures. Un modèle pré-remplit un brouillon : il n'est jamais
 * une écriture. La base tient les mêmes règles (garanties M1 à M5) ; ce contrôle donne des messages lisibles avant l'écriture.
 */

export type Sens = 'D' | 'C';

export const NOM_MAX = 100;
export const LIBELLE_MAX = 300;
export const LIGNES_MAX = 50;
/** Plus grand montant accepté, en francs : celui de la saisie (quatorze chiffres). */
export const MONTANT_MAX = 99_999_999_999_999;

/** Ligne saisie : compte et code de taxe donnés par leur identifiant ; montant et base en francs entiers. */
export interface SaisieLigne {
  compteId: string;
  libelle?: string | null;
  sens: string;
  montant?: number | null;
  codeTaxeId?: string | null;
  base?: number | null;
}

export interface SaisieModele {
  nom: string;
  journalId: string;
  libelle: string;
  lignes: readonly SaisieLigne[];
}

/** Référentiel de la société : seuls ses éléments sont acceptés (M1). */
export interface Referentiel {
  journaux: ReadonlyMap<string, { code: string; actif: boolean; type: string }>;
  comptes: ReadonlyMap<string, { numero: string; actif: boolean; collectif: boolean }>;
  codesTaxe: ReadonlyMap<string, { code: string; actif: boolean }>;
}

export interface LigneControlee {
  rang: number;
  compteId: string;
  libelle: string | null;
  sens: Sens;
  montant: number | null;
  codeTaxeId: string | null;
  base: number | null;
}

export interface ModeleControle {
  nom: string;
  journalId: string;
  libelle: string;
  lignes: LigneControlee[];
}

export type Refus = { ok: false; erreurs: string[] };

const texte = (t: string | null | undefined): string => (t ?? '').trim();
const francs = (n: unknown): boolean => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n <= MONTANT_MAX;
const nomCle = (nom: string): string => nom.toLocaleLowerCase('fr');

/**
 * Contrôle d'un modèle à créer ou à modifier. `autresNoms` : noms des autres modèles de la société (un nom est unique sans tenir compte
 * de la casse, M2). Un modèle a au moins deux lignes ; si toutes ses lignes ont un montant fixe et qu'aucune ne porte de taxe, il est
 * équilibré. Le journal, les comptes et les codes de taxe sont ceux de la société et sont actifs ; pas de journal d'à-nouveaux ni de
 * compte collectif (comme la saisie).
 */
export function controlerModele(saisie: SaisieModele, ref: Referentiel, autresNoms: readonly string[]): { ok: true; modele: ModeleControle } | Refus {
  const erreurs: string[] = [];
  const nom = texte(saisie.nom);
  if (!nom) erreurs.push('Le nom du modèle est obligatoire.');
  else if (nom.length > NOM_MAX) erreurs.push(`Le nom compte ${NOM_MAX} caractères au plus.`);
  else if (autresNoms.some((n) => nomCle(n) === nomCle(nom))) erreurs.push(`Un modèle « ${nom} » existe déjà dans cette société.`);

  const journal = ref.journaux.get(saisie.journalId);
  if (!journal) erreurs.push('Journal introuvable dans cette société.');
  else if (!journal.actif) erreurs.push(`Le journal ${journal.code} est inactif.`);
  else if (journal.type === 'A_NOUVEAUX') erreurs.push(`Le journal ${journal.code} est réservé aux à-nouveaux.`);

  const libelle = texte(saisie.libelle);
  if (!libelle) erreurs.push('Le libellé de la pièce est obligatoire.');
  else if (libelle.length > LIBELLE_MAX) erreurs.push(`Le libellé compte ${LIBELLE_MAX} caractères au plus.`);

  const lignes = saisie.lignes ?? [];
  if (lignes.length < 2) erreurs.push('Un modèle compte au moins deux lignes.');
  if (lignes.length > LIGNES_MAX) erreurs.push(`Un modèle compte ${LIGNES_MAX} lignes au plus.`);

  const controlees: LigneControlee[] = [];
  lignes.slice(0, LIGNES_MAX).forEach((l, i) => {
    const n = i + 1;
    const compte = ref.comptes.get(l.compteId);
    if (!compte) erreurs.push(`Ligne ${n} : compte introuvable dans cette société.`);
    else if (!compte.actif) erreurs.push(`Ligne ${n} : le compte ${compte.numero} est inactif.`);
    else if (compte.collectif) erreurs.push(`Ligne ${n} : le compte ${compte.numero} est collectif.`);
    if (l.sens !== 'D' && l.sens !== 'C') erreurs.push(`Ligne ${n} : sens attendu, débit (D) ou crédit (C).`);
    const libelleLigne = texte(l.libelle);
    if (libelleLigne.length > LIBELLE_MAX) erreurs.push(`Ligne ${n} : le libellé compte ${LIBELLE_MAX} caractères au plus.`);
    const avecMontant = l.montant !== undefined && l.montant !== null;
    if (avecMontant && !francs(l.montant)) erreurs.push(`Ligne ${n} : montant en francs entiers, plus grand que zéro, ou vide (à saisir).`);
    const codeTaxeId = l.codeTaxeId || null;
    const avecBase = l.base !== undefined && l.base !== null;
    if (codeTaxeId) {
      const code = ref.codesTaxe.get(codeTaxeId);
      if (!code) erreurs.push(`Ligne ${n} : code de taxe introuvable dans cette société.`);
      else if (!code.actif) erreurs.push(`Ligne ${n} : le code de taxe ${code.code} est désactivé.`);
      if (!avecBase || !francs(l.base)) erreurs.push(`Ligne ${n} : une ligne de taxe a une base hors taxe fixe, en francs entiers.`);
      if (avecMontant) erreurs.push(`Ligne ${n} : le montant d’une ligne de taxe est calculé au taux en vigueur à la date de la pièce ; laissez-le vide.`);
    } else if (avecBase) erreurs.push(`Ligne ${n} : une base hors taxe demande un code de taxe.`);
    controlees.push({
      rang: n,
      compteId: l.compteId,
      libelle: libelleLigne || null,
      sens: l.sens as Sens,
      montant: avecMontant ? (l.montant as number) : null,
      codeTaxeId,
      base: codeTaxeId && avecBase ? (l.base as number) : null,
    });
  });

  if (!erreurs.length && controlees.every((l) => l.montant !== null && l.codeTaxeId === null)) {
    const total = (s: Sens) => controlees.filter((l) => l.sens === s).reduce((t, l) => t + (l.montant as number), 0);
    if (total('D') !== total('C'))
      erreurs.push('Toutes les lignes ont un montant fixe : le modèle doit être équilibré (total des débits égal au total des crédits).');
  }
  if (erreurs.length) return { ok: false, erreurs };
  return { ok: true, modele: { nom, journalId: saisie.journalId, libelle, lignes: controlees } };
}

/** Désactiver un modèle actif ou réactiver un modèle inactif ; sinon le refus (conflit). */
export function controlerEtat(actuel: boolean, demande: boolean): string | null {
  if (actuel === demande) return demande ? 'Ce modèle est déjà actif.' : 'Ce modèle est déjà désactivé.';
  return null;
}

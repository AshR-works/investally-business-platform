import { ApiError, api } from '@investally/ui/lib/api';
import { type Journal, journauxDeSaisie, lireMontant, type Saisie } from './ecritures';
import { type CodeTaxe, montantTaxe } from './taxes';

/** Modèles d'écritures (D130, option B ; défauts D131) : tenus par le RAF et le comptable, lus par ceux qui saisissent. */
export const DROIT_TENIR_MODELES = 'finance.templates.manage';
export const DROIT_UTILISER_MODELES = 'finance.entry.create';
export const LIGNES_MAX = 50;

export type Sens = 'D' | 'C';

export interface LigneModele {
  rang: number;
  compte: { id: string; numero: string; libelle: string };
  libelle: string | null;
  sens: Sens;
  montant: number | null;
  codeTaxe: { id: string; code: string } | null;
  base: number | null;
}

export interface ModeleEcriture {
  id: string;
  nom: string;
  journal: { id: string; code: string; libelle: string };
  libelle: string;
  actif: boolean;
  version: number;
  lignes: LigneModele[];
}

/** Corps envoyé à l'API : montants et bases en francs entiers, `null` pour « à saisir ». */
export interface CorpsModele {
  nom: string;
  journalId: string;
  libelle: string;
  lignes: { compteId: string; libelle: string | null; sens: Sens; montant: number | null; codeTaxeId: string | null; base: number | null }[];
}

const d = (id: string) => `/dossiers/${encodeURIComponent(id)}/modeles`;

export const lireModeles = (dossierId: string, inactifs = false): Promise<ModeleEcriture[]> =>
  api<ModeleEcriture[]>(`${d(dossierId)}${inactifs ? '?inactifs=true' : ''}`);
export const creerModele = (dossierId: string, corps: CorpsModele): Promise<ModeleEcriture> =>
  api<ModeleEcriture>(d(dossierId), { method: 'POST', body: corps });
export const modifierModele = (dossierId: string, id: string, version: number, corps: CorpsModele): Promise<ModeleEcriture> =>
  api<ModeleEcriture>(`${d(dossierId)}/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...corps, version } });
export const changerEtatModele = (dossierId: string, id: string, version: number, actif: boolean): Promise<ModeleEcriture> =>
  api<ModeleEcriture>(`${d(dossierId)}/${encodeURIComponent(id)}/etat`, { method: 'PUT', body: { actif, version } });

/** Message d'une erreur de l'API : refus lisible du serveur (400, 403, 404, 409) ou message par défaut. */
export const messageModele = (error: unknown, defaut: string): string =>
  error instanceof ApiError && [400, 403, 404, 409].includes(error.status) && error.message ? error.message : defaut;

// ---------------------------------------------------------------- formulaire de tenue

export interface LigneFormulaire {
  compteId: string;
  libelle: string;
  sens: Sens;
  /** Texte saisi ; vide = montant à saisir dans la pièce. */
  montant: string;
  /** Code de taxe choisi ; vide = ligne ordinaire. */
  codeTaxeId: string;
  base: string;
}

export interface Formulaire {
  nom: string;
  journalId: string;
  libelle: string;
  lignes: LigneFormulaire[];
}

export const ligneVide = (sens: Sens = 'D'): LigneFormulaire => ({ compteId: '', libelle: '', sens, montant: '', codeTaxeId: '', base: '' });

/** Nouveau modèle : premier journal de saisie, une ligne au débit et une au crédit. */
export const formulaireVide = (journaux: readonly Journal[]): Formulaire => ({
  nom: '',
  journalId: journauxDeSaisie(journaux)[0]?.id ?? '',
  libelle: '',
  lignes: [ligneVide('D'), ligneVide('C')],
});

export const formulaireDepuis = (m: ModeleEcriture): Formulaire => ({
  nom: m.nom,
  journalId: m.journal.id,
  libelle: m.libelle,
  lignes: m.lignes.map((l) => ({
    compteId: l.compte.id,
    libelle: l.libelle ?? '',
    sens: l.sens,
    montant: l.montant === null ? '' : String(l.montant),
    codeTaxeId: l.codeTaxe?.id ?? '',
    base: l.base === null ? '' : String(l.base),
  })),
});

/**
 * Corps à envoyer, ou les erreurs repérées avant l'envoi (le serveur contrôle tout à nouveau). Un montant vide est « à saisir » ; une
 * ligne de taxe a une base et pas de montant (calculé au taux en vigueur à la date de la pièce).
 */
export function corpsModele(f: Formulaire): { ok: true; corps: CorpsModele } | { ok: false; erreurs: string[] } {
  const erreurs: string[] = [];
  if (!f.nom.trim()) erreurs.push('Le nom du modèle est obligatoire.');
  if (!f.journalId) erreurs.push('Choisissez le journal.');
  if (!f.libelle.trim()) erreurs.push('Le libellé de la pièce est obligatoire.');
  if (f.lignes.length < 2) erreurs.push('Un modèle compte au moins deux lignes.');
  const lignes = f.lignes.map((l, i) => {
    const n = i + 1;
    if (!l.compteId) erreurs.push(`Ligne ${n} : choisissez le compte.`);
    const taxe = l.codeTaxeId !== '';
    const montant = taxe || l.montant.trim() === '' ? null : lireMontant(l.montant);
    if (!taxe && l.montant.trim() !== '' && !montant) erreurs.push(`Ligne ${n} : montant en francs entiers, plus grand que zéro, ou vide (à saisir).`);
    const base = taxe ? lireMontant(l.base) : null;
    if (taxe && !base) erreurs.push(`Ligne ${n} : la ligne de taxe demande une base hors taxe en francs entiers.`);
    return {
      compteId: l.compteId,
      libelle: l.libelle.trim() || null,
      sens: l.sens,
      montant: montant || null,
      codeTaxeId: taxe ? l.codeTaxeId : null,
      base: base || null,
    };
  });
  if (erreurs.length) return { ok: false, erreurs };
  return { ok: true, corps: { nom: f.nom.trim(), journalId: f.journalId, libelle: f.libelle.trim(), lignes } };
}

/** « 3 lignes, dont 1 à saisir et 1 de taxe ». */
export function resumeLignes(m: ModeleEcriture): string {
  const n = m.lignes.length;
  const aSaisir = m.lignes.filter((l) => l.montant === null && l.codeTaxe === null).length;
  const taxes = m.lignes.filter((l) => l.codeTaxe !== null).length;
  const details = [...(aSaisir ? [`${aSaisir} à saisir`] : []), ...(taxes ? [`${taxes} de taxe`] : [])];
  return `${n} ligne${n > 1 ? 's' : ''}${details.length ? `, dont ${details.join(' et ')}` : ''}`;
}

// ---------------------------------------------------------------- utilisation dans la saisie

/**
 * Brouillon de départ préparé depuis un modèle (rien n'est enregistré). Date du jour ; le journal du modèle s'il est encore ouvert à
 * la saisie, sinon le premier journal de saisie ; les montants fixes repris ; une ligne de taxe reçoit sa base et le montant calculé au
 * taux en vigueur à la date du jour (`codes` lus à cette date). Les remarques disent ce qui demande l'attention de la personne.
 */
export function saisieDepuisModele(
  m: ModeleEcriture,
  journaux: readonly Journal[],
  codes: readonly CodeTaxe[],
  aujourdhui: string,
): { saisie: Saisie; remarques: string[] } {
  const remarques: string[] = [];
  const ouverts = journauxDeSaisie(journaux);
  const journalOuvert = ouverts.some((j) => j.id === m.journal.id);
  if (!journalOuvert) remarques.push(`Le journal ${m.journal.code} du modèle n’est plus ouvert à la saisie : choisissez le journal.`);
  const parCode = new Map(codes.map((c) => [c.id, c]));
  const lignes = m.lignes.map((l, i) => {
    const cote = (montant: number | null) => {
      const texte = montant === null ? '' : String(montant);
      return l.sens === 'D' ? { debit: texte, credit: '' } : { debit: '', credit: texte };
    };
    if (l.codeTaxe && l.base !== null) {
      const code = parCode.get(l.codeTaxe.id);
      const taux = code?.tauxEnVigueur ?? null;
      const montant = taux === null ? null : montantTaxe(l.base, taux);
      if (taux === null) remarques.push(`Ligne ${i + 1} : aucun taux du code ${l.codeTaxe.code} n’est valable aujourd’hui ; saisissez le montant de la taxe.`);
      return {
        compteId: l.compte.id,
        libelle: l.libelle ?? '',
        ...cote(montant),
        taxe: { codeTaxeId: l.codeTaxe.id, base: l.base, code: l.codeTaxe.code, taux: taux ?? '' },
      };
    }
    return { compteId: l.compte.id, libelle: l.libelle ?? '', ...cote(l.montant) };
  });
  const aSaisir = m.lignes.filter((l) => l.montant === null && l.codeTaxe === null).length;
  if (aSaisir) remarques.push(`${aSaisir} montant${aSaisir > 1 ? 's' : ''} à saisir ; « = » dans une case pose le solde.`);
  return {
    saisie: {
      journalId: journalOuvert ? m.journal.id : (ouverts[0]?.id ?? ''),
      datePiece: aujourdhui,
      libelle: m.libelle,
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes,
    },
    remarques,
  };
}

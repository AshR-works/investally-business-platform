import { api } from '@investally/ui/lib/api';

/** Droit de gérer les sociétés du groupe et les habilitations : administrateur des comptes et compte de secours (G-a, G-b, D127). */
export const DROIT_SOCIETES = 'finance.companies.manage';

/** Champs de la fiche d'identité, dans l'ordre d'affichage, avec leur longueur maximale (celle de la base). */
export const CHAMPS_IDENTITE = [
  { cle: 'raisonSociale', libelle: 'Raison sociale', max: 200, obligatoire: true },
  { cle: 'sigle', libelle: 'Sigle', max: 20 },
  { cle: 'formeJuridique', libelle: 'Forme juridique', max: 60, aide: 'SA, SARL, SAS, association…' },
  { cle: 'identifiantFiscal', libelle: 'NIU', max: 40, aide: 'Numéro d’identifiant unique de l’administration fiscale' },
  { cle: 'rccm', libelle: 'RCCM', max: 60, aide: 'Registre du commerce et du crédit mobilier' },
  { cle: 'activite', libelle: 'Activité', max: 200 },
  { cle: 'regimeFiscal', libelle: 'Régime fiscal', max: 60, aide: 'Réel, simplifié…' },
] as const;

export type ChampIdentite = (typeof CHAMPS_IDENTITE)[number]['cle'];
export type Identite = Record<ChampIdentite, string>;

export interface Societe extends Record<ChampIdentite, string | null> {
  id: string;
  raisonSociale: string;
  societeMereId: string | null;
  societeMere: string | null;
  devise: string;
  creeLe: string;
}

export interface Copie {
  comptes: number;
  journaux: number;
  codesTaxe: number;
  versionsTaxe: number;
  modeles: number;
}

export type Portee = 'GROUPE' | 'SOCIETE';

export interface Habilitation {
  id: string;
  personneId: string;
  personneNom: string | null;
  portee: Portee;
  dossierId: string | null;
  raisonSociale: string | null;
  accordeeLe: string;
  retireeLe: string | null;
}

export interface Personne {
  id: string;
  nom: string;
  email: string;
  statut: string;
}

/** Fiche vide, ou celle d'une société (les champs non renseignés deviennent des chaînes vides pour le formulaire). */
export const ficheDe = (societe?: Societe): Identite => Object.fromEntries(CHAMPS_IDENTITE.map(({ cle }) => [cle, societe?.[cle] ?? ''])) as Identite;

/** Contrôle avant l'envoi (le serveur refait tout) : raison sociale obligatoire, longueurs ; espaces retirés aux extrémités. */
export function controlerIdentite(fiche: Identite): { ok: true; corps: Identite } | { ok: false; erreurs: string[] } {
  const corps = Object.fromEntries(CHAMPS_IDENTITE.map(({ cle }) => [cle, fiche[cle].trim()])) as Identite;
  const erreurs: string[] = [];
  if (corps.raisonSociale.length < 2) erreurs.push('La raison sociale est obligatoire (2 caractères au moins).');
  for (const { cle, libelle, max } of CHAMPS_IDENTITE) if (corps[cle].length > max) erreurs.push(`${libelle} : ${max} caractères au plus.`);
  return erreurs.length ? { ok: false, erreurs } : { ok: true, corps };
}

/** Dates du premier exercice : les deux ou aucune (celles de la société copiée), la fin après le début. */
export function controlerExercice(debut: string, fin: string): string | null {
  if (!debut && !fin) return null;
  if (!debut || !fin) return 'Donnez les deux dates de l’exercice, ou laissez-les vides pour reprendre celles de la société copiée.';
  if (fin <= debut) return 'La fin de l’exercice doit suivre son début.';
  return null;
}

export const rattachement = (s: Societe): string => (s.societeMereId === null ? 'Tête de groupe' : `Rattachée à ${s.societeMere ?? '—'}`);

export const porteeLisible = (h: Habilitation): string => (h.portee === 'GROUPE' ? 'Tout le groupe' : (h.raisonSociale ?? '—'));

export const jourLisible = (iso: string): string => new Date(iso).toLocaleDateString('fr-FR');

/** Résumé de la copie annoncé après la création. */
export const resumeCopie = (c: Copie): string => {
  const parties = [
    `${c.comptes} compte${c.comptes > 1 ? 's' : ''}`,
    `${c.journaux} journa${c.journaux > 1 ? 'ux' : 'l'}`,
    `${c.codesTaxe} code${c.codesTaxe > 1 ? 's' : ''} de taxe`,
    ...(c.modeles ? [`${c.modeles} modèle${c.modeles > 1 ? 's' : ''} d’écriture`] : []),
  ];
  return `${parties.slice(0, -1).join(', ')} et ${parties[parties.length - 1]} copiés`;
};

export const lireSocietes = (): Promise<Societe[]> => api<Societe[]>('/societes');

export const creerSociete = (
  corps: Identite & { societeMereId: string; sourceId?: string; debut?: string; fin?: string },
): Promise<Societe & { copie: Copie }> => api<Societe & { copie: Copie }>('/societes', { method: 'POST', body: corps });

export const modifierIdentite = (id: string, corps: Identite): Promise<Societe> =>
  api<Societe>(`/societes/${encodeURIComponent(id)}/identite`, { method: 'PUT', body: corps });

export const lireHabilitations = (): Promise<{ habilitations: Habilitation[]; nomsDisponibles: boolean }> =>
  api<{ habilitations: Habilitation[]; nomsDisponibles: boolean }>('/habilitations');

export const rechercherPersonnes = (texte: string): Promise<Personne[]> => api<Personne[]>(`/habilitations/personnes?recherche=${encodeURIComponent(texte)}`);

export const accorderHabilitation = (corps: { personneId: string; portee: Portee; dossierId?: string }): Promise<Habilitation> =>
  api<Habilitation>('/habilitations', { method: 'POST', body: corps });

export const retirerHabilitation = (id: string): Promise<Habilitation> =>
  api<Habilitation>(`/habilitations/${encodeURIComponent(id)}/retrait`, { method: 'POST' });

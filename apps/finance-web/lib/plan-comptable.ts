import { api } from '@investally/ui/lib/api';

/** Droit de consultation du plan de comptes (R1b-1, D109). */
export const DROIT_PLAN = 'finance.accounts.read';

export interface Dossier {
  id: string;
  raisonSociale: string;
  devise: string;
  longueurComptes: number;
}

export interface Compte {
  id: string;
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
  actif: boolean;
}

/** Les neuf classes du SYSCOHADA révisé, pour le filtre (le premier chiffre du numéro). */
export const CLASSES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Toutes' },
  { value: '1', label: '1 Ressources durables' },
  { value: '2', label: '2 Actif immobilisé' },
  { value: '3', label: '3 Stocks' },
  { value: '4', label: '4 Tiers' },
  { value: '5', label: '5 Trésorerie' },
  { value: '6', label: '6 Charges' },
  { value: '7', label: '7 Produits' },
  { value: '8', label: '8 Autres charges et produits' },
  { value: '9', label: '9 Analytique' },
];

/**
 * Le plan chargé est provisoire (D109, D110) : ni complété par le responsable des affaires financières, ni validé par l'expert-comptable.
 * Chaque consultation le rappelle, jusqu'à l'import du plan validé (pièce P1). Le texte ne nomme pas la source : elle peut changer d'ici là.
 */
export const AVERTISSEMENT_PROVISOIRE =
  'Plan de comptes provisoire : il n’est pas encore complété par le responsable des affaires financières ni validé par l’expert-comptable. Des numéros et des libellés peuvent encore changer.';

export const ouiNon = (valeur: boolean): string => (valeur ? 'Oui' : 'Non');

export const lireDossiers = (): Promise<Dossier[]> => api<Dossier[]>('/dossiers');

/** Adresse de la liste des comptes d'un dossier, avec ses filtres (classe 1 à 9, recherche sur le numéro ou le libellé). */
export function adresseComptes(dossierId: string, filtre: { classe?: string; recherche?: string }): string {
  const params = new URLSearchParams();
  if (filtre.classe) params.set('classe', filtre.classe);
  if (filtre.recherche) params.set('recherche', filtre.recherche);
  const query = params.toString();
  return `/dossiers/${encodeURIComponent(dossierId)}/comptes${query ? `?${query}` : ''}`;
}

export const lireComptes = (dossierId: string, filtre: { classe?: string; recherche?: string }): Promise<Compte[]> =>
  api<Compte[]>(adresseComptes(dossierId, filtre));

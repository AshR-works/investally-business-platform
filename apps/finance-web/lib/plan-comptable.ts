import { api } from '@investally/ui/lib/api';

/** Droit de consultation du plan de comptes (R1b-1, D109). */
export const DROIT_PLAN = 'finance.accounts.read';

/** Droit de création d'un compte du plan, réservé à l'administrateur des comptes (D116). */
export const DROIT_CREER_COMPTE = 'finance.accounts.create';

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

export interface NouveauCompte {
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
}

/**
 * Contrôle avant l'envoi (D116), le serveur refait tout : six chiffres (la longueur du dossier), classe 1 à 9, libellé obligatoire. Les
 * espaces autour du numéro et du libellé sont retirés.
 */
export function controlerNouveauCompte(saisie: NouveauCompte, longueur: number): { ok: true; corps: NouveauCompte } | { ok: false; erreurs: string[] } {
  const numero = saisie.numero.trim();
  const libelle = saisie.libelle.trim();
  const erreurs: string[] = [];
  if (!new RegExp(`^[1-9][0-9]{${longueur - 1}}$`).test(numero)) erreurs.push(`Numéro : ${longueur} chiffres, le premier étant la classe (1 à 9).`);
  if (!libelle) erreurs.push('Le libellé est obligatoire.');
  else if (libelle.length > 200) erreurs.push('Le libellé dépasse 200 caractères.');
  return erreurs.length ? { ok: false, erreurs } : { ok: true, corps: { ...saisie, numero, libelle } };
}

export const creerCompte = (dossierId: string, corps: NouveauCompte): Promise<Compte> =>
  api<Compte>(`/dossiers/${encodeURIComponent(dossierId)}/comptes`, { method: 'POST', body: corps });

export const lireComptes = (dossierId: string, filtre: { classe?: string; recherche?: string }): Promise<Compte[]> =>
  api<Compte[]>(adresseComptes(dossierId, filtre));

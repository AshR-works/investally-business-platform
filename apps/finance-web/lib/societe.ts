import { api } from '@investally/ui/lib/api';

/**
 * Société choisie dans l'en-tête (G-c, D124 G-9, D125) : gardée pendant la session de l'onglet, avec l'entrée « Groupe Investally »
 * pour la portée groupe. Le serveur re-contrôle le périmètre à chaque requête : ce choix n'ouvre jamais une société hors habilitation.
 */
export type EtatIntegrite = 'CONFORME' | 'DEFAUT' | 'SANS_CONTROLE' | 'EN_ATTENTE';

export interface SocieteAccueil {
  id: string;
  raisonSociale: string;
  teteDeGroupe: boolean;
  exercice: { id: string; debut: string; fin: string } | null;
  mesBrouillons: number | null;
  aValider: number | null;
  integrite: { etat: EtatIntegrite; lanceLe: string | null } | null;
}

export interface Accueil {
  groupe: boolean;
  societes: SocieteAccueil[];
}

export const lireAccueil = (): Promise<Accueil> => api<Accueil>('/accueil');

/** Valeur du choix pour la vue « Groupe Investally ». */
export const CHOIX_GROUPE = 'groupe';
export const LIBELLE_GROUPE = 'Groupe Investally';
/** Clé du choix dans le stockage de la session de l'onglet (jamais de donnée comptable). */
export const CLE_CHOIX = 'finance.societe';

/**
 * Choix au chargement : le choix mémorisé s'il est encore permis (société du périmètre, ou groupe pour la portée groupe), sinon la tête
 * de groupe, sinon la première société ; « » s'il n'y en a aucune.
 */
export function choixInitial(accueil: Accueil, memorise: string | null): string {
  if (memorise === CHOIX_GROUPE && accueil.groupe && accueil.societes.length > 1) return CHOIX_GROUPE;
  if (memorise && accueil.societes.some((s) => s.id === memorise)) return memorise;
  return (accueil.societes.find((s) => s.teteDeGroupe) ?? accueil.societes[0])?.id ?? '';
}

/** Options du choix dans l'en-tête : l'entrée « Groupe Investally » d'abord (portée groupe), puis chaque société. Vide s'il n'y a rien à choisir. */
export function optionsDuChoix(accueil: Accueil): { value: string; label: string }[] {
  if (accueil.societes.length < 2) return [];
  return [
    ...(accueil.groupe ? [{ value: CHOIX_GROUPE, label: LIBELLE_GROUPE }] : []),
    ...accueil.societes.map((s) => ({ value: s.id, label: s.raisonSociale })),
  ];
}

/** Écrans qui restent utilisables en vue groupe ; les autres demandent de choisir une société (pour ne jamais saisir dans la mauvaise). */
export const ECRANS_DU_GROUPE: readonly string[] = ['/', '/compte', '/societes'];
export const demandeUneSociete = (choix: string, pathname: string): boolean => choix === CHOIX_GROUPE && !ECRANS_DU_GROUPE.includes(pathname);

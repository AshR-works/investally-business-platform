import type { Portee } from '../../identite';
import type { IdentiteSociete, PeriodeExercice } from '../domain/societe';

/** Habilitation telle que la liste l'affiche (active ou retirée). */
export interface HabilitationVue {
  id: string;
  personneId: string;
  /** Nom du compte, lu dans le service des comptes ; `null` s'il est injoignable ou si le compte n'existe plus (D233). */
  personneNom?: string | null;
  portee: Portee;
  dossierId: string | null;
  raisonSociale: string | null;
  accordeeLe: string;
  accordeePar: string | null;
  retireeLe: string | null;
  retireePar: string | null;
}

export interface HabilitationsRepository {
  lister(): Promise<HabilitationVue[]>;
  lire(id: string): Promise<HabilitationVue | null>;
  dossierExiste(dossierId: string): Promise<boolean>;
  /** `null` si la personne a déjà cette habilitation active (garantie H2). */
  accorder(demande: { personneId: string; portee: Portee; dossierId: string | null }, par: string | null): Promise<HabilitationVue | null>;
  retirer(id: string, par: string | null): Promise<HabilitationVue>;
}
export const HABILITATIONS_REPOSITORY = Symbol('HabilitationsRepository');

/** Société du groupe telle que la liste et la fiche l'affichent (G-b). */
export interface SocieteVue extends IdentiteSociete {
  id: string;
  /** Société mère (Investally) ; `null` pour une tête de groupe. */
  societeMereId: string | null;
  societeMere: string | null;
  devise: string;
  creeLe: string;
}

export interface DemandeCreation {
  identite: IdentiteSociete;
  societeMereId: string;
  /** Société dont le plan de comptes, les journaux et les codes de taxe sont copiés (G-4). */
  sourceId: string;
  exercice: PeriodeExercice;
}

/** Ce que la création a copié, pour l'audit et la réponse. */
export interface Copie {
  comptes: number;
  journaux: number;
  codesTaxe: number;
  versionsTaxe: number;
  /** Modèles d'écritures actifs copiés (D130, 4a). */
  modeles: number;
}

export interface SocietesRepository {
  lister(): Promise<SocieteVue[]>;
  lire(id: string): Promise<SocieteVue | null>;
  exercices(dossierId: string): Promise<(PeriodeExercice & { statut: string })[]>;
  /** Crée la société, copie le paramétrage de la source et ouvre le premier exercice, dans la transaction en cours. */
  creer(demande: DemandeCreation): Promise<{ id: string; exerciceId: string; copie: Copie }>;
  modifierIdentite(id: string, fiche: IdentiteSociete): Promise<SocieteVue>;
}
export const SOCIETES_REPOSITORY = Symbol('SocietesRepository');

/** Compte d'une personne, lu dans le service des comptes. */
export interface PersonneVue {
  id: string;
  nom: string;
  email: string;
  statut: string;
}

/** Annuaire des comptes (interface interne du service des comptes, D87) : ne lève jamais, une panne est une réponse. */
export interface AnnuaireDesComptes {
  noms(ids: readonly string[]): Promise<ReadonlyMap<string, string> | 'indisponible'>;
  rechercher(texte: string): Promise<PersonneVue[] | 'indisponible'>;
}
export const ANNUAIRE_DES_COMPTES = Symbol('AnnuaireDesComptes');

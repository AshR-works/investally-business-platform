import type { CompteExistant, ModificationCompte } from '../domain/difference-plan';
import type { SaisieCompte } from '../domain/nouveau-compte';
import type { LignePlan } from '../domain/plan-csv';

export const PLAN_COMPTABLE = Symbol('PLAN_COMPTABLE');

export interface DossierResume {
  id: string;
  raisonSociale: string;
  devise: string;
  longueurComptes: number;
}

export interface CompteVue {
  id: string;
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
  actif: boolean;
}

/** Dossiers et plan de comptes (`comptabilite.dossier`, `comptabilite.compte`). */
export interface PlanComptableRepository {
  dossiers(): Promise<DossierResume[]>;
  dossier(id: string): Promise<DossierResume | null>;
  /** Comptes du dossier, avec l'indication « déjà mouvementé ». */
  comptesExistants(dossierId: string): Promise<CompteExistant[]>;
  creer(dossierId: string, comptes: readonly LignePlan[]): Promise<void>;
  modifier(dossierId: string, comptes: readonly ModificationCompte[]): Promise<void>;
  lister(dossierId: string, filtre: { classe?: number; recherche?: string }): Promise<CompteVue[]>;
  /** Crée un compte actif (D116) ; renvoie null si le numéro est déjà pris (course entre deux créations, gardée par `compte_unique`). */
  creerUn(dossierId: string, compte: SaisieCompte): Promise<CompteVue | null>;
}

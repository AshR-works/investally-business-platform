import type { CodeExistant, DonneesCode } from '../domain/difference-taxes';
import type { Exigibilite, Sens, VersionLue } from '../domain/taxes-csv';

export const TAXES = Symbol('TAXES');

export interface DossierTaxes {
  id: string;
  raisonSociale: string;
  longueurComptes: number;
}

export interface CompteResume {
  numero: string;
  libelle: string;
}

/** Version datée telle que la route la rend : taux écrits pour un lecteur français (« 19,25 »). */
export interface VersionVue {
  id: string;
  taux: string;
  tauxPrincipal: string | null;
  tauxAdditionnel: string | null;
  valableDu: string;
  valableAu: string | null;
}

export interface CodeTaxeVue {
  id: string;
  code: string;
  libelle: string;
  sens: Sens;
  compteTaxe: CompteResume;
  compteMiroir: CompteResume | null;
  compteAttente: CompteResume | null;
  exigibilite: Exigibilite | null;
  prixTtc: boolean;
  rubrique: string | null;
  actif: boolean;
  /** Taux de la version valable à la date demandée ; null si aucune. */
  tauxEnVigueur: string | null;
  versions: VersionVue[];
}

/** Code tel que lu en base, taux en dix-millièmes de point (le service les écrit). */
export interface CodeTaxeEnregistre extends Omit<CodeTaxeVue, 'tauxEnVigueur' | 'versions'> {
  versions: { id: string; taux: number; tauxPrincipal: number | null; tauxAdditionnel: number | null; valableDu: string; valableAu: string | null }[];
}

/** Codes de taxe d'un dossier (`comptabilite.code_taxe`, `comptabilite.code_taxe_version`). */
export interface TaxesRepository {
  dossiers(): Promise<DossierTaxes[]>;
  dossier(id: string): Promise<DossierTaxes | null>;
  /** Tous les comptes du plan du dossier : numéro → identifiant. */
  comptes(dossierId: string): Promise<Map<string, string>>;
  codesExistants(dossierId: string): Promise<CodeExistant[]>;
  /** Crée le code et renvoie son identifiant. */
  creerCode(dossierId: string, donnees: DonneesCode): Promise<string>;
  modifierCode(dossierId: string, id: string, donnees: DonneesCode): Promise<void>;
  creerVersion(codeTaxeId: string, version: VersionLue): Promise<void>;
  modifierVersion(id: string, version: VersionLue): Promise<void>;
  /** Codes du dossier, triés par code, versions triées par date de début. */
  lister(dossierId: string): Promise<CodeTaxeEnregistre[]>;
  /** Comptes ouverts à la saisie (actifs, non collectifs) du plan du dossier : numéro → identifiant (R1e-3, D121 point 4). */
  comptesOuverts(dossierId: string): Promise<Map<string, string>>;
  /** Active ou désactive un code du dossier ; false si le code n'est pas de ce dossier. */
  changerEtat(dossierId: string, id: string, actif: boolean): Promise<boolean>;
  /** Tolérance de la taxe du dossier, en francs (D122) ; null si le dossier n'existe pas. */
  tolerance(dossierId: string): Promise<number | null>;
  reglerTolerance(dossierId: string, tolerance: number): Promise<void>;
}

// Listes du domaine, réexportées pour la présentation, qui n'importe jamais le domaine (pnpm arch).
export { EXIGIBILITES, SENS_TAXE, TOLERANCE_MAX, TOLERANCE_MIN } from '../domain/tenue-taxes';
export type { SaisieCode, SaisieTaux } from '../domain/tenue-taxes';
export type { Exigibilite, Sens } from '../domain/taxes-csv';

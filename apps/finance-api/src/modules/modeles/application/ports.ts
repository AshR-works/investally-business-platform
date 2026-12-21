import type { LigneControlee, ModeleControle, Referentiel } from '../domain/modele';

/** Modèle tel que l'API le rend : comptes, journal et codes de taxe résolus pour l'affichage. */
export interface ModeleVue {
  id: string;
  nom: string;
  journal: { id: string; code: string; libelle: string };
  libelle: string;
  actif: boolean;
  version: number;
  lignes: {
    rang: number;
    compte: { id: string; numero: string; libelle: string };
    libelle: string | null;
    sens: 'D' | 'C';
    montant: number | null;
    codeTaxe: { id: string; code: string } | null;
    base: number | null;
  }[];
}

export interface ModelesRepository {
  dossierExiste(dossierId: string): Promise<boolean>;
  lister(dossierId: string, inactifs: boolean): Promise<ModeleVue[]>;
  lire(dossierId: string, id: string): Promise<ModeleVue | null>;
  referentiel(dossierId: string): Promise<Referentiel>;
  /** Noms des modèles de la société, sauf celui donné. */
  autresNoms(dossierId: string, saufId?: string): Promise<string[]>;
  creer(dossierId: string, modele: ModeleControle, creePar: string): Promise<string>;
  /** Remplace le contenu si la version lue est la dernière ; `false` sinon (conflit). */
  modifier(dossierId: string, id: string, versionLue: number, modele: ModeleControle): Promise<boolean>;
  changerEtat(dossierId: string, id: string, versionLue: number, actif: boolean): Promise<boolean>;
}
export const MODELES_REPOSITORY = Symbol('ModelesRepository');

export type { LigneControlee };
export { LIBELLE_MAX, LIGNES_MAX, NOM_MAX } from '../domain/modele';

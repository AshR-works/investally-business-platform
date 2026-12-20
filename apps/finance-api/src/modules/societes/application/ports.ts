import type { Portee } from '../../identite';

/** Habilitation telle que la liste l'affiche (active ou retirée). */
export interface HabilitationVue {
  id: string;
  personneId: string;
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

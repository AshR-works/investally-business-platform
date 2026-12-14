import type { LignePlan } from './plan-csv';

/** Compte déjà présent dans le dossier. */
export interface CompteExistant {
  id: string;
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
  actif: boolean;
  /** Le compte porte déjà des lignes d'écriture : numéro et caractère collectif figés (garde SQL `compte_garde`). */
  mouvemente: boolean;
}

export interface ModificationCompte {
  id: string;
  numero: string;
  libelle: string;
  lettrable: boolean;
  actif: boolean;
  collectif: boolean;
}

export interface DifferencePlan {
  aCreer: LignePlan[];
  aModifier: ModificationCompte[];
  inchanges: number;
  /** Comptes du dossier absents du fichier : laissés tels quels (jamais supprimés ni désactivés d'office, RG-PC). */
  absents: string[];
  /** Changements refusés : caractère collectif d'un compte déjà mouvementé. */
  refus: string[];
}

/**
 * Ce que l'import changera (R1b-1) : crée les comptes nouveaux, met à jour libellé, lettrable, collectif et actif des comptes connus,
 * ne supprime rien. Un compte déjà mouvementé garde son caractère collectif ; le demander est une erreur qui refuse l'import.
 */
export function differencePlan(existants: readonly CompteExistant[], fichier: readonly LignePlan[]): DifferencePlan {
  const parNumero = new Map(existants.map((c) => [c.numero, c]));
  const dansFichier = new Set(fichier.map((l) => l.numero));
  const resultat: DifferencePlan = { aCreer: [], aModifier: [], inchanges: 0, absents: [], refus: [] };
  for (const ligne of fichier) {
    const existant = parNumero.get(ligne.numero);
    if (!existant) {
      resultat.aCreer.push(ligne);
      continue;
    }
    if (existant.mouvemente && existant.collectif !== ligne.collectif) {
      resultat.refus.push(`Compte ${ligne.numero} : déjà mouvementé, son caractère collectif ne peut plus changer`);
      continue;
    }
    const change =
      existant.libelle !== ligne.libelle || existant.lettrable !== ligne.lettrable || existant.actif !== ligne.actif || existant.collectif !== ligne.collectif;
    if (change) {
      resultat.aModifier.push({
        id: existant.id,
        numero: ligne.numero,
        libelle: ligne.libelle,
        lettrable: ligne.lettrable,
        actif: ligne.actif,
        collectif: ligne.collectif,
      });
    } else resultat.inchanges++;
  }
  resultat.absents = existants
    .filter((c) => !dansFichier.has(c.numero))
    .map((c) => c.numero)
    .sort();
  return resultat;
}

/** Classe d'un compte (premier chiffre, 1 à 9), pour le filtre de l'écran. */
export const classeDe = (numero: string): number => Number(numero[0]);

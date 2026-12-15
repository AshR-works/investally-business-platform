import { LIBELLE_MAX } from './plan-csv';

/** Compte à créer depuis l'écran du plan (D116). */
export interface SaisieCompte {
  numero: string;
  libelle: string;
  collectif: boolean;
  lettrable: boolean;
}

export type DecisionCompte = { ok: true; compte: SaisieCompte } | { ok: false; erreurs: string[] };

/**
 * Règles d'un nouveau compte (D116) : numéro à la longueur du dossier (six chiffres), classe 1 à 9, absent du plan ; libellé obligatoire.
 * Le compte est créé actif ; il n'est jamais supprimé. L'unicité est aussi gardée en base (`compte_unique`).
 */
export function controlerNouveauCompte(saisie: SaisieCompte, longueurComptes: number, numerosExistants: ReadonlySet<string>): DecisionCompte {
  const erreurs: string[] = [];
  const numero = (saisie.numero ?? '').trim();
  const libelle = (saisie.libelle ?? '').trim();
  if (!/^[0-9]+$/.test(numero)) erreurs.push('Le numéro ne contient que des chiffres.');
  else if (numero.length !== longueurComptes) erreurs.push(`Le numéro compte ${longueurComptes} chiffres.`);
  else if (numero.startsWith('0')) erreurs.push('Le numéro commence par la classe, de 1 à 9.');
  else if (numerosExistants.has(numero)) erreurs.push(`Le compte ${numero} existe déjà dans ce dossier.`);
  if (!libelle) erreurs.push('Le libellé est obligatoire.');
  else if (libelle.length > LIBELLE_MAX) erreurs.push(`Le libellé dépasse ${LIBELLE_MAX} caractères.`);
  if (erreurs.length) return { ok: false, erreurs };
  return { ok: true, compte: { numero, libelle, collectif: saisie.collectif === true, lettrable: saisie.lettrable === true } };
}

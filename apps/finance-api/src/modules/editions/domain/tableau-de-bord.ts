import type { CompteMouvemente, Montants } from './editions';
import { somme } from './editions';

/**
 * Tableau de bord de la Finance (R1h, défauts D134) : quelques chiffres d'une société à une date, tirés des seules pièces validées
 * de l'exercice. Calcul pur : les comptes arrivent avec leurs mouvements de l'exercice avant le mois (`anterieur`) et du mois
 * jusqu'à la date (`periode`).
 */

/** Montant d'un indicateur : sur le mois de la date, et cumulé depuis le début de l'exercice. */
export interface MoisEtCumul {
  mois: number;
  cumul: number;
}

export interface SoldeCompte {
  numero: string;
  libelle: string;
  /** Solde net : positif s'il est débiteur, négatif s'il est créditeur. */
  solde: number;
}

export type GenreAlerte = 'caisse-creditrice' | 'attente-non-soldee';

export interface PointAttention {
  genre: GenreAlerte;
  compte: SoldeCompte;
}

export interface TableauDeBord {
  /** Classe 5 : solde net à la date, et chaque compte non soldé. */
  tresorerie: { total: number; comptes: SoldeCompte[] };
  /** Activités ordinaires : produits (classe 7), charges (classe 6) et leur différence. */
  produits: MoisEtCumul;
  charges: MoisEtCumul;
  resultat: MoisEtCumul;
  /** TVA du mois : collectée (443), déductible (445) ; à payer si le solde est positif, crédit de TVA sinon. */
  tva: { collectee: number; deductible: number; solde: number };
  pointsAttention: PointAttention[];
}

/** Racines retenues (défauts D134, à confirmer par le RAF). */
export const RACINES_TABLEAU = {
  tresorerie: '5',
  caisse: '57',
  charges: '6',
  produits: '7',
  tvaCollectee: '443',
  tvaDeductible: '445',
  attente: '471',
} as const;

const net = (m: Montants): number => m.debit - m.credit;
const commencePar = (racine: string) => (c: CompteMouvemente) => c.numero.startsWith(racine);
const cumul = (c: CompteMouvemente): Montants => somme(c.anterieur, c.periode);

function sommeMoisEtCumul(comptes: readonly CompteMouvemente[], sens: 1 | -1): MoisEtCumul {
  let mois = 0;
  let total = 0;
  for (const c of comptes) {
    mois += sens * net(c.periode);
    total += sens * net(cumul(c));
  }
  return { mois, cumul: total };
}

const soldeCompte = (c: CompteMouvemente): SoldeCompte => ({ numero: c.numero, libelle: c.libelle, solde: net(cumul(c)) });

export function composerTableauDeBord(comptes: readonly CompteMouvemente[]): TableauDeBord {
  const tri = [...comptes].sort((a, b) => a.numero.localeCompare(b.numero));
  const tresorerie = tri.filter(commencePar(RACINES_TABLEAU.tresorerie)).map(soldeCompte);
  const produits = sommeMoisEtCumul(tri.filter(commencePar(RACINES_TABLEAU.produits)), -1);
  const charges = sommeMoisEtCumul(tri.filter(commencePar(RACINES_TABLEAU.charges)), 1);
  const collectee = -tri.filter(commencePar(RACINES_TABLEAU.tvaCollectee)).reduce((s, c) => s + net(c.periode), 0);
  const deductible = tri.filter(commencePar(RACINES_TABLEAU.tvaDeductible)).reduce((s, c) => s + net(c.periode), 0);

  const pointsAttention: PointAttention[] = [
    ...tresorerie.filter((c) => c.numero.startsWith(RACINES_TABLEAU.caisse) && c.solde < 0).map((compte) => ({ genre: 'caisse-creditrice' as const, compte })),
    ...tri
      .filter(commencePar(RACINES_TABLEAU.attente))
      .map(soldeCompte)
      .filter((c) => c.solde !== 0)
      .map((compte) => ({ genre: 'attente-non-soldee' as const, compte })),
  ];

  return {
    tresorerie: { total: tresorerie.reduce((s, c) => s + c.solde, 0), comptes: tresorerie.filter((c) => c.solde !== 0) },
    produits,
    charges,
    resultat: { mois: produits.mois - charges.mois, cumul: produits.cumul - charges.cumul },
    tva: { collectee, deductible, solde: collectee - deductible },
    pointsAttention,
  };
}

/** Premier jour du mois de `au`, ou le début de l'exercice s'il est plus tard (exercice ouvert en cours de mois). */
export function debutDuMois(au: string, debutExercice: string): string {
  const premier = `${au.slice(0, 7)}-01`;
  return premier < debutExercice ? debutExercice : premier;
}

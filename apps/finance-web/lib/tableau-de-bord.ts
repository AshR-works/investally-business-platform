import { api } from '@investally/ui/lib/api';

/** Tableau de bord de la Finance (R1h, défauts D134) : mêmes droits que les éditions, pièces validées seulement. */
export interface MoisEtCumul {
  mois: number;
  cumul: number;
}

export interface SoldeCompte {
  numero: string;
  libelle: string;
  /** Positif s'il est débiteur, négatif s'il est créditeur. */
  solde: number;
}

export type GenreAlerte = 'caisse-creditrice' | 'attente-non-soldee';

export interface TableauDeBord {
  devise: string;
  du: string;
  au: string;
  brouillons: number;
  tresorerie: { total: number; comptes: SoldeCompte[] };
  produits: MoisEtCumul;
  charges: MoisEtCumul;
  resultat: MoisEtCumul;
  tva: { collectee: number; deductible: number; solde: number };
  pointsAttention: { genre: GenreAlerte; compte: SoldeCompte }[];
}

export const adresseTableauDeBord = (dossierId: string, exercice: string, au: string): string =>
  `/dossiers/${dossierId}/editions/tableau-de-bord?${new URLSearchParams({ exercice, au }).toString()}`;

export const lireTableauDeBord = (dossierId: string, exercice: string, au: string): Promise<TableauDeBord> =>
  api<TableauDeBord>(adresseTableauDeBord(dossierId, exercice, au));

/** Phrase d'un point d'attention, sans jargon : ce qui est anormal et ce qu'il faut faire. */
export function phraseAlerte(genre: GenreAlerte): string {
  return genre === 'caisse-creditrice'
    ? 'Caisse créditrice : une caisse ne peut pas sortir plus qu’elle n’a reçu. Vérifiez les encaissements oubliés ou les sorties en double.'
    : 'Compte d’attente non soldé : à imputer au bon compte avant la clôture.';
}

/** Solde de TVA du mois en clair : à payer, crédit à reporter, ou rien. */
export function phraseTva(solde: number, format: (n: number) => string): string {
  if (solde > 0) return `${format(solde)} à payer`;
  if (solde < 0) return `Crédit de TVA de ${format(-solde)}`;
  return 'Aucune TVA due';
}

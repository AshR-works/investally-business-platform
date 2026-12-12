/** Origine d'un contrôle d'intégrité : la tâche de nuit du serveur, ou une personne habilitée (D103). */
export type OrigineControle = 'PLANIFIE' | 'MANUEL';

/** Résultat d'un contrôle, calculé par la base (jamais par l'application). */
export type ResultatControle = 'CONFORME' | 'DEFAUT';

/** Trace d'un contrôle d'intégrité de la chaîne des écritures validées d'un dossier (FIN-CPT-14, D221). */
export interface ControleChaine {
  id: string;
  dossierId: string;
  lanceLe: Date;
  origine: OrigineControle;
  /** Compte qui a lancé le contrôle ; `null` pour la tâche planifiée. */
  lancePar: string | null;
  resultat: ResultatControle;
  piecesControlees: number;
  /** Première anomalie : pièce et rang quand elle porte sur une pièce, libellé toujours. */
  pieceEnDefaut: string | null;
  rangEnDefaut: number | null;
  anomalie: string | null;
}

import type { Portee } from '../../identite';

/** Demande d'habilitation (D124, ADR-0025) : une personne, une portée, et la société pour la portée SOCIETE. */
export interface DemandeHabilitation {
  personneId: string;
  portee: Portee;
  dossierId?: string | null;
}

/**
 * Contrôles de fond d'une demande, avant la base (qui garde aussi H1 et H2) :
 * - la portée GROUPE ne désigne aucune société, la portée SOCIETE en désigne une ;
 * - personne ne s'habilite soi-même (même règle que l'attribution des rôles).
 */
export function erreursDemande(demande: DemandeHabilitation, auteurId: string | null): string[] {
  const erreurs: string[] = [];
  if (demande.portee === 'GROUPE' && demande.dossierId) erreurs.push('Une habilitation sur tout le groupe ne désigne pas de société.');
  if (demande.portee === 'SOCIETE' && !demande.dossierId) erreurs.push('Précisez la société.');
  if (auteurId !== null && demande.personneId.toLowerCase() === auteurId.toLowerCase()) erreurs.push('Vous ne pouvez pas vous habiliter vous-même.');
  return erreurs;
}

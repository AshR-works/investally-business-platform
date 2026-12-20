import type { CarteAFaire, TuileModule } from '@investally/ui/components/accueil';
import type { IconName } from '@investally/ui/components/icon';
import { formatDate } from '@investally/ui/lib/format';
import { type FinanceNavItem, navParRubrique } from './nav';
import { type Accueil, CHOIX_GROUPE, type EtatIntegrite, LIBELLE_GROUPE, type SocieteAccueil } from './societe';

/**
 * Contenu de l'accueil Finance (G-c, D125 § 2.4) : règles d'affichage pures, testées sans navigateur. Aucun numéro d'étape ni de
 * décision n'est affiché ; un chiffre n'apparaît que s'il a une source réelle et que la personne a le droit de le voir.
 */

/** Prénom pour « Bonjour … » : le premier mot du nom affiché. */
export const prenomDe = (nom: string | undefined): string => (nom ?? '').trim().split(/\s+/)[0] ?? '';

/** Ligne sous la salutation : la société choisie et son exercice en cours, ou la vue groupe. */
export function contexteAccueil(accueil: Accueil | null, choix: string, societe: SocieteAccueil | null): string | undefined {
  if (!accueil) return undefined;
  if (choix === CHOIX_GROUPE) return `${LIBELLE_GROUPE} · ${accueil.societes.length} sociétés`;
  if (!societe) return undefined;
  const exercice = societe.exercice ? `exercice du ${formatDate(societe.exercice.debut)} au ${formatDate(societe.exercice.fin)}` : 'aucun exercice ouvert';
  return `${societe.raisonSociale} · ${exercice}`;
}

const LIBELLES_INTEGRITE: Record<EtatIntegrite, string> = {
  CONFORME: 'Conforme',
  DEFAUT: 'En défaut',
  SANS_CONTROLE: 'Pas de contrôle récent',
  EN_ATTENTE: 'Premier contrôle à venir',
};
export const phraseIntegrite = (etat: EtatIntegrite): string => LIBELLES_INTEGRITE[etat];

const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;

/**
 * Cartes « À faire » de la société choisie, chacune derrière son droit (le serveur ne renvoie le chiffre qu'à qui peut le voir) :
 * mes brouillons à terminer, pièces à valider, état du dernier contrôle d'intégrité.
 */
export function cartesAFaire(societe: SocieteAccueil): CarteAFaire[] {
  const cartes: CarteAFaire[] = [];
  if (societe.mesBrouillons !== null)
    cartes.push({
      id: 'mes-brouillons',
      libelle: 'Mes brouillons à terminer',
      valeur: String(societe.mesBrouillons),
      detail: societe.mesBrouillons
        ? `${pluriel(societe.mesBrouillons, 'pièce')} ${societe.mesBrouillons > 1 ? 'créées ou modifiées' : 'créée ou modifiée'} par vous`
        : 'Aucun brouillon en cours',
      href: '/ecritures?statut=BROUILLON',
    });
  if (societe.aValider !== null)
    cartes.push({
      id: 'a-valider',
      libelle: 'Pièces à valider',
      valeur: String(societe.aValider),
      detail: societe.aValider ? 'Brouillons saisis par d’autres personnes' : 'Aucune pièce en attente de validation',
      href: '/ecritures?statut=BROUILLON',
      ton: societe.aValider ? 'attention' : 'neutre',
    });
  if (societe.integrite) {
    const { etat, lanceLe } = societe.integrite;
    cartes.push({
      id: 'integrite',
      libelle: 'Intégrité des écritures',
      valeur: phraseIntegrite(etat),
      detail: lanceLe ? `Dernier contrôle le ${formatDate(lanceLe)}` : 'Aucun contrôle encore',
      ton: etat === 'DEFAUT' || etat === 'SANS_CONTROLE' ? 'alerte' : etat === 'CONFORME' ? 'ok' : 'neutre',
    });
  }
  return cartes;
}

/** Tuiles des modules par rubrique, depuis les entrées du menu visibles pour la personne (même droit que le menu). */
export function rubriquesDeLAccueil(items: readonly FinanceNavItem[]): { rubrique: string; tuiles: TuileModule[] }[] {
  return navParRubrique(items).map(({ rubrique, items: liens }) => ({
    rubrique,
    tuiles: liens.map((i) => ({ id: i.id, libelle: i.label, description: i.description ?? '', href: i.href, icone: i.icon })),
  }));
}

/** Modules à venir, grisés, sans code d'étape ni date promise (D125). */
export const MODULES_A_VENIR: readonly { id: string; libelle: string; description: string; icone: IconName }[] = [
  { id: 'tiers', libelle: 'Tiers et facturation', description: 'Clients, fournisseurs, factures et avoirs, lettrage.', icone: 'users' },
  { id: 'depenses', libelle: 'Dépenses', description: 'Demandes d’achat, approbations et réceptions.', icone: 'box' },
  { id: 'tresorerie', libelle: 'Trésorerie', description: 'Paiements, signatures et rapprochement bancaire.', icone: 'card' },
];

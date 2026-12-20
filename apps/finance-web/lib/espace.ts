import { api } from '@investally/ui/lib/api';

/** Une heure sans geste avant la déconnexion (IW-3, D88) : même durée que la session Finance du service des comptes (`FINANCE_IDLE_MS`). */
export const FINANCE_IDLE_MINUTES = 60;

/** Réponse de l'API Finance à l'entrée de la plateforme : le compte reconnu et ses droits Finance. */
export interface Espace {
  utilisateur: string;
  droits: string[];
}

/** Lit l'entrée de la plateforme auprès de l'API Finance (qui vérifie le jeton, la session, le second facteur et le droit d'entrée). */
export const lireEspace = (): Promise<Espace> => api<Espace>('/espace');

/**
 * Ce qui arrive dans la plateforme, étape par étape (D97, D100), affiché à l'entrée tant qu'aucun écran comptable n'existe.
 * Aucune promesse de date : chaque étape attend les pièces du RAF ou les réponses du RCCI.
 */
export const ETAPES: readonly { code: string; titre: string; contenu: string }[] = [
  {
    code: 'R1',
    titre: 'Noyau comptable',
    contenu: 'Dossier, exercices, plan de comptes, taxes, journaux, saisie et validation des pièces, grand livre et balance.',
  },
  { code: 'R2', titre: 'Tiers et facturation', contenu: 'Clients, fournisseurs, factures et avoirs, lettrage.' },
  { code: 'R3', titre: 'Dépenses et contrôle interne', contenu: "Demandes d'achat, approbations, réceptions, séparation des tâches." },
  { code: 'R4', titre: 'Trésorerie', contenu: 'Paiements, signatures, rapprochement bancaire.' },
  { code: 'R5', titre: 'Reprise et éditions', contenu: 'Reprise des soldes, éditions et exports pour l’expert-comptable.' },
];

/** Libellé lisible d'un droit Finance ; un droit inconnu garde son code (jamais d'erreur d'affichage). */
export const DROITS_LISIBLES: Readonly<Record<string, string>> = {
  'finance.workspace.read': 'Entrer dans la plateforme Finance',
  'finance.integrity.read': 'Consulter les contrôles d’intégrité des écritures',
  'finance.integrity.run': 'Lancer un contrôle d’intégrité des écritures',
  'finance.accounts.read': 'Consulter le plan de comptes',
  'finance.accounts.create': 'Créer un compte du plan',
  'finance.taxes.manage': 'Tenir les codes de taxe : créer un code, ajouter un taux daté, désactiver, régler la tolérance',
  'finance.companies.manage': 'Habiliter les personnes sur les sociétés du groupe',
  'finance.taxes.read': 'Consulter les codes de taxe et leurs taux',
  'finance.fiscalyear.read': 'Consulter le dossier et ses exercices',
  'finance.fiscalyear.open': 'Ouvrir l’exercice suivant',
  'finance.journal.read': 'Consulter les journaux',
  'finance.entry.read': 'Consulter les écritures',
  'finance.entry.create': 'Saisir, modifier et contrepasser les écritures (brouillons)',
  'finance.report.read': 'Consulter le journal, le grand livre et la balance',
  'finance.report.export': 'Exporter les éditions comptables (CSV, PDF, Excel ; tracé)',
  'finance.entry.validate': 'Valider les pièces des autres (numéro définitif)',
  'iam.session.read': 'Voir ses propres sessions',
  'iam.session.revoke': 'Couper ses propres sessions',
};
export const droitLisible = (code: string): string => DROITS_LISIBLES[code] ?? code;

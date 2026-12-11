import { randomBytes } from 'node:crypto';
import { RoleCode } from '@investally/acces';

/** Compte de démonstration : adresse (domaine .test réservé, jamais joignable), nom fictif, rôle et responsable. */
export interface DemoUser {
  email: string;
  name: string;
  role: RoleCode;
  /** Rôles ajoutés au rôle métier (ex. « Manager d'équipe », D84, qui s'ajoute au rôle de la personne). */
  extraRoles?: readonly RoleCode[];
  /** Adresse du responsable hiérarchique (sert aux portées « équipe »), à créer avant. */
  managerEmail?: string;
}

const domain = 'demo.investally.test';

/**
 * Un compte par rôle, plus deux autres chargés de compte (trois en tout, pour le jeu de démonstration) : ils permettent de vérifier qu'un commercial ne voit pas les
 * entreprises d'un autre (portée « propres objets »). Le premier administrateur des comptes est créé au démarrage
 * (admin:create) ; le second, ici, permet d'essayer la validation à deux (D93), avec le superviseur et le compte de
 * secours (CPT-4b). Le Super administrateur n'est plus
 * attribuable dans le service des comptes.
 * Ordre : les responsables avant leurs équipes.
 */
export const DEMO_USERS: readonly DemoUser[] = [
  { email: `admin2@${domain}`, name: 'Alice Seconde Administratrice', role: RoleCode.AccountsAdmin },
  // D93 (CPT4-4, CPT4-5) : le superviseur (lecture seule) et un compte de secours de démonstration, dont chaque connexion alerte.
  { email: `superviseur@${domain}`, name: 'Sacha Superviseur', role: RoleCode.Supervisor },
  { email: `secours@${domain}`, name: 'Compte de secours (démonstration)', role: RoleCode.EmergencyAdmin },
  { email: `direction@${domain}`, name: 'Diane Direction', role: RoleCode.Direction },
  // Responsable de l'équipe commerciale dans l'organigramme RH ET manager d'équipe (D84) : il valide les absences et trace les présences de ses collaborateurs directs.
  { email: `commercial@${domain}`, name: 'Hugo Responsable Commercial', role: RoleCode.HeadOfSales, extraRoles: [RoleCode.TeamManager] },
  { email: `compte1@${domain}`, name: 'Camille Chargée de Compte', role: RoleCode.AccountManager, managerEmail: `commercial@${domain}` },
  { email: `compte2@${domain}`, name: 'Karim Chargé de Compte', role: RoleCode.AccountManager, managerEmail: `commercial@${domain}` },
  { email: `compte3@${domain}`, name: 'Estelle Chargée de Compte', role: RoleCode.AccountManager, managerEmail: `commercial@${domain}` },
  { email: `investudy@${domain}`, name: 'Inès Responsable Investudy', role: RoleCode.TrainingManager },
  { email: `formateur@${domain}`, name: 'Franck Formateur', role: RoleCode.Trainer, managerEmail: `investudy@${domain}` },
  { email: `support@${domain}`, name: 'Sonia Support', role: RoleCode.Support },
  { email: `finance@${domain}`, name: 'Félix Finance', role: RoleCode.Finance },
  { email: `rh@${domain}`, name: 'Rita Ressources Humaines', role: RoleCode.Hr },
  { email: `fiscalite@${domain}`, name: 'Théo Fiscalité', role: RoleCode.Tax },
];

/** Mot de passe aléatoire propre à chaque compte (jamais un mot de passe commun ni prévisible). */
export function generateDemoPassword(random: (size: number) => Buffer = randomBytes): string {
  return [0, 1, 2].map(() => random(6).toString('hex')).join('-');
}

/** Refuse toute exécution en production : ces comptes sont réservés au développement et à la recette. */
export function assertNotProduction(env: NodeJS.ProcessEnv = process.env): void {
  if ((env.NODE_ENV ?? 'development') === 'production') {
    throw new Error('Les comptes de démonstration sont interdits en production');
  }
}

/** Refuse toute base qui n'est pas locale : le jeu de démonstration ne doit jamais alimenter une base partagée ou distante. */
export function assertLocalDatabase(env: NodeJS.ProcessEnv = process.env): void {
  const url = env.DATABASE_URL ?? '';
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error('DATABASE_URL est absente ou illisible : impossible de vérifier que la base est locale');
  }
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
    throw new Error(`Le jeu de démonstration est réservé aux bases locales (hôte « ${host} » refusé)`);
  }
}

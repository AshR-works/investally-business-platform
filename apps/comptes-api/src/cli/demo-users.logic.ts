import { randomBytes } from 'node:crypto';
import { PLATEFORMES, Plateforme, RoleCode, peutEntrerAvecRoles, resolveGrants } from '@investally/acces';

/** Compte de démonstration : adresse (domaine .test réservé, jamais joignable), nom fictif, rôle et responsable. */
export interface DemoUser {
  email: string;
  name: string;
  role: RoleCode;
  /** Rôles ajoutés au rôle métier (ex. « Manager d'équipe », D84, qui s'ajoute au rôle de la personne). */
  extraRoles?: readonly RoleCode[];
  /** Adresse du responsable hiérarchique (sert aux portées « équipe »), à créer avant. */
  managerEmail?: string;
  /**
   * Ce que le compte peut faire dans chaque plateforme où il entre, en clair, pour le fichier des comptes de démonstration.
   * Une entrée par plateforme ouverte par ses rôles, ni plus ni moins (vérifié par les tests contre le catalogue des droits).
   */
  acces: Partial<Record<Plateforme, string>>;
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
  {
    email: `admin2@${domain}`,
    name: 'Alice Seconde Administratrice',
    role: RoleCode.AccountsAdmin,
    acces: {
      ADMINISTRATION: 'Administrateur des comptes : comptes, rôles, droits, exports et supervision ; validation à deux pour les actions sensibles',
      FINANCE: 'Création des comptes du plan (D116) : plan de comptes et bouton « Nouveau compte », sans écritures ni éditions',
    },
  },
  // D93 (CPT4-4, CPT4-5) : le superviseur (lecture seule) et un compte de secours de démonstration, dont chaque connexion alerte.
  {
    email: `superviseur@${domain}`,
    name: 'Sacha Superviseur',
    role: RoleCode.Supervisor,
    acces: { ADMINISTRATION: "Superviseur, lecture seule : sessions ouvertes, connexions, refus d'accès, journal des comptes, état des services" },
  },
  {
    email: `secours@${domain}`,
    name: 'Compte de secours (démonstration)',
    role: RoleCode.EmergencyAdmin,
    acces: {
      ADMINISTRATION:
        "Compte de secours : mêmes droits que l'administrateur des comptes ; chaque connexion affiche le bandeau rouge et envoie un e-mail d'alerte aux administrateurs",
      FINANCE: 'Création des comptes du plan (D116), comme l’administrateur des comptes',
    },
  },
  {
    email: `direction@${domain}`,
    name: 'Diane Direction',
    role: RoleCode.Direction,
    acces: {
      RH: 'Direction : lecture de tout le personnel (annuaire, fiches, contrats, absences, présences) ; ses propres absences et présences',
      CRM: "Direction : lecture de toute l'activité commerciale et d'Investudy, tableaux de bord et exports",
    },
  },
  // Responsable de l'équipe commerciale dans l'organigramme RH ET manager d'équipe (D84) : il valide les absences et trace les présences de ses collaborateurs directs.
  {
    email: `commercial@${domain}`,
    name: 'Hugo Responsable Commercial',
    role: RoleCode.HeadOfSales,
    extraRoles: [RoleCode.TeamManager],
    acces: {
      RH: "Responsable commercial et manager d'équipe : fiches, présences et absences de son équipe, validation des congés de son équipe ; ses propres demandes",
      CRM: "Responsable commercial : gestion de l'activité commerciale de son équipe, lecture des opportunités de tous",
    },
  },
  {
    email: `compte1@${domain}`,
    name: 'Camille Chargée de Compte',
    role: RoleCode.AccountManager,
    managerEmail: `commercial@${domain}`,
    acces: {
      RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences',
      CRM: 'Chargé de compte : ses propres entreprises, contacts, offres, rendez-vous et opportunités ; inscriptions Investudy',
    },
  },
  {
    email: `compte2@${domain}`,
    name: 'Karim Chargé de Compte',
    role: RoleCode.AccountManager,
    managerEmail: `commercial@${domain}`,
    acces: {
      RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences',
      CRM: 'Chargé de compte : ses propres entreprises, contacts, offres, rendez-vous et opportunités ; inscriptions Investudy',
    },
  },
  {
    email: `compte3@${domain}`,
    name: 'Estelle Chargée de Compte',
    role: RoleCode.AccountManager,
    managerEmail: `commercial@${domain}`,
    acces: {
      RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences',
      CRM: 'Chargé de compte : ses propres entreprises, contacts, offres, rendez-vous et opportunités ; inscriptions Investudy',
    },
  },
  {
    email: `investudy@${domain}`,
    name: 'Inès Responsable Investudy',
    role: RoleCode.TrainingManager,
    acces: {
      RH: 'Responsable Investudy : annuaire, fiches de son équipe ; ses propres absences et présences',
      CRM: 'Responsable Investudy : gestion complète des formations, sessions, apprenants, évaluations et certificats',
    },
  },
  {
    email: `formateur@${domain}`,
    name: 'Franck Formateur',
    role: RoleCode.Trainer,
    managerEmail: `investudy@${domain}`,
    acces: { RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences', CRM: 'Formateur : ses propres sessions et leurs apprenants' },
  },
  {
    email: `support@${domain}`,
    name: 'Sonia Support',
    role: RoleCode.Support,
    acces: {
      RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences',
      CRM: 'Support : lecture des entreprises, contacts, apprenants, inscriptions et sessions',
    },
  },
  {
    email: `finance@${domain}`,
    name: 'Félix Finance',
    role: RoleCode.Finance,
    extraRoles: [RoleCode.FinManager, RoleCode.FinSignatory],
    acces: {
      RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences',
      FINANCE:
        'Responsable financier et signataire : entrée dans la plateforme Finance (dossier, exercices, plan de comptes ; validation des écritures saisies par d’autres, R1c-2)',
      CRM: 'Finance : agréments et commissions (honorer, libérer), lecture des entreprises et des facilitateurs',
    },
  },
  // Plateforme Finance (D98, D100) : fonctions seules, sans rôle métier, pour essayer l'entrée réservée à la Finance et, plus tard, la séparation des tâches.
  {
    email: `comptable@${domain}`,
    name: 'Corinne Comptable',
    role: RoleCode.FinAccountant,
    acces: {
      FINANCE:
        'Comptable : entrée dans la plateforme Finance (dossier, exercices, plan de comptes ; saisie, contrepassation et validation des écritures des autres, R1c)',
    },
  },
  {
    email: `controle@${domain}`,
    name: 'Constant Contrôle',
    role: RoleCode.FinController,
    acces: {
      FINANCE: 'Contrôle, lecture seule : entrée dans la plateforme Finance (dossier, exercices, plan de comptes et écritures en lecture, R1b et R1c)',
    },
  },
  {
    email: `saisie@${domain}`,
    name: 'Salomé Saisie',
    role: RoleCode.FinClerk,
    acces: {
      FINANCE:
        'Saisie : entrée dans la plateforme Finance (dossier, exercices, plan de comptes ; saisie et contrepassation des écritures, validées par un autre, R1c)',
    },
  },
  {
    email: `demandeur@${domain}`,
    name: 'Denis Demandeur',
    role: RoleCode.FinRequester,
    extraRoles: [RoleCode.FinViewer],
    acces: {
      FINANCE: 'Demandeur et consultation : entrée dans la plateforme Finance (dossier, exercices, plan de comptes et écritures en lecture, R1b et R1c)',
    },
  },
  {
    email: `approbateur@${domain}`,
    name: 'Agathe Approbatrice',
    role: RoleCode.FinApprover,
    acces: { FINANCE: 'Approbateur : entrée dans la plateforme Finance (dossier, exercices, plan de comptes et écritures en lecture, R1b et R1c)' },
  },
  {
    email: `rh@${domain}`,
    name: 'Rita Ressources Humaines',
    role: RoleCode.Hr,
    acces: { RH: 'Ressources humaines : gestion complète du personnel (fiches, contrats, parcours, absences, présences), validation de toutes les absences' },
  },
  {
    email: `fiscalite@${domain}`,
    name: 'Théo Fiscalité',
    role: RoleCode.Tax,
    acces: { RH: 'Employé : annuaire, sa propre fiche, ses absences et ses présences' },
  },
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

/** Nom affiché de chaque plateforme dans le fichier des comptes de démonstration. */
const NOMS_DES_PLATEFORMES: Record<Plateforme, string> = {
  [Plateforme.Rh]: 'RH',
  [Plateforme.Finance]: 'Finance',
  [Plateforme.Crm]: 'CRM',
  [Plateforme.Assets]: 'Assets',
  [Plateforme.Administration]: 'Administration',
};

/** Adresse donnée quand la plateforme n'est pas lancée par la pile qui crée les comptes. */
export const PLATEFORME_NON_LANCEE = 'non lancée par cette pile : ce mot de passe ne sert pas ailleurs';

/** Une ligne du champ « info » : où le compte entre et ce qu'il peut y faire. */
export interface DemoAccess {
  application: string;
  adresse: string;
  type_acces: string;
}

/** Une ligne du fichier des comptes de démonstration (le mot de passe n'est écrit que dans ce fichier local). */
export interface DemoAccountEntry {
  info?: DemoAccess[];
  email: string;
  role: string;
  password: string;
}

/**
 * Lit les adresses des applications lancées par la pile : `RH=http://127.0.0.1:3002,ADMINISTRATION=http://127.0.0.1:3003`.
 * Vide : aucune adresse connue. Refuse une plateforme inconnue, un doublon ou une adresse qui n'est pas http(s).
 */
export function parseApplicationUrls(raw: string | undefined): ReadonlyMap<Plateforme, string> {
  const urls = new Map<Plateforme, string>();
  for (const pair of (raw ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)) {
    const at = pair.indexOf('=');
    const name = pair.slice(0, at).trim().toUpperCase();
    const url = pair.slice(at + 1).trim();
    if (at < 1 || !PLATEFORMES.includes(name as Plateforme))
      throw new Error(`DEMO_APPLICATION_URLS : plateforme inconnue « ${pair.slice(0, Math.max(at, 0))} »`);
    if (!/^https?:\/\/[^\s]+$/.test(url)) throw new Error(`DEMO_APPLICATION_URLS : adresse invalide pour ${name}`);
    if (urls.has(name as Plateforme)) throw new Error(`DEMO_APPLICATION_URLS : ${name} est donné deux fois`);
    urls.set(name as Plateforme, url);
  }
  return urls;
}

/** Plateformes où les rôles du compte le laissent entrer, selon le catalogue commun (même règle qu'à la connexion). */
export function plateformesDe(user: DemoUser): Plateforme[] {
  const roles = [user.role, ...(user.extraRoles ?? [])];
  const grants = roles.flatMap((role) => resolveGrants(role));
  return PLATEFORMES.filter((plateforme) => peutEntrerAvecRoles(roles, grants, plateforme));
}

/** Le champ « info » d'un compte : une ligne par plateforme où il entre, avec l'adresse si la pile la lance. */
export function demoAccountInfo(user: DemoUser, urls: ReadonlyMap<Plateforme, string>): DemoAccess[] {
  return plateformesDe(user).map((plateforme) => {
    const typeAcces = user.acces[plateforme];
    if (!typeAcces) throw new Error(`Accès de ${user.email} à ${plateforme} non décrit dans DEMO_USERS`);
    return { application: NOMS_DES_PLATEFORMES[plateforme], adresse: urls.get(plateforme) ?? PLATEFORME_NON_LANCEE, type_acces: typeAcces };
  });
}

/**
 * Recalcule le champ « info » de chaque compte de démonstration connu, placé en tête ; adresse, rôle et mot de passe
 * restent tels quels. Une ligne qui ne correspond à aucun compte de démonstration est laissée intacte.
 */
export function withDemoInfo(entries: readonly DemoAccountEntry[], urls: ReadonlyMap<Plateforme, string>): DemoAccountEntry[] {
  return entries.map((entry) => {
    const user = DEMO_USERS.find((u) => u.email === entry.email);
    if (!user) return entry;
    const { info: _ancien, ...rest } = entry;
    return { info: demoAccountInfo(user, urls), ...rest };
  });
}

/**
 * Rôles attendus d'un compte de démonstration qu'il n'a pas encore. Un compte créé par une version plus ancienne de la pile n'a
 * pas les rôles apparus depuis (ex. les rôles Finance, D100) : on les lui ajoute. On ne retire jamais un rôle : un essai
 * manuel (rôle ajouté depuis l'Administration) reste en place.
 */
export function rolesManquants(demo: DemoUser, actuels: readonly RoleCode[]): RoleCode[] {
  return [demo.role, ...(demo.extraRoles ?? [])].filter((role) => !actuels.includes(role));
}

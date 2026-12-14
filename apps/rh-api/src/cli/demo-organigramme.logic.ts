/**
 * Organigramme de démonstration de l'API RH (développement et recette SEULEMENT) : une fiche par compte de démonstration du
 * service des comptes (`apps/comptes-api/src/cli/demo-users.logic.ts`), liée à ce compte, plus deux fiches sans compte.
 * Les responsables précèdent leurs équipes. Noms et adresses fictifs (domaine `.test` réservé, jamais joignable).
 */
export interface DemoEmployee {
  key: string;
  lastName: string;
  firstName: string;
  jobTitle: string;
  department: string;
  /** Compte de démonstration à lier (adresse du service des comptes) ; absent : fiche sans compte. */
  account?: string;
  manager?: string;
  hiredOn: string;
}

const d = 'demo.investally.test';

export const DEMO_ORGANIGRAMME: readonly DemoEmployee[] = [
  {
    key: 'direction',
    lastName: 'Direction',
    firstName: 'Diane',
    jobTitle: 'Directrice générale',
    department: 'Direction',
    account: `direction@${d}`,
    hiredOn: '2021-01-04',
  },
  {
    key: 'commercial',
    lastName: 'Responsable Commercial',
    firstName: 'Hugo',
    jobTitle: 'Responsable commercial',
    department: 'Commercial',
    account: `commercial@${d}`,
    manager: 'direction',
    hiredOn: '2021-03-01',
  },
  {
    key: 'compte1',
    lastName: 'Chargée de Compte',
    firstName: 'Camille',
    jobTitle: 'Chargée de compte',
    department: 'Commercial',
    account: `compte1@${d}`,
    manager: 'commercial',
    hiredOn: '2022-02-14',
  },
  {
    key: 'compte2',
    lastName: 'Chargé de Compte',
    firstName: 'Karim',
    jobTitle: 'Chargé de compte',
    department: 'Commercial',
    account: `compte2@${d}`,
    manager: 'commercial',
    hiredOn: '2023-05-02',
  },
  {
    key: 'compte3',
    lastName: 'Chargée de Compte',
    firstName: 'Estelle',
    jobTitle: 'Chargée de compte',
    department: 'Commercial',
    account: `compte3@${d}`,
    manager: 'commercial',
    hiredOn: '2024-09-16',
  },
  {
    key: 'investudy',
    lastName: 'Responsable Investudy',
    firstName: 'Inès',
    jobTitle: 'Responsable Investudy',
    department: 'Investudy',
    account: `investudy@${d}`,
    manager: 'direction',
    hiredOn: '2021-06-07',
  },
  {
    key: 'formateur',
    lastName: 'Formateur',
    firstName: 'Franck',
    jobTitle: 'Formateur',
    department: 'Investudy',
    account: `formateur@${d}`,
    manager: 'investudy',
    hiredOn: '2022-10-03',
  },
  {
    key: 'support',
    lastName: 'Support',
    firstName: 'Sonia',
    jobTitle: 'Assistante support',
    department: 'Support',
    account: `support@${d}`,
    manager: 'direction',
    hiredOn: '2023-01-09',
  },
  {
    key: 'finance',
    lastName: 'Finance',
    firstName: 'Félix',
    jobTitle: 'Responsable financier',
    department: 'Finance',
    account: `finance@${d}`,
    manager: 'direction',
    hiredOn: '2021-02-01',
  },
  {
    key: 'rh',
    lastName: 'Ressources Humaines',
    firstName: 'Rita',
    jobTitle: 'Responsable RH',
    department: 'Ressources humaines',
    account: `rh@${d}`,
    manager: 'direction',
    hiredOn: '2021-04-12',
  },
  {
    key: 'fiscalite',
    lastName: 'Fiscalité',
    firstName: 'Théo',
    jobTitle: 'Fiscaliste',
    department: 'Finance',
    account: `fiscalite@${d}`,
    manager: 'finance',
    hiredOn: '2022-07-18',
  },
  {
    key: 'stagiaire',
    lastName: 'Stagiaire',
    firstName: 'Paul',
    jobTitle: 'Stagiaire commercial',
    department: 'Commercial',
    manager: 'compte1',
    hiredOn: '2026-09-01',
  },
  { key: 'accueil', lastName: 'Accueil', firstName: 'Nadia', jobTitle: "Chargée d'accueil", department: 'Support', manager: 'support', hiredOn: '2025-03-03' },
];

/** Adresse professionnelle fictive d'une fiche (unique, domaine réservé). */
export const workEmailOf = (e: DemoEmployee): string => `${e.key}.rh@${d}`;

/** Refuse la production et toute base non locale (mêmes garde-fous que les comptes de démonstration). */
export function assertDemoAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if ((env.NODE_ENV ?? 'development') === 'production') throw new Error("L'organigramme de démonstration est interdit en production");
  let host = '';
  try {
    host = new URL(env.DATABASE_URL ?? '').hostname;
  } catch {
    throw new Error('DATABASE_URL est absente ou illisible : impossible de vérifier que la base est locale');
  }
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host))
    throw new Error(`L'organigramme de démonstration est réservé aux bases locales (hôte « ${host} » refusé)`);
}

import type { IconName } from '@investally/ui/components/icon';
import { can } from '@investally/ui/lib/permissions';
import type { Profile } from '@investally/ui/lib/types';

/** Une entrée du menu de l'application Finance ; elle n'est proposée que si le profil a la permission (le serveur re-contrôle chaque requête). */
export interface FinanceNavItem {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  permission: string;
  /** Rubrique du menu (D125) ; l'accueil n'en a pas. */
  rubrique?: Rubrique;
  /** Phrase de la tuile de l'accueil. */
  description?: string;
}

export type Rubrique = 'Saisie' | 'Consultation' | 'Paramétrage';
export const RUBRIQUES: readonly Rubrique[] = ['Saisie', 'Consultation', 'Paramétrage'];

/**
 * Menu de l'application Finance (D100, R1a-1) : l'accueil, puis une entrée par module comptable, chacune derrière son propre droit
 * (société et exercices : R1b-2 ; écritures : R1c, D111 ; éditions : R1d ; tableau de bord : R1h, D134 ; plan de comptes : R1b-1, D109 ; codes de taxe : R1e-1b, D118 ; modèles d'écritures : D130 ; sociétés du groupe et habilitations : G-b, D127) ; aucune autre plateforme n'est listée ici (IW-1, D82).
 */
export const FINANCE_NAV: readonly FinanceNavItem[] = [
  { id: 'accueil', label: 'Accueil', href: '/', icon: 'grid', permission: 'finance.workspace.read' },
  {
    id: 'ecritures',
    label: 'Écritures',
    href: '/ecritures',
    icon: 'edit',
    permission: 'finance.entry.read',
    rubrique: 'Saisie',
    description: 'Pièces, brouillons, validation et contrepassation ; nouvelle pièce : F2.',
  },
  {
    id: 'tableau-de-bord',
    label: 'Tableau de bord',
    href: '/tableau-de-bord',
    icon: 'target',
    permission: 'finance.report.read',
    rubrique: 'Consultation',
    description: 'Trésorerie, résultat, TVA du mois et points d’attention.',
  },
  {
    id: 'editions',
    label: 'Éditions',
    href: '/editions',
    icon: 'chart',
    permission: 'finance.report.read',
    rubrique: 'Consultation',
    description: 'Journal, grand livre et balance ; exports PDF et Excel.',
  },
  {
    id: 'exercices',
    label: 'Société et exercices',
    href: '/exercices',
    icon: 'cal',
    permission: 'finance.fiscalyear.read',
    rubrique: 'Paramétrage',
    description: 'Identité de la société, exercices et périodes.',
  },
  {
    id: 'plan-comptable',
    label: 'Plan de comptes',
    href: '/plan-comptable',
    icon: 'doc',
    permission: 'finance.accounts.read',
    rubrique: 'Paramétrage',
    description: 'Comptes du plan SYSCOHADA de la société.',
  },
  {
    id: 'taxes',
    label: 'Codes de taxe',
    href: '/taxes',
    icon: 'card',
    permission: 'finance.taxes.read',
    rubrique: 'Paramétrage',
    description: 'Codes de taxe et taux datés.',
  },
  {
    id: 'modeles',
    label: 'Modèles d’écritures',
    href: '/modeles',
    icon: 'edit',
    permission: 'finance.templates.manage',
    rubrique: 'Paramétrage',
    description: 'Pièces types de la société, proposées dans la saisie.',
  },
  {
    id: 'societes',
    label: 'Sociétés du groupe',
    href: '/societes',
    icon: 'building',
    permission: 'finance.companies.manage',
    rubrique: 'Paramétrage',
    description: 'Sociétés rattachées à Investally et habilitations.',
  },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): FinanceNavItem[] => FINANCE_NAV.filter((item) => can(profile, item.permission));

/** Entrées visibles regroupées par rubrique (D125), dans l'ordre des rubriques ; une rubrique vide n'apparaît pas. */
export function navParRubrique(items: readonly FinanceNavItem[]): { rubrique: Rubrique; items: FinanceNavItem[] }[] {
  return RUBRIQUES.map((rubrique) => ({ rubrique, items: items.filter((i) => i.rubrique === rubrique) })).filter((g) => g.items.length > 0);
}

/** Ordre des rôles pour l'en-tête (D125) : le rôle principal est le premier détenu ; la liste complète est dans « Mon compte ». */
export const ORDRE_DES_ROLES: readonly string[] = [
  'FIN_MANAGER',
  'FIN_CONTROLLER',
  'FIN_ACCOUNTANT',
  'FIN_SIGNATORY',
  'FIN_APPROVER',
  'FIN_CLERK',
  'FIN_REQUESTER',
  'FIN_VIEWER',
  'ACCOUNTS_ADMIN',
  'EMERGENCY_ADMIN',
  'SUPER_ADMIN',
];
export function rolePrincipal(roles: readonly string[]): { principal: string | null; autres: number } {
  const tries = [...roles].sort((a, b) => rang(a) - rang(b));
  return { principal: tries[0] ?? null, autres: Math.max(tries.length - 1, 0) };
}
const rang = (role: string): number => {
  const i = ORDRE_DES_ROLES.indexOf(role);
  return i === -1 ? ORDRE_DES_ROLES.length : i;
};

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly FinanceNavItem[], pathname: string): FinanceNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

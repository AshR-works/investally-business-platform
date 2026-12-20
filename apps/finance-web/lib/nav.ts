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
}

/**
 * Menu de l'application Finance (D100, R1a-1) : l'accueil, puis une entrée par module comptable, chacune derrière son propre droit
 * (dossier et exercices : R1b-2 ; écritures : R1c, D111 ; éditions : R1d ; plan de comptes : R1b-1, D109 ; codes de taxe : R1e-1b, D118 ; sociétés du groupe et habilitations : G-b, D127) ; aucune autre plateforme n'est listée ici (IW-1, D82).
 */
export const FINANCE_NAV: readonly FinanceNavItem[] = [
  { id: 'accueil', label: 'Accueil', href: '/', icon: 'grid', permission: 'finance.workspace.read' },
  { id: 'exercices', label: 'Dossier et exercices', href: '/exercices', icon: 'cal', permission: 'finance.fiscalyear.read' },
  { id: 'ecritures', label: 'Écritures', href: '/ecritures', icon: 'edit', permission: 'finance.entry.read' },
  { id: 'editions', label: 'Éditions', href: '/editions', icon: 'chart', permission: 'finance.report.read' },
  { id: 'plan-comptable', label: 'Plan de comptes', href: '/plan-comptable', icon: 'doc', permission: 'finance.accounts.read' },
  { id: 'taxes', label: 'Codes de taxe', href: '/taxes', icon: 'card', permission: 'finance.taxes.read' },
  { id: 'societes', label: 'Sociétés du groupe', href: '/societes', icon: 'building', permission: 'finance.companies.manage' },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): FinanceNavItem[] => FINANCE_NAV.filter((item) => can(profile, item.permission));

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly FinanceNavItem[], pathname: string): FinanceNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

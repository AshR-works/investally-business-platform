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
 * Menu de l'application Finance (D100, R1a-1) : l'accueil seulement. Les entrées comptables (plan de comptes, journaux, pièces…)
 * s'ajoutent avec chaque module, chacune derrière son propre droit ; aucune autre plateforme n'est listée ici (IW-1, D82).
 */
export const FINANCE_NAV: readonly FinanceNavItem[] = [
  { id: 'accueil', label: 'Accueil', href: '/', icon: 'grid', permission: 'finance.workspace.read' },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): FinanceNavItem[] => FINANCE_NAV.filter((item) => can(profile, item.permission));

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly FinanceNavItem[], pathname: string): FinanceNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

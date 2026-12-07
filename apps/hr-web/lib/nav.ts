import type { IconName } from '@investally/ui/components/icon';
import { can, canAll } from '@investally/ui/lib/permissions';
import type { Profile } from '@investally/ui/lib/types';

/** Une entrée du menu de l'application RH ; elle n'est proposée que si le profil a la permission (le serveur re-contrôle chaque requête). */
export interface HrNavItem {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  permission: string;
  /** Vrai si la permission doit porter sur tout le personnel (portée « ALL »), pas seulement sur soi ou son équipe. */
  allScope: boolean;
}

/**
 * Menu de l'application RH (V1, D81) : annuaire, personnel, organigramme, absences, présences. Les présences reviennent avec le
 * manager d'équipe (D83, D84, RH-5b) ; les contrats et les parcours ne sont pas repris (D191) ; aucune autre plateforme n'est listée ici.
 */
export const HR_NAV: readonly HrNavItem[] = [
  { id: 'directory', label: 'Annuaire', href: '/', icon: 'users', permission: 'hr.directory.read', allScope: false },
  { id: 'employees', label: 'Personnel', href: '/employees', icon: 'brief', permission: 'hr.employee.read', allScope: true },
  { id: 'org-chart', label: 'Organigramme', href: '/org-chart', icon: 'building', permission: 'hr.directory.read', allScope: false },
  { id: 'leave', label: 'Absences et congés', href: '/leave', icon: 'cal', permission: 'hr.leave.read', allScope: false },
  { id: 'presences', label: 'Présences', href: '/presences', icon: 'grid', permission: 'hr.presence.read', allScope: false },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): HrNavItem[] =>
  HR_NAV.filter((item) => (item.allScope ? canAll(profile, item.permission) : can(profile, item.permission)));

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly HrNavItem[], pathname: string): HrNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

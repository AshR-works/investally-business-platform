import type { IconName } from '@investally/ui/components/icon';
import { can } from '@investally/ui/lib/permissions';
import type { Profile } from '@investally/ui/lib/types';

/** Une entrée du menu de l'application Administration ; elle n'est proposée que si le profil a la permission (le serveur re-contrôle chaque requête). */
export interface AdminNavItem {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  permission: string;
}

/**
 * Menu de l'application Administration (CPT-3b) : comptes (invitation, statut, rôles, second facteur, mot de passe, sessions), catalogue
 * des droits, exports d'administration, demandes de validation à deux (D93). Aucun écran métier ni aucune autre plateforme n'est listé ici (IW-1, D82).
 */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { id: 'users', label: 'Utilisateurs', href: '/', icon: 'users', permission: 'iam.user.read' },
  { id: 'requests', label: 'Demandes', href: '/requests', icon: 'alert', permission: 'iam.user.read' },
  { id: 'rights', label: 'Droits', href: '/rights', icon: 'shield', permission: 'iam.role.read' },
  { id: 'exports', label: 'Exports', href: '/exports', icon: 'download', permission: 'iam.export.read' },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): AdminNavItem[] => ADMIN_NAV.filter((item) => can(profile, item.permission));

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly AdminNavItem[], pathname: string): AdminNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

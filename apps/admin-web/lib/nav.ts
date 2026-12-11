import type { IconName } from '@investally/ui/components/icon';
import { can, canAll } from '@investally/ui/lib/permissions';
import type { Profile } from '@investally/ui/lib/types';

/** Une entrée du menu de l'application Administration ; elle n'est proposée que si le profil a la permission (le serveur re-contrôle chaque requête). */
export interface AdminNavItem {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  permission: string;
  /** Portée exigée (« Tous ») quand la permission existe aussi en portée « Propre » chez d'autres comptes. */
  scope?: 'ALL';
}

/**
 * Menu de l'application Administration (CPT-3b) : comptes (invitation, statut, rôles, second facteur, mot de passe, sessions), catalogue
 * des droits, exports d'administration, demandes de validation à deux et supervision (D93). Aucun écran métier ni aucune autre plateforme n'est listé ici (IW-1, D82).
 */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { id: 'users', label: 'Utilisateurs', href: '/', icon: 'users', permission: 'iam.user.read' },
  { id: 'requests', label: 'Demandes', href: '/requests', icon: 'alert', permission: 'iam.user.read' },
  { id: 'rights', label: 'Droits', href: '/rights', icon: 'shield', permission: 'iam.role.read' },
  { id: 'exports', label: 'Exports', href: '/exports', icon: 'download', permission: 'iam.export.read' },
  // D93 (CPT4-4) : lecture seule, pour le superviseur et les administrateurs des comptes.
  { id: 'supervision', label: 'Supervision', href: '/supervision', icon: 'eye', permission: 'audit.log.read', scope: 'ALL' },
];

/** Entrées du menu visibles pour ce profil. */
export const visibleNav = (profile: Profile | null): AdminNavItem[] =>
  ADMIN_NAV.filter((item) => (item.scope === 'ALL' ? canAll(profile, item.permission) : can(profile, item.permission)));

/**
 * Page d'accueil du profil : la liste des utilisateurs si le profil la voit, sinon la première entrée du menu (le
 * superviseur arrive sur la supervision), `null` si aucune.
 */
export const homeFor = (profile: Profile | null): string | null => visibleNav(profile)[0]?.href ?? null;

/** Entrée du menu correspondant à l'adresse courante (la plus longue qui la préfixe ; « / » seulement pour l'accueil). */
export function activeNav(items: readonly AdminNavItem[], pathname: string): AdminNavItem | undefined {
  return [...items]
    .filter((item) => (item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

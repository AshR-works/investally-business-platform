import { Plateforme, RoleCode } from '@investally/acces';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Durées d'une session : jeton d'accès, inactivité maximale, durée absolue (plus courtes pour les rôles privilégiés).
 * Service des comptes (IW-3, D86) : déconnexion après 3 h d'inactivité, 1 h pour la Finance ; durées absolues inchangées.
 */
export interface SessionPolicy {
  /** Durée de vie du jeton d'accès. */
  accessTokenMs: number;
  /** Inactivité maximale avant expiration de la session. */
  idleMs: number;
  /** Durée absolue, quelle que soit l'activité. */
  absoluteMs: number;
}

/** Rôles à durée absolue réduite (décision du 2026-10-20, SECURITY.md §2.2). */
export const PRIVILEGED_ROLES: ReadonlySet<RoleCode> = new Set([
  RoleCode.SuperAdmin,
  RoleCode.AccountsAdmin,
  RoleCode.EmergencyAdmin,
  RoleCode.Supervisor,
  RoleCode.Direction,
  RoleCode.Finance,
]);

/** Inactivité maximale d'une session (IW-3). */
export const IDLE_MS = 3 * HOUR;
/** Inactivité maximale d'une session de la plateforme Finance (IW-3). */
export const FINANCE_IDLE_MS = 1 * HOUR;

export const STANDARD_POLICY: SessionPolicy = { accessTokenMs: 15 * MINUTE, idleMs: IDLE_MS, absoluteMs: 7 * DAY };
export const PRIVILEGED_POLICY: SessionPolicy = { accessTokenMs: 15 * MINUTE, idleMs: IDLE_MS, absoluteMs: 12 * HOUR };

/** Un utilisateur cumulant plusieurs rôles reçoit la politique la plus stricte ; la Finance a une inactivité plus courte. */
export function sessionPolicyFor(roles: readonly RoleCode[], plateforme: Plateforme): SessionPolicy {
  const base = roles.some((role) => PRIVILEGED_ROLES.has(role)) ? PRIVILEGED_POLICY : STANDARD_POLICY;
  return plateforme === Plateforme.Finance ? { ...base, idleMs: FINANCE_IDLE_MS } : base;
}

/** Vrai si l'un des rôles est privilégié (administrateurs, Direction, Finance) : sa session absolue est plus courte. */
export function hasPrivilegedRole(roles: readonly RoleCode[]): boolean {
  return roles.some((role) => PRIVILEGED_ROLES.has(role));
}

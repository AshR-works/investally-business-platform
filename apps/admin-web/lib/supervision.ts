import type { Tone } from '@investally/ui/components/data/badge';
import { roleLabel } from '@investally/ui/lib/permissions';

/**
 * Supervision (D93, CPT4-4) : lecture seule des sessions ouvertes, des connexions, des refus d'accès, du journal des
 * comptes et de l'état des services. Superviseur et administrateurs des comptes. Le serveur fait foi : ces écrans
 * n'affichent que ce qu'il renvoie.
 */
export interface SupervisedPerson {
  id: string;
  email: string;
  displayName: string;
}

export interface ActiveSession {
  id: string;
  user: SupervisedPerson;
  plateforme: string;
  ipAddress: string;
  device: string;
  riskLevel: string;
  mfaVerified: boolean;
  loggedInAt: string;
  lastSeenAt: string;
}

export interface SupervisionEvent {
  id: string;
  at: string;
  action: string;
  user: SupervisedPerson | null;
  entityType: string;
  entityId: string;
  ipAddress: string;
  device: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
}

export interface EventPage {
  items: SupervisionEvent[];
  nextBefore: string | null;
  windowDays: number;
}
export interface ServiceStatus {
  service: string;
  status: 'UP' | 'DOWN';
  latencyMs: number | null;
}

export interface EmergencyAlertView {
  id: string;
  occurredAt: string;
  plateforme: string;
  ipAddress: string;
  device: string;
  user: SupervisedPerson | null;
}

/** Les cinq vues, dans l'ordre du sous-menu ; chacune exige la permission que le serveur contrôle aussi. */
export const SUPERVISION_VIEWS = [
  { id: 'sessions', label: 'Sessions ouvertes', href: '/supervision', permission: 'iam.session.read' },
  { id: 'logins', label: 'Connexions', href: '/supervision/connexions', permission: 'iam.session.read' },
  { id: 'denials', label: 'Refus d’accès', href: '/supervision/refus', permission: 'audit.log.read' },
  { id: 'journal', label: 'Journal des comptes', href: '/supervision/journal', permission: 'audit.log.read' },
  { id: 'services', label: 'État des services', href: '/supervision/services', permission: 'audit.log.read' },
] as const;

const PLATEFORMES: Record<string, string> = { RH: 'RH', FINANCE: 'Finances', CRM: 'CRM', ASSETS: 'Assets', ADMINISTRATION: 'Administration' };
export const plateformeLabel = (code: unknown): string => (typeof code === 'string' ? (PLATEFORMES[code] ?? code) : '—');

const SERVICES: Record<string, string> = { COMPTES: 'Service des comptes', RH: 'API RH', FINANCE: 'API Finances', CRM: 'API CRM', ASSETS: 'API Assets' };
export const serviceLabel = (code: string): string => SERVICES[code] ?? code;

export const RISK: Record<string, { label: string; tone: Tone }> = {
  LOW: { label: 'Faible', tone: 'ok' },
  MEDIUM: { label: 'Moyen', tone: 'warn' },
  HIGH: { label: 'Élevé', tone: 'bad' },
};

/** Date et heure lisibles (heure de l'appareil). */
export const when = (iso: string | null | undefined): string => (iso ? new Date(iso).toLocaleString('fr-FR') : '—');

/** Personne citée : nom et adresse, ou mention neutre quand le compte est inconnu ou supprimé. */
export const personLabel = (person: SupervisedPerson | null): string => (person ? `${person.displayName} (${person.email})` : 'Compte inconnu ou supprimé');

const FAILURE_REASONS: Record<string, string> = {
  UNKNOWN_USER: 'adresse inconnue',
  BAD_PASSWORD: 'mot de passe incorrect',
  LOCKED: 'compte verrouillé',
  NOT_ACTIVE: 'compte inactif',
  PLATFORM_NOT_GRANTED: 'plateforme non autorisée',
};

/** Connexion : réussie ou échouée, avec la raison de l'échec et la plateforme. */
export function describeLogin(event: SupervisionEvent): { result: string; tone: Tone; detail: string } {
  const value = event.newValue ?? {};
  const plateforme = plateformeLabel(value.plateforme);
  if (event.action === 'LOGIN') return { result: 'Réussie', tone: 'ok', detail: `Plateforme ${plateforme}` };
  const reason = typeof value.reason === 'string' ? value.reason : '';
  const why = reason.startsWith('MFA_') ? 'second facteur incorrect' : (FAILURE_REASONS[reason] ?? 'échec');
  return { result: 'Échouée', tone: 'bad', detail: `${why[0].toUpperCase()}${why.slice(1)}${value.plateforme ? ` · plateforme ${plateforme}` : ''}` };
}

/** Refus d'accès : la permission demandée et la raison (portée insuffisante, mauvaise plateforme, droit absent). */
export function describeDenial(event: SupervisionEvent): string {
  const value = event.newValue ?? {};
  const permission = typeof value.permission === 'string' ? value.permission : event.entityId;
  if (value.plateformeRequise !== undefined)
    return `${permission} : depuis ${plateformeLabel(value.plateforme)}, réservé à ${plateformeLabel(value.plateformeRequise)}`;
  if (value.requiredScope) return `${permission} : portée « ${String(value.grantedScope ?? 'aucune')} », « ${String(value.requiredScope)} » exigée`;
  return `${permission} : droit absent`;
}

const ACTIONS: Record<string, string> = {
  CREATE: 'Création',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
  ROLE_CHANGE: 'Changement de rôles',
  SESSION_REVOKE: 'Coupure de sessions',
  PASSWORD_RESET: 'Réinitialisation du mot de passe',
  PASSWORD_CHANGE: 'Changement de mot de passe',
  MFA_CHANGE: 'Second facteur',
  EXPORT: 'Export',
};
const EVENTS: Record<string, string> = {
  emergency_login: 'Connexion du compte de secours',
  emergency_alert_notified: 'Alerte de secours envoyée',
  emergency_alert_acknowledged: 'Alerte de secours acquittée',
  invitation_email_failed: 'E-mail d’invitation non remis',
};
const ENTITIES: Record<string, string> = {
  User: 'Compte',
  AdminRequest: 'Demande à deux',
  EmergencyAlert: 'Alerte de secours',
  UserSession: 'Session',
  Permission: 'Droit',
};

/** Ligne du journal des comptes : action, objet et, s'il y en a, le changement de rôles ou le statut. */
export function describeJournal(event: SupervisionEvent): { action: string; detail: string } {
  const value = event.newValue ?? {};
  const old = event.oldValue ?? {};
  const named = typeof value.event === 'string' ? EVENTS[value.event] : undefined;
  const action = named ?? ACTIONS[event.action] ?? event.action;
  const parts = [ENTITIES[event.entityType] ?? event.entityType];
  if (Array.isArray(value.roles)) {
    const before = Array.isArray(old.roles) ? (old.roles as string[]).map(roleLabel).join(', ') : null;
    parts.push(`${before ? `${before} → ` : ''}${(value.roles as string[]).map(roleLabel).join(', ') || 'aucun rôle'}`);
  }
  if (typeof value.status === 'string') parts.push(`statut ${value.status.toLowerCase()}`);
  if (typeof value.kind === 'string') parts.push(String(value.kind).toLowerCase().replace('_', ' '));
  return { action, detail: parts.join(' · ') };
}

/** Résumé de l'état des services pour l'annonce de la page. */
export function servicesSummary(services: readonly ServiceStatus[]): string {
  const down = services.filter((s) => s.status === 'DOWN');
  if (services.length === 0) return 'Aucun service vérifié.';
  return down.length === 0
    ? 'Tous les services répondent.'
    : `${down.length} service${down.length > 1 ? 's' : ''} en panne : ${down.map((s) => serviceLabel(s.service)).join(', ')}.`;
}

/** Le bandeau propose l'acquittement aux administrateurs des comptes, jamais au compte de secours pour sa propre alerte. */
export const canAcknowledge = (alert: EmergencyAlertView, userId: string | undefined, canUpdateUsers: boolean): boolean =>
  canUpdateUsers && userId !== undefined && alert.user?.id !== userId;

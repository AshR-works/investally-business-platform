import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, Clock } from '@investally/noyau';
import { Plateforme } from '@investally/acces';
import { AuditAction } from '../../../audit';

/**
 * Supervision (D93, CPT4-4 option C) : lecture seule, pour le superviseur et les administrateurs des comptes. Sessions
 * ouvertes, connexions, refus d'accès, journal des actions sur les comptes et état des services : qui, quand, d'où, sur
 * quelle plateforme. Jamais une donnée métier : le service des comptes n'en détient aucune.
 */

/** Fenêtre de lecture du journal : 90 jours, comme l'historique personnel des connexions. */
export const SUPERVISION_WINDOW_DAYS = 90;
export const SUPERVISION_DEFAULT_LIMIT = 50;
export const SUPERVISION_MAX_LIMIT = 100;
/** Au plus 500 sessions ouvertes affichées : au-delà, l'écran le signale (`truncated`). */
export const ACTIVE_SESSIONS_LIMIT = 500;

/** Flux du journal lisibles par la supervision, et les actions qu'ils regroupent. */
export type SupervisionStream = 'logins' | 'denials' | 'journal';

export const ACTIONS_OF_STREAM: Readonly<Record<SupervisionStream, readonly AuditAction[]>> = {
  logins: [AuditAction.Login, AuditAction.LoginFailed],
  denials: [AuditAction.AccessDenied],
  // Actions sur les comptes : création, modification, rôles, coupures, réinitialisations, exports, alertes de secours.
  journal: [
    AuditAction.Create,
    AuditAction.Update,
    AuditAction.Delete,
    AuditAction.RoleChange,
    AuditAction.SessionRevoke,
    AuditAction.PasswordReset,
    AuditAction.PasswordChange,
    AuditAction.MfaChange,
    AuditAction.Export,
  ],
};

/** Personne citée : nom et adresse du compte, s'il existe encore. */
export interface SupervisedPerson {
  id: string;
  email: string;
  displayName: string;
}

export interface ActiveSessionRow {
  id: string;
  user: SupervisedPerson;
  plateforme: Plateforme;
  ipAddress: string;
  device: string;
  riskLevel: string;
  mfaVerified: boolean;
  loggedInAt: Date;
  lastSeenAt: Date;
}

export interface SupervisionEventRow {
  id: string;
  at: Date;
  action: AuditAction;
  /** Auteur de l'action (ou compte qui tente de se connecter) ; `null` pour une adresse inconnue ou un compte supprimé. */
  user: SupervisedPerson | null;
  entityType: string;
  entityId: string;
  ipAddress: string;
  device: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
}

/** Port de lecture : sélectionne ses colonnes une à une (jamais de secret). */
export interface SupervisionReader {
  activeSessions(now: Date, limit: number): Promise<ActiveSessionRow[]>;
  events(query: { actions: readonly AuditAction[]; since: Date; before?: Date; limit: number }): Promise<SupervisionEventRow[]>;
}

export const SUPERVISION_READER = Symbol('SupervisionReader');

/** État d'un service : il répond ou non, et en combien de temps. */
export interface ServiceStatus {
  service: string;
  status: 'UP' | 'DOWN';
  latencyMs: number | null;
}

/** Port de la sonde des services : le service des comptes (sa base) et les services déclarés (`SERVICE_HEALTH_URLS`). */
export interface ServiceProbe {
  check(): Promise<ServiceStatus[]>;
}

export const SERVICE_PROBE = Symbol('ServiceProbe');

/** Sessions ouvertes de tous les comptes, sur toutes les plateformes, les plus récentes d'abord. */
@Injectable()
export class ListActiveSessionsHandler {
  constructor(
    @Inject(SUPERVISION_READER) private readonly reader: SupervisionReader,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute() {
    const rows = await this.reader.activeSessions(this.clock.now(), ACTIVE_SESSIONS_LIMIT + 1);
    const page = rows.slice(0, ACTIVE_SESSIONS_LIMIT);
    return {
      items: page.map((r) => ({ ...r, loggedInAt: r.loggedInAt.toISOString(), lastSeenAt: r.lastSeenAt.toISOString() })),
      truncated: rows.length > ACTIVE_SESSIONS_LIMIT,
    };
  }
}

/** Une page d'un flux du journal, bornée à 90 jours, du plus récent au plus ancien ; `nextBefore` est le curseur suivant. */
@Injectable()
export class ListSupervisionEventsHandler {
  constructor(
    @Inject(SUPERVISION_READER) private readonly reader: SupervisionReader,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(query: { stream: SupervisionStream; before?: Date; limit?: number }) {
    const limit = Math.min(Math.max(query.limit ?? SUPERVISION_DEFAULT_LIMIT, 1), SUPERVISION_MAX_LIMIT);
    const since = new Date(this.clock.now().getTime() - SUPERVISION_WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const rows = await this.reader.events({ actions: ACTIONS_OF_STREAM[query.stream], since, before: query.before, limit: limit + 1 });
    const page = rows.slice(0, limit);
    return {
      items: page.map((r) => ({ ...r, at: r.at.toISOString() })),
      nextBefore: rows.length > limit ? page[page.length - 1].at.toISOString() : null,
      windowDays: SUPERVISION_WINDOW_DAYS,
    };
  }
}

/** État des services, vérifié à la demande. */
@Injectable()
export class CheckServicesHandler {
  constructor(
    @Inject(SERVICE_PROBE) private readonly probe: ServiceProbe,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute() {
    const checkedAt = this.clock.now().toISOString();
    return { checkedAt, services: await this.probe.check() };
  }
}

import { Inject, Injectable, Logger } from '@nestjs/common';
import { ActorContext, CLOCK, Clock, DomainError, ID_GENERATOR, IdGenerator, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { Plateforme } from '@investally/acces';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../../audit';
import { EMAIL_SENDER, EmailSender } from '../../../notifications';
import { EMERGENCY_ALERT_REPOSITORY, EmergencyAlert, EmergencyAlertRepository, OpenEmergencyAlert } from '../../domain/emergency-alert';

/** Le bandeau montre au plus 50 alertes en cours : au-delà, la situation est de toute façon à traiter. */
const OPEN_ALERTS_LIMIT = 50;

/** Connexion du compte de secours, telle que l'enregistre la connexion. */
export interface EmergencyLogin {
  userId: string;
  sessionId: string;
  plateforme: Plateforme;
  actor: ActorContext;
  now: Date;
}

/** Alerte créée, à notifier après la validation de la transaction. */
export interface RaisedAlert {
  id: string;
  userId: string;
  plateforme: Plateforme;
  ipAddress: string;
  device: string;
  occurredAt: Date;
}

/** Contenu de l'e-mail d'alerte : aucun lien, aucune donnée métier ; le moment, la plateforme et la provenance. */
export function emergencyAlertEmail(recipientName: string, alert: RaisedAlert): { subject: string; text: string } {
  const when = alert.occurredAt.toISOString().replace('T', ' ').slice(0, 16);
  return {
    subject: 'Alerte : connexion du compte de secours',
    text: [
      `Bonjour ${recipientName},`,
      '',
      'Le compte de secours de la plateforme Investally vient de se connecter.',
      `Date et heure (UTC) : ${when}`,
      `Plateforme : ${alert.plateforme}`,
      `Adresse IP : ${alert.ipAddress}`,
      `Appareil : ${alert.device}`,
      '',
      "Si cette connexion n'était pas prévue, désactivez le compte de secours depuis l'Administration et prévenez la Direction.",
      "L'alerte reste affichée dans l'Administration jusqu'à ce qu'un administrateur l'acquitte.",
    ].join('\n'),
  };
}

/**
 * Alerte à chaque connexion du compte de secours (D93, CPT4-5 option C) : une ligne d'audit et une alerte en base
 * (dans la transaction de la connexion : pas de connexion sans alerte), puis un e-mail à chaque compte d'administration
 * actif (hors transaction : jamais d'appel externe pendant qu'une transaction est ouverte). Un e-mail en échec ne bloque
 * pas la connexion : il est audité, et le bandeau reste la garantie.
 */
@Injectable()
export class EmergencyAccessAlerter {
  private readonly logger = new Logger(EmergencyAccessAlerter.name);

  constructor(
    @Inject(EMERGENCY_ALERT_REPOSITORY) private readonly alerts: EmergencyAlertRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(EMAIL_SENDER) private readonly email: EmailSender,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
  ) {}

  /** À appeler DANS la transaction de la connexion. */
  async raise(login: EmergencyLogin): Promise<RaisedAlert> {
    const alert = EmergencyAlert.raise({
      id: this.ids.next(),
      userId: login.userId,
      sessionId: login.sessionId,
      plateforme: login.plateforme,
      ipAddress: login.actor.ipAddress,
      device: login.actor.device,
      occurredAt: login.now,
    });
    await this.alerts.save(alert);
    await this.audit.record({
      actor: { ...login.actor, userId: login.userId, sessionId: login.sessionId },
      module: 'iam',
      entityType: 'EmergencyAlert',
      entityId: alert.id,
      action: AuditAction.Create,
      newValue: { event: 'emergency_login', sessionId: login.sessionId, plateforme: login.plateforme },
    });
    return {
      id: alert.id,
      userId: login.userId,
      plateforme: login.plateforme,
      ipAddress: login.actor.ipAddress,
      device: login.actor.device,
      occurredAt: login.now,
    };
  }

  /** À appeler APRÈS la transaction : un e-mail par destinataire ; le bilan est audité. Ne lève jamais d'exception. */
  async notify(alert: RaisedAlert, actor: ActorContext): Promise<void> {
    try {
      const recipients = await this.alerts.recipients(alert.userId);
      let sent = 0;
      for (const recipient of recipients) {
        const result = await this.email.send({ to: recipient.email, ...emergencyAlertEmail(recipient.displayName, alert) });
        if (result.ok) sent++;
      }
      await this.audit.record({
        actor: { ...actor, userId: alert.userId },
        module: 'iam',
        entityType: 'EmergencyAlert',
        entityId: alert.id,
        action: AuditAction.Update,
        newValue: { event: 'emergency_alert_notified', recipients: recipients.length, sent, failed: recipients.length - sent },
      });
    } catch (error) {
      // La connexion a déjà eu lieu et l'alerte est en base : on journalise sans propager (jamais de détail de requête).
      this.logger.error(`Notification de l'alerte de secours ${alert.id} en échec : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
    }
  }
}

/** Alertes en cours, pour le bandeau de l'Administration (administrateurs et superviseurs). */
@Injectable()
export class ListOpenEmergencyAlertsHandler {
  constructor(@Inject(EMERGENCY_ALERT_REPOSITORY) private readonly alerts: EmergencyAlertRepository) {}

  async execute(): Promise<{ items: Array<Omit<OpenEmergencyAlert, 'occurredAt'> & { occurredAt: string }> }> {
    const open = await this.alerts.listOpen(OPEN_ALERTS_LIMIT);
    return { items: open.map((a) => ({ ...a, occurredAt: a.occurredAt.toISOString() })) };
  }
}

/** Acquitte une alerte : un administrateur l'a vue et en a tiré les conséquences. Jamais le compte de secours lui-même. */
@Injectable()
export class AcknowledgeEmergencyAlertUseCase {
  constructor(
    @Inject(EMERGENCY_ALERT_REPOSITORY) private readonly alerts: EmergencyAlertRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(command: { alertId: string; actor: ActorContext & { userId: string } }): Promise<void> {
    await this.unitOfWork.run(async () => {
      const alert = await this.alerts.lockById(command.alertId);
      if (!alert) throw new DomainError('NOT_FOUND', 'Alerte introuvable');
      alert.acknowledge(command.actor.userId, this.clock.now());
      await this.alerts.save(alert);
      await this.audit.record({
        actor: command.actor,
        module: 'iam',
        entityType: 'EmergencyAlert',
        entityId: alert.id,
        action: AuditAction.Update,
        newValue: { event: 'emergency_alert_acknowledged', emergencyUserId: alert.userId },
      });
    });
  }
}

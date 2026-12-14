import { DomainError } from '@investally/noyau';
import { Plateforme } from '@investally/acces';

/**
 * Alerte de connexion du compte de secours (D93, CPT4-5, IW-7). Chaque connexion du compte de secours en crée une ; elle
 * reste affichée à tous les administrateurs et superviseurs jusqu'à ce qu'un administrateur l'acquitte. Le compte de
 * secours n'acquitte jamais sa propre alerte : sinon il pourrait effacer la trace de son usage.
 */
export interface EmergencyAlertProps {
  id: string;
  /** Compte de secours qui s'est connecté. */
  userId: string;
  sessionId: string;
  plateforme: Plateforme;
  ipAddress: string;
  device: string;
  occurredAt: Date;
  acknowledgedBy: string | null;
  acknowledgedAt: Date | null;
}

export class EmergencyAlert {
  private constructor(private props: EmergencyAlertProps) {}

  static raise(props: Omit<EmergencyAlertProps, 'acknowledgedBy' | 'acknowledgedAt'>): EmergencyAlert {
    return new EmergencyAlert({ ...props, acknowledgedBy: null, acknowledgedAt: null });
  }

  static restore(props: EmergencyAlertProps): EmergencyAlert {
    return new EmergencyAlert({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get userId() {
    return this.props.userId;
  }
  get acknowledged() {
    return this.props.acknowledgedAt !== null;
  }

  /** Acquitte l'alerte au nom d'un administrateur, jamais du compte de secours lui-même ; une seule fois. */
  acknowledge(by: string, now: Date): void {
    if (by === this.props.userId) throw new DomainError('FORBIDDEN', "Le compte de secours ne peut pas acquitter l'alerte de sa propre connexion");
    if (this.acknowledged) throw new DomainError('CONFLICT', 'Cette alerte est déjà acquittée');
    this.props.acknowledgedBy = by;
    this.props.acknowledgedAt = now;
  }

  toProps(): EmergencyAlertProps {
    return { ...this.props };
  }
}

/** Destinataire d'une alerte : un compte d'administration actif (administrateur, superviseur ou autre compte de secours). */
export interface AlertRecipient {
  userId: string;
  email: string;
  displayName: string;
}

/** Alerte en cours telle que l'affiche le bandeau. */
export interface OpenEmergencyAlert {
  id: string;
  occurredAt: Date;
  plateforme: Plateforme;
  ipAddress: string;
  device: string;
  /** Compte de secours ; `null` s'il a été supprimé depuis. */
  user: { id: string; email: string; displayName: string } | null;
}

/** Port des alertes de secours. */
export interface EmergencyAlertRepository {
  save(alert: EmergencyAlert): Promise<void>;
  /** Lit l'alerte sous verrou de ligne (deux acquittements simultanés : un seul passe). */
  lockById(id: string): Promise<EmergencyAlert | null>;
  /** Alertes non acquittées, les plus récentes d'abord, avec le nom et l'adresse du compte de secours. */
  listOpen(limit: number): Promise<OpenEmergencyAlert[]>;
  /** Comptes d'administration actifs à prévenir, sauf `exceptUserId` (le compte de secours qui s'est connecté). */
  recipients(exceptUserId: string): Promise<AlertRecipient[]>;
}

export const EMERGENCY_ALERT_REPOSITORY = Symbol('EmergencyAlertRepository');

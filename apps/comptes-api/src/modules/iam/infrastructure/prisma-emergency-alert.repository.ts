import { Injectable } from '@nestjs/common';
import { Plateforme, ROLES_D_ADMINISTRATION } from '@investally/acces';
import { PrismaService } from '../../../platform/prisma.service';
import { AlertRecipient, EmergencyAlert, EmergencyAlertRepository, OpenEmergencyAlert } from '../domain/emergency-alert';

/** Alertes de connexion du compte de secours dans PostgreSQL (`iam.emergency_alerts`). */
@Injectable()
export class PrismaEmergencyAlertRepository implements EmergencyAlertRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(alert: EmergencyAlert): Promise<void> {
    const p = alert.toProps();
    const data = {
      userId: p.userId,
      sessionId: p.sessionId,
      plateforme: p.plateforme,
      ipAddress: p.ipAddress,
      device: p.device,
      occurredAt: p.occurredAt,
      acknowledgedBy: p.acknowledgedBy,
      acknowledgedAt: p.acknowledgedAt,
    };
    await this.prisma.db.emergencyAlert.upsert({
      where: { id: p.id },
      create: { id: p.id, ...data },
      update: { acknowledgedBy: p.acknowledgedBy, acknowledgedAt: p.acknowledgedAt },
    });
  }

  async lockById(id: string): Promise<EmergencyAlert | null> {
    const rows = await this.prisma.db.$queryRaw<Array<{ id: string }>>`SELECT id FROM iam.emergency_alerts WHERE id = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) return null;
    const row = await this.prisma.db.emergencyAlert.findUnique({ where: { id } });
    if (!row) return null;
    return EmergencyAlert.restore({ ...row, plateforme: row.plateforme as Plateforme });
  }

  async listOpen(limit: number): Promise<OpenEmergencyAlert[]> {
    const rows = await this.prisma.db.emergencyAlert.findMany({
      where: { acknowledgedAt: null },
      orderBy: [{ occurredAt: 'desc' }, { id: 'asc' }],
      take: limit,
    });
    const ids = [...new Set(rows.map((r) => r.userId))];
    const people =
      ids.length === 0 ? [] : await this.prisma.db.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, displayName: true } });
    const byId = new Map(people.map((p) => [p.id, p]));
    return rows.map((r) => ({
      id: r.id,
      occurredAt: r.occurredAt,
      plateforme: r.plateforme as Plateforme,
      ipAddress: r.ipAddress,
      device: r.device,
      user: byId.get(r.userId) ?? null,
    }));
  }

  async recipients(exceptUserId: string): Promise<AlertRecipient[]> {
    const rows = await this.prisma.db.user.findMany({
      where: {
        id: { not: exceptUserId },
        deletedAt: null,
        status: 'ACTIVE',
        roles: { some: { role: { code: { in: [...ROLES_D_ADMINISTRATION] } } } },
      },
      orderBy: { id: 'asc' },
      select: { id: true, email: true, displayName: true },
    });
    return rows.map((r) => ({ userId: r.id, email: r.email, displayName: r.displayName }));
  }
}

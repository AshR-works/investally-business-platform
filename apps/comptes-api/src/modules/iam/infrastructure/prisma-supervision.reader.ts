import { Injectable } from '@nestjs/common';
import { Plateforme } from '@investally/acces';
import { PrismaService } from '../../../platform/prisma.service';
import { AuditAction } from '../../audit';
import { ActiveSessionRow, SupervisedPerson, SupervisionEventRow, SupervisionReader } from '../application/admin/supervision.queries';

/**
 * Lecture de la supervision (D93, CPT4-4). **Chaque requête sélectionne ses colonnes une à une** : ni hachage, ni secret
 * du second facteur, ni jeton ne sont jamais lus.
 */
@Injectable()
export class PrismaSupervisionReader implements SupervisionReader {
  constructor(private readonly prisma: PrismaService) {}

  async activeSessions(now: Date, limit: number): Promise<ActiveSessionRow[]> {
    const rows = await this.prisma.db.userSession.findMany({
      where: { loggedOutAt: null, revokedAt: null, expiresAt: { gt: now }, absoluteExpiresAt: { gt: now } },
      orderBy: [{ lastSeenAt: 'desc' }, { id: 'asc' }],
      take: limit,
      select: {
        id: true,
        plateforme: true,
        ipAddress: true,
        device: true,
        riskLevel: true,
        mfaVerified: true,
        loggedInAt: true,
        lastSeenAt: true,
        user: { select: { id: true, email: true, displayName: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      user: r.user,
      plateforme: r.plateforme as Plateforme,
      ipAddress: r.ipAddress,
      device: r.device,
      riskLevel: r.riskLevel,
      mfaVerified: r.mfaVerified,
      loggedInAt: r.loggedInAt,
      lastSeenAt: r.lastSeenAt,
    }));
  }

  async events(query: { actions: readonly AuditAction[]; since: Date; before?: Date; limit: number }): Promise<SupervisionEventRow[]> {
    const rows = await this.prisma.db.auditLog.findMany({
      where: {
        action: { in: [...query.actions] },
        createdAt: { gte: query.since, ...(query.before ? { lt: query.before } : {}) },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit,
      select: {
        id: true,
        createdAt: true,
        action: true,
        userId: true,
        entityType: true,
        entityId: true,
        ipAddress: true,
        device: true,
        oldValue: true,
        newValue: true,
      },
    });
    // Le journal n'a pas de clé étrangère vers les comptes (il survit à leur suppression) : les noms sont lus à part.
    const ids = [...new Set(rows.map((r) => r.userId).filter((id): id is string => id !== null))];
    const people =
      ids.length === 0 ? [] : await this.prisma.db.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, displayName: true } });
    const byId = new Map<string, SupervisedPerson>(people.map((p) => [p.id, p]));
    return rows.map((r) => ({
      id: r.id,
      at: r.createdAt,
      action: r.action as AuditAction,
      user: r.userId ? (byId.get(r.userId) ?? null) : null,
      entityType: r.entityType,
      entityId: r.entityId,
      ipAddress: r.ipAddress,
      device: r.device,
      oldValue: (r.oldValue as Record<string, unknown> | null) ?? null,
      newValue: (r.newValue as Record<string, unknown> | null) ?? null,
    }));
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../platform/prisma.service';
import { AdminRequest, AdminRequestKind, AdminRequestPayload, AdminRequestProps, AdminRequestRepository, AdminRequestStatus } from '../domain/admin-request';

type Row = {
  id: string;
  kind: string;
  status: string;
  subjectKey: string;
  targetUserId: string | null;
  payload: Prisma.JsonValue;
  requestedBy: string;
  requestedAt: Date;
  expiresAt: Date;
  decidedBy: string | null;
  decidedAt: Date | null;
};

/** Reconstitue une demande depuis sa ligne ; la base garantit (types énumérés) que le type et le statut sont connus. */
function toDomain(row: Row): AdminRequest {
  return AdminRequest.restore({
    ...row,
    kind: row.kind as AdminRequestKind,
    status: row.status as AdminRequestStatus,
    payload: row.payload as AdminRequestPayload,
  });
}

/** Persistance des demandes de validation à deux (D93). */
@Injectable()
export class PrismaAdminRequestRepository implements AdminRequestRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(request: AdminRequest): Promise<void> {
    const { id, ...props }: AdminRequestProps = request.toProps();
    const data = { ...props, payload: props.payload as Prisma.InputJsonValue };
    await this.prisma.db.adminRequest.upsert({ where: { id }, create: { id, ...data }, update: data });
  }

  async findById(id: string): Promise<AdminRequest | null> {
    const row = await this.prisma.db.adminRequest.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async lockById(id: string): Promise<AdminRequest | null> {
    // Verrou de ligne jusqu'à la fin de la transaction : deux approbations simultanées, la seconde voit la demande tranchée.
    await this.prisma.db.$queryRaw`SELECT id FROM iam.admin_requests WHERE id = ${id}::uuid FOR UPDATE`;
    return this.findById(id);
  }

  async findPending(kind: AdminRequestKind, subjectKey: string): Promise<AdminRequest | null> {
    const row = await this.prisma.db.adminRequest.findFirst({ where: { kind, subjectKey, status: AdminRequestStatus.Pending } });
    return row ? toDomain(row) : null;
  }

  async listRecent(limit: number): Promise<AdminRequest[]> {
    const rows = await this.prisma.db.adminRequest.findMany({ orderBy: { requestedAt: 'desc' }, take: limit });
    return rows.map(toDomain);
  }
}

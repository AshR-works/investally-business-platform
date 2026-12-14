import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { EDITIONS } from './application/ports';
import { EditionsService } from './application/editions.service';
import { PrismaEditions } from './infrastructure/prisma-editions.repository';
import { EditionsController } from './presentation/editions.controller';

/** Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre, journal, export CSV. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [EditionsController],
  providers: [EditionsService, { provide: EDITIONS, useClass: PrismaEditions }],
})
export class EditionsModule {}

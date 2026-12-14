import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { EDITIONS, GENERATEUR_DOCUMENT, HORLOGE_EDITIONS } from './application/ports';
import { GenerateurBureautique } from './infrastructure/documents/generateur-bureautique';
import { EditionsService } from './application/editions.service';
import { PrismaEditions } from './infrastructure/prisma-editions.repository';
import { EditionsController } from './presentation/editions.controller';

/** Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre, journal ; exports CSV, PDF et Excel (R1d-2, D112). */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [EditionsController],
  providers: [
    EditionsService,
    { provide: EDITIONS, useClass: PrismaEditions },
    { provide: GENERATEUR_DOCUMENT, useValue: new GenerateurBureautique() },
    { provide: HORLOGE_EDITIONS, useValue: () => new Date() },
  ],
})
export class EditionsModule {}

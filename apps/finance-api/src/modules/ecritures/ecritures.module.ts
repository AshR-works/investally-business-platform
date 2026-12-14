import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { ECRITURES } from './application/ports';
import { EcrituresService } from './application/ecritures.service';
import { PrismaEcritures } from './infrastructure/prisma-ecritures.repository';
import { EcrituresController } from './presentation/ecritures.controller';

/** Journaux et brouillons d'écriture (R1c-1, D111) : consultation, saisie, modification et suppression d'un brouillon. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [EcrituresController],
  providers: [EcrituresService, { provide: ECRITURES, useClass: PrismaEcritures }],
  exports: [EcrituresService],
})
export class EcrituresModule {}

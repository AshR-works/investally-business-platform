import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { HABILITATIONS_REPOSITORY } from './application/ports';
import { HabilitationsService } from './application/habilitations.service';
import { PrismaHabilitationsRepository } from './infrastructure/prisma-habilitations.repository';
import { HabilitationsController } from './presentation/habilitations.controller';

/** Sociétés du groupe Investally (D124, ADR-0025) : habilitations (G-a) ; création des sociétés et fiche d'identité à venir (G-b). */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [HabilitationsController],
  providers: [HabilitationsService, { provide: HABILITATIONS_REPOSITORY, useClass: PrismaHabilitationsRepository }],
  exports: [HabilitationsService],
})
export class SocietesModule {}

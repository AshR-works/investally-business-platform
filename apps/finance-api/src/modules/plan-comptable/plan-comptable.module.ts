import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { PLAN_COMPTABLE } from './application/ports';
import { PlanComptableService } from './application/plan-comptable.service';
import { PrismaPlanComptable } from './infrastructure/prisma-plan-comptable.repository';
import { PlanComptableController } from './presentation/plan-comptable.controller';

/** Plan de comptes des dossiers (R1b-1, D109) : consultation par l'API, import par une commande du serveur. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [PlanComptableController],
  providers: [PlanComptableService, { provide: PLAN_COMPTABLE, useClass: PrismaPlanComptable }],
  exports: [PlanComptableService],
})
export class PlanComptableModule {}

import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { CONTROLES_CHAINE } from './application/ports';
import { ControleIntegriteService } from './application/controle-integrite.service';
import { PrismaControlesChaine } from './infrastructure/prisma-controles-chaine.repository';
import { ControlesChaineController } from './presentation/controles-chaine.controller';

/** Contrôle d'intégrité de la chaîne des écritures (D221, D103) : route de lancement, trace, tâche de nuit. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [ControlesChaineController],
  providers: [ControleIntegriteService, { provide: CONTROLES_CHAINE, useClass: PrismaControlesChaine }],
  exports: [ControleIntegriteService],
})
export class IntegriteModule {}

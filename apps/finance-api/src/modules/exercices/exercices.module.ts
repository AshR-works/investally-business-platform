import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { EXERCICES } from './application/ports';
import { ExercicesService } from './application/exercices.service';
import { PrismaExercices } from './infrastructure/prisma-exercices.repository';
import { ExercicesController } from './presentation/exercices.controller';

/** Dossier et exercices (R1b-2) : consultation et ouverture de l'exercice suivant. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [ExercicesController],
  providers: [ExercicesService, { provide: EXERCICES, useClass: PrismaExercices }],
  exports: [ExercicesService],
})
export class ExercicesModule {}

import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { ModelesService } from './application/modeles.service';
import { MODELES_REPOSITORY } from './application/ports';
import { PrismaModeles } from './infrastructure/prisma-modeles.repository';
import { ModelesController } from './presentation/modeles.controller';

/** Modèles d'écritures des sociétés (D130). */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [ModelesController],
  providers: [ModelesService, { provide: MODELES_REPOSITORY, useClass: PrismaModeles }],
})
export class ModelesModule {}

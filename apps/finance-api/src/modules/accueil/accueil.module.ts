import { Module } from '@nestjs/common';
import { IdentiteModule } from '../identite';
import { IntegriteModule } from '../integrite';
import { DEPOT_ACCUEIL } from './application/ports';
import { AccueilService } from './application/accueil.service';
import { PrismaAccueil } from './infrastructure/prisma-accueil.repository';
import { AccueilController } from './presentation/accueil.controller';

/** Accueil de la plateforme Finance (G-c, D125) : compteurs de chaque société du périmètre, en un seul appel. */
@Module({
  imports: [IdentiteModule, IntegriteModule],
  controllers: [AccueilController],
  providers: [AccueilService, { provide: DEPOT_ACCUEIL, useClass: PrismaAccueil }],
})
export class AccueilModule {}

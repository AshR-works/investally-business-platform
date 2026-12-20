import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { ANNUAIRE_DES_COMPTES, HABILITATIONS_REPOSITORY, SOCIETES_REPOSITORY } from './application/ports';
import { SocietesService } from './application/societes.service';
import { HttpAnnuaireDesComptes } from './infrastructure/http-annuaire-des-comptes';
import { PrismaSocietesRepository } from './infrastructure/prisma-societes.repository';
import { SocietesController } from './presentation/societes.controller';
import { HabilitationsService } from './application/habilitations.service';
import { PrismaHabilitationsRepository } from './infrastructure/prisma-habilitations.repository';
import { HabilitationsController } from './presentation/habilitations.controller';

/** Sociétés du groupe Investally (D124, ADR-0025) : habilitations (G-a), création des sociétés et fiche d'identité (G-b). */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [SocietesController, HabilitationsController],
  providers: [
    HabilitationsService,
    SocietesService,
    { provide: HABILITATIONS_REPOSITORY, useClass: PrismaHabilitationsRepository },
    { provide: SOCIETES_REPOSITORY, useClass: PrismaSocietesRepository },
    { provide: ANNUAIRE_DES_COMPTES, useClass: HttpAnnuaireDesComptes },
  ],
  exports: [HabilitationsService, SocietesService],
})
export class SocietesModule {}

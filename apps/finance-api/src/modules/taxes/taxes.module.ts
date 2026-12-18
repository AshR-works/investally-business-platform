import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { IdentiteModule } from '../identite';
import { TAXES } from './application/ports';
import { TaxesService } from './application/taxes.service';
import { PrismaTaxes } from './infrastructure/prisma-taxes.repository';
import { TaxesController } from './presentation/taxes.controller';

/** Codes de taxe des dossiers (R1e-1, D118 option B) : consultation par l'API, import par une commande du serveur. */
@Module({
  imports: [IdentiteModule, AuditModule],
  controllers: [TaxesController],
  providers: [TaxesService, { provide: TAXES, useClass: PrismaTaxes }],
  exports: [TaxesService],
})
export class TaxesModule {}

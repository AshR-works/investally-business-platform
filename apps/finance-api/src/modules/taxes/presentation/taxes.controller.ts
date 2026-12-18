import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import { Protected } from '../../identite';
import type { CodeTaxeVue } from '../application/ports';
import { TaxesService } from '../application/taxes.service';

class ListerTaxesQuery {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date attendue au format AAAA-MM-JJ' })
  date?: string;
}

/**
 * Codes de taxe d'un dossier (R1e-1, D118 option B), en lecture, avec le taux en vigueur à une date. L'import du classeur validé par
 * le RAF passe par une commande du serveur (`importer-taxes`), pas par une route web.
 */
@ApiTags('Codes de taxe')
@Controller('dossiers')
export class TaxesController {
  constructor(private readonly service: TaxesService) {}

  @Get(':dossierId/taxes')
  @Protected('finance.taxes.read')
  codes(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() query: ListerTaxesQuery): Promise<CodeTaxeVue[]> {
    return this.service.codes(dossierId, query.date);
  }
}

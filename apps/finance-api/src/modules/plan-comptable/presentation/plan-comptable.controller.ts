import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Protected } from '../../identite';
import { PlanComptableService } from '../application/plan-comptable.service';
import type { CompteVue, DossierResume } from '../application/ports';

class ListerComptesQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9)
  classe?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  recherche?: string;
}

/**
 * Consultation du plan de comptes (R1b-1, D109) : la liste des dossiers, puis les comptes d'un dossier. Lecture seule : l'import passe
 * par une commande du serveur (`importer-plan`), pas par une route web.
 */
@ApiTags('Plan de comptes')
@Controller('dossiers')
export class PlanComptableController {
  constructor(private readonly service: PlanComptableService) {}

  @Get()
  @Protected('finance.accounts.read')
  dossiers(): Promise<DossierResume[]> {
    return this.service.dossiers();
  }

  @Get(':dossierId/comptes')
  @Protected('finance.accounts.read')
  comptes(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() query: ListerComptesQuery): Promise<CompteVue[]> {
    return this.service.comptes(dossierId, query);
  }
}

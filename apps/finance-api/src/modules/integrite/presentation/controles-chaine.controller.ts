import { Body, Controller, Get, HttpCode, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { actorContextFrom } from '@investally/noyau';
import type { RequestLike } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { ControleIntegriteService, LIMITE_MAXIMALE } from '../application/controle-integrite.service';
import type { AlerteIntegrite, ControleChaine } from '../application/ports';

class LancerControleDto {
  @IsUUID()
  dossierId!: string;
}

class ListerControlesQuery {
  @IsOptional()
  @IsUUID()
  dossierId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(LIMITE_MAXIMALE)
  limite?: number;
}

/**
 * Contrôle d'intégrité de la chaîne des écritures validées (FIN-CPT-14, D221, D103) : lancer un contrôle sur un dossier, lire la
 * trace des contrôles (ceux de la tâche de nuit compris). L'écran viendra avec le module Comptabilité (R1).
 */
@ApiTags('Contrôle d’intégrité')
@Controller('controles-chaine')
export class ControlesChaineController {
  constructor(private readonly service: ControleIntegriteService) {}

  @Post()
  @HttpCode(201)
  @Protected('finance.integrity.run')
  lancer(@Body() dto: LancerControleDto, @CurrentActor() actor: AuthenticatedActor, @Req() req: RequestLike): Promise<ControleChaine> {
    return this.service.lancerALaDemande(dto.dossierId, actorContextFrom(req, actor));
  }

  /** Alertes en cours, pour le bandeau de l'application Finance (D223, D104). */
  @Get('alertes')
  @Protected('finance.integrity.read')
  alertes(): Promise<AlerteIntegrite[]> {
    return this.service.alertes();
  }

  @Get()
  @Protected('finance.integrity.read')
  lister(@Query() query: ListerControlesQuery): Promise<ControleChaine[]> {
    return this.service.lister(query);
  }
}

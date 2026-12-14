import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { ExercicesService } from '../application/exercices.service';
import type { DossierDetail, ExerciceVue } from '../application/ports';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

class OuvrirExerciceDto {
  @IsOptional()
  @Matches(DATE, { message: 'La date de début doit être au format AAAA-MM-JJ' })
  debut?: string;

  @Matches(DATE, { message: 'La date de fin doit être au format AAAA-MM-JJ' })
  fin!: string;
}

/** Dossier et exercices (R1b-2) : consultation par les huit rôles Finance, ouverture par le responsable financier (défauts à confirmer). */
@ApiTags('Dossier et exercices')
@Controller('dossiers/:dossierId')
export class ExercicesController {
  constructor(private readonly service: ExercicesService) {}

  @Get()
  @Protected('finance.fiscalyear.read')
  dossier(@Param('dossierId', new ParseUUIDPipe()) dossierId: string): Promise<DossierDetail> {
    return this.service.dossier(dossierId);
  }

  @Get('exercices')
  @Protected('finance.fiscalyear.read')
  exercices(@Param('dossierId', new ParseUUIDPipe()) dossierId: string): Promise<ExerciceVue[]> {
    return this.service.exercices(dossierId);
  }

  @Post('exercices')
  @Protected('finance.fiscalyear.open')
  ouvrir(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: OuvrirExerciceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<ExerciceVue> {
    return this.service.ouvrir(dossierId, { debut: dto.debut, fin: dto.fin }, actorContextFrom(req, actor));
  }
}

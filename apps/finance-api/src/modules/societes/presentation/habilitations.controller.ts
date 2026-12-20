import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { actorContextFrom } from '@investally/noyau';
import type { RequestLike } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor, Portee } from '../../identite';
import { HabilitationsService } from '../application/habilitations.service';
import type { HabilitationVue, PersonneVue } from '../application/ports';

class NouvelleHabilitationDto {
  @IsUUID()
  personneId!: string;

  @IsIn(['GROUPE', 'SOCIETE'])
  portee!: Portee;

  @IsOptional()
  @IsUUID()
  dossierId?: string | null;
}

class RecherchePersonnesDto {
  @IsString()
  @MaxLength(100)
  recherche!: string;
}

/**
 * Habilitations sur les sociétés du groupe (D124, ADR-0025) : réservées à l'administrateur des comptes et au compte de secours
 * (`finance.companies.manage`). Écran « Sociétés du groupe » (G-b) : liste avec le nom des personnes, recherche d'une personne.
 */
@ApiTags('Sociétés du groupe')
@Controller('habilitations')
export class HabilitationsController {
  constructor(private readonly service: HabilitationsService) {}

  @Get()
  @Protected('finance.companies.manage')
  lister(): Promise<{ habilitations: HabilitationVue[]; nomsDisponibles: boolean }> {
    return this.service.lister();
  }

  @Get('personnes')
  @Protected('finance.companies.manage')
  personnes(@Query() query: RecherchePersonnesDto): Promise<PersonneVue[]> {
    return this.service.rechercherPersonnes(query.recherche);
  }

  @Post()
  @HttpCode(201)
  @Protected('finance.companies.manage')
  accorder(@Body() dto: NouvelleHabilitationDto, @CurrentActor() actor: AuthenticatedActor, @Req() req: RequestLike): Promise<HabilitationVue> {
    return this.service.accorder(dto, actorContextFrom(req, actor));
  }

  @Post(':habilitationId/retrait')
  @HttpCode(200)
  @Protected('finance.companies.manage')
  retirer(
    @Param('habilitationId', new ParseUUIDPipe()) id: string,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<HabilitationVue> {
    return this.service.retirer(id, actorContextFrom(req, actor));
  }
}

import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { actorContextFrom } from '@investally/noyau';
import type { RequestLike } from '@investally/noyau';
import { CurrentActor, PerimetreCourant, Protected, dansLePerimetre } from '../../identite';
import type { AuthenticatedActor, Perimetre } from '../../identite';
import { SocietesService } from '../application/societes.service';
import type { Copie, SocieteVue } from '../application/ports';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Fiche d'identité : longueurs vérifiées par le domaine (messages en français) ; ici, la forme seulement. */
class IdentiteDto {
  @IsString()
  @MaxLength(400)
  raisonSociale!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  sigle?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  formeJuridique?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  identifiantFiscal?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  rccm?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  activite?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  regimeFiscal?: string | null;
}

class NouvelleSocieteDto extends IdentiteDto {
  @IsUUID()
  societeMereId!: string;

  @IsOptional()
  @IsUUID()
  sourceId?: string;

  @IsOptional()
  @Matches(DATE, { message: 'La date de début doit être au format AAAA-MM-JJ' })
  debut?: string;

  @IsOptional()
  @Matches(DATE, { message: 'La date de fin doit être au format AAAA-MM-JJ' })
  fin?: string;
}

/**
 * Sociétés du groupe Investally (G-b, D124, ADR-0025, défauts D127). Liste et fiche : toute personne de la Finance, pour les
 * sociétés de son périmètre (la garde rend une société hors périmètre introuvable). Création d'une société rattachée et tenue de
 * sa fiche : administrateur des comptes et compte de secours (`finance.companies.manage`), sur demande du RAF.
 */
@ApiTags('Sociétés du groupe')
@Controller('societes')
export class SocietesController {
  constructor(private readonly service: SocietesService) {}

  @Get()
  @Protected('finance.workspace.read')
  async lister(@PerimetreCourant() perimetre: Perimetre): Promise<SocieteVue[]> {
    return dansLePerimetre(perimetre, await this.service.lister(), (s) => s.id);
  }

  @Post()
  @HttpCode(201)
  @Protected('finance.companies.manage')
  creer(@Body() dto: NouvelleSocieteDto, @CurrentActor() actor: AuthenticatedActor, @Req() req: RequestLike): Promise<SocieteVue & { copie: Copie }> {
    return this.service.creer(dto, actorContextFrom(req, actor));
  }

  @Get(':dossierId')
  @Protected('finance.workspace.read')
  lire(@Param('dossierId', new ParseUUIDPipe()) dossierId: string): Promise<SocieteVue> {
    return this.service.lire(dossierId);
  }

  @Put(':dossierId/identite')
  @Protected('finance.companies.manage')
  modifier(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: IdentiteDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<SocieteVue> {
    return this.service.modifierIdentite(dossierId, dto, actorContextFrom(req, actor));
  }
}

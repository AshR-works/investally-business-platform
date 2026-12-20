import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected, PerimetreCourant, dansLePerimetre } from '../../identite';
import type { Perimetre } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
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

class NouveauCompteDto {
  @IsString()
  @MaxLength(20)
  numero!: string;

  @IsString()
  @MaxLength(250)
  libelle!: string;

  @IsOptional()
  @IsBoolean()
  collectif?: boolean;

  @IsOptional()
  @IsBoolean()
  lettrable?: boolean;
}

/**
 * Plan de comptes (R1b-1, D109) : la liste des dossiers, les comptes d'un dossier et, pour l'administrateur des comptes, la création
 * d'un compte (D116). L'import d'un fichier passe par une commande du serveur (`importer-plan`), pas par une route web.
 */
@ApiTags('Plan de comptes')
@Controller('dossiers')
export class PlanComptableController {
  constructor(private readonly service: PlanComptableService) {}

  @Get()
  @Protected('finance.accounts.read')
  /** Sociétés du périmètre de la personne seulement (D124) : une société hors habilitation n'apparaît pas. */
  async dossiers(@PerimetreCourant() perimetre: Perimetre): Promise<DossierResume[]> {
    return dansLePerimetre(perimetre, await this.service.dossiers(), (d) => d.id);
  }

  @Get(':dossierId/comptes')
  @Protected('finance.accounts.read')
  comptes(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() query: ListerComptesQuery): Promise<CompteVue[]> {
    return this.service.comptes(dossierId, query);
  }

  @Post(':dossierId/comptes')
  @Protected('finance.accounts.create')
  creer(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: NouveauCompteDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<CompteVue> {
    const saisie = { numero: dto.numero, libelle: dto.libelle, collectif: dto.collectif === true, lettrable: dto.lettrable === true };
    return this.service.creerCompte(dossierId, saisie, actorContextFrom(req, actor));
  }
}

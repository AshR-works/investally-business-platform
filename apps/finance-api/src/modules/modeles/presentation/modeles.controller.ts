import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, ValidateNested } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { ModelesService } from '../application/modeles.service';
import { LIBELLE_MAX, LIGNES_MAX, type ModeleVue, NOM_MAX } from '../application/ports';

class LigneModeleDto {
  @IsUUID()
  compteId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIBELLE_MAX)
  libelle?: string | null;

  @IsIn(['D', 'C'], { message: 'Sens attendu : D (débit) ou C (crédit)' })
  sens!: 'D' | 'C';

  @IsOptional()
  @IsInt({ message: 'Montant en francs entiers' })
  montant?: number | null;

  @IsOptional()
  @IsUUID()
  codeTaxeId?: string | null;

  @IsOptional()
  @IsInt({ message: 'Base en francs entiers' })
  base?: number | null;
}

class ModeleDto {
  @IsString()
  @MaxLength(NOM_MAX + 20)
  nom!: string;

  @IsUUID()
  journalId!: string;

  @IsString()
  @MaxLength(LIBELLE_MAX + 20)
  libelle!: string;

  @IsArray()
  @ArrayMaxSize(LIGNES_MAX)
  @ValidateNested({ each: true })
  @Type(() => LigneModeleDto)
  lignes!: LigneModeleDto[];
}

class ModificationDto extends ModeleDto {
  @IsInt()
  @Min(1)
  version!: number;
}

class EtatDto {
  @IsBoolean()
  actif!: boolean;

  @IsInt()
  @Min(1)
  version!: number;
}

class ListerQuery {
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'inactifs : true ou false' })
  inactifs?: 'true' | 'false';
}

/**
 * Modèles d'écritures d'une société (D130, option B ; défauts D131). Lecture pour ceux qui saisissent (`finance.entry.create`), tenue
 * par le RAF et le comptable (`finance.templates.manage`). Un modèle ne crée aucune écriture : il pré-remplit un brouillon à l'écran,
 * qui suit ensuite le circuit habituel. La société hors périmètre est introuvable (garde commune de `:dossierId`, G-a).
 */
@ApiTags('Modèles d’écritures')
@Controller('dossiers')
export class ModelesController {
  constructor(private readonly service: ModelesService) {}

  @Get(':dossierId/modeles')
  @Protected('finance.entry.create')
  lister(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() query: ListerQuery): Promise<ModeleVue[]> {
    return this.service.lister(dossierId, query.inactifs === 'true');
  }

  @Post(':dossierId/modeles')
  @Protected('finance.templates.manage')
  creer(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: ModeleDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<ModeleVue> {
    return this.service.creer(dossierId, dto, actorContextFrom(req, actor));
  }

  @Put(':dossierId/modeles/:modeleId')
  @Protected('finance.templates.manage')
  modifier(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('modeleId', new ParseUUIDPipe()) modeleId: string,
    @Body() dto: ModificationDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<ModeleVue> {
    const { version, ...saisie } = dto;
    return this.service.modifier(dossierId, modeleId, version, saisie, actorContextFrom(req, actor));
  }

  @Put(':dossierId/modeles/:modeleId/etat')
  @Protected('finance.templates.manage')
  changerEtat(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('modeleId', new ParseUUIDPipe()) modeleId: string,
    @Body() dto: EtatDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<ModeleVue> {
    return this.service.changerEtat(dossierId, modeleId, dto.version, dto.actif, actorContextFrom(req, actor));
  }
}

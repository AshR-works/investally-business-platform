import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { type CodeTaxeVue, EXIGIBILITES, type Exigibilite, type Sens, SENS_TAXE } from '../application/ports';
import { TaxesService, type ToleranceTaxe } from '../application/taxes.service';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MESSAGE_DATE = 'Date attendue au format AAAA-MM-JJ';

class ListerTaxesQuery {
  @IsOptional()
  @Matches(DATE, { message: MESSAGE_DATE })
  date?: string;
}

class NouvelleVersionDto {
  @IsOptional()
  @IsString()
  @MaxLength(12)
  taux?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  tauxPrincipal?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  tauxAdditionnel?: string | null;

  @Matches(DATE, { message: MESSAGE_DATE })
  valableDu!: string;

  @IsOptional()
  @Matches(DATE, { message: MESSAGE_DATE })
  valableAu?: string | null;
}

class NouveauCodeDto extends NouvelleVersionDto {
  @IsString()
  @MaxLength(12)
  code!: string;

  @IsString()
  @MaxLength(200)
  libelle!: string;

  @IsIn(SENS_TAXE, { message: 'Sens attendu : VENTE, ACHAT, POUR_COMPTE ou RETENUE' })
  sens!: Sens;

  @IsString()
  @MaxLength(20)
  compteTaxe!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  compteMiroir?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  compteAttente?: string | null;

  @IsOptional()
  @IsIn(EXIGIBILITES, { message: 'Exigibilité attendue : LIVRAISON, ENCAISSEMENT ou DEDOUANEMENT' })
  exigibilite?: Exigibilite | null;

  @IsOptional()
  @IsBoolean()
  prixTtc?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  rubrique?: string | null;
}

class EtatCodeDto {
  @IsBoolean()
  actif!: boolean;
}

class ToleranceDto {
  @IsInt({ message: 'La tolérance est un nombre entier de francs, de 0 à 10.' })
  tolerance!: number;
}

/**
 * Codes de taxe d'un dossier : consultation avec le taux en vigueur à une date (R1e-1, D118 option B) ; tenue à l'écran par le
 * responsable financier (R1e-3, D118 option C, D121) : créer un code avec son premier taux daté, ajouter un taux daté, désactiver ou
 * réactiver, et régler la tolérance de la taxe (D122). Rien ne se supprime. L'import d'un classeur validé par le RAF reste une commande
 * du serveur (`importer-taxes`), pour la reprise initiale.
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

  @Post(':dossierId/taxes')
  @Protected('finance.taxes.manage')
  creer(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: NouveauCodeDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<CodeTaxeVue> {
    return this.service.creerCode(dossierId, dto, actorContextFrom(req, actor));
  }

  @Post(':dossierId/taxes/:codeId/versions')
  @Protected('finance.taxes.manage')
  ajouterVersion(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('codeId', new ParseUUIDPipe()) codeId: string,
    @Body() dto: NouvelleVersionDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<CodeTaxeVue> {
    return this.service.ajouterVersion(dossierId, codeId, dto, actorContextFrom(req, actor));
  }

  @Put(':dossierId/taxes/:codeId/etat')
  @Protected('finance.taxes.manage')
  changerEtat(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('codeId', new ParseUUIDPipe()) codeId: string,
    @Body() dto: EtatCodeDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<CodeTaxeVue> {
    return this.service.changerEtat(dossierId, codeId, dto.actif, actorContextFrom(req, actor));
  }

  @Get(':dossierId/tolerance-taxe')
  @Protected('finance.taxes.read')
  tolerance(@Param('dossierId', new ParseUUIDPipe()) dossierId: string): Promise<ToleranceTaxe> {
    return this.service.tolerance(dossierId);
  }

  @Put(':dossierId/tolerance-taxe')
  @Protected('finance.taxes.manage')
  reglerTolerance(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: ToleranceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<ToleranceTaxe> {
    return this.service.reglerTolerance(dossierId, dto.tolerance, actorContextFrom(req, actor));
  }
}

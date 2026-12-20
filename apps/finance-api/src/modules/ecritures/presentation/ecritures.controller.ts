import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, ValidateNested } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { EcrituresService } from '../application/ecritures.service';
import { type JournalVue, LIBELLE_MAX, LIGNES_MAX, type PieceDetail, type PieceResume, REFERENCE_MAX, type SaisiePiece } from '../application/ports';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const VERSION = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}$/;

class TaxeDto {
  @IsUUID('all', { message: 'Code de taxe invalide' })
  codeTaxeId!: string;

  @IsInt({ message: 'Base de taxe en francs entiers' })
  @Min(1, { message: 'Base de taxe strictement positive' })
  base!: number;
}

class LigneDto {
  @IsUUID('all', { message: 'Compte invalide' })
  compteId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIBELLE_MAX)
  libelle?: string | null;

  @IsInt({ message: 'Montant en francs entiers' })
  @Min(0)
  debit!: number;

  @IsInt({ message: 'Montant en francs entiers' })
  @Min(0)
  credit!: number;

  /** Seulement sur la ligne de taxe (R1e-2a, D120). */
  @IsOptional()
  @ValidateNested()
  @Type(() => TaxeDto)
  taxe?: TaxeDto | null;
}

class SaisiePieceDto {
  @IsUUID('all', { message: 'Journal invalide' })
  journalId!: string;

  @Matches(DATE, { message: 'La date de la pièce doit être au format AAAA-MM-JJ' })
  datePiece!: string;

  @IsString()
  @MaxLength(LIBELLE_MAX)
  libelle!: string;

  @IsOptional()
  @IsString()
  @MaxLength(REFERENCE_MAX)
  referenceJustificatif?: string | null;

  @IsOptional()
  @Matches(DATE, { message: 'La date du justificatif doit être au format AAAA-MM-JJ' })
  dateJustificatif?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMaxSize(LIGNES_MAX)
  @Type(() => LigneDto)
  lignes!: LigneDto[];
}

class ValiderPieceDto {
  @Matches(VERSION, { message: 'Version invalide' })
  version!: string;
}

class ContrepasserPieceDto {
  @Matches(DATE, { message: 'La date de la contrepassation doit être au format AAAA-MM-JJ' })
  datePiece!: string;

  @IsOptional()
  @IsString()
  @MaxLength(LIBELLE_MAX)
  libelle?: string;
}

class CorrigerPieceDto {
  @Matches(DATE, { message: 'La date de la correction doit être au format AAAA-MM-JJ' })
  datePiece!: string;
}

class ModifierPieceDto extends SaisiePieceDto {
  @Matches(VERSION, { message: 'Version du brouillon invalide' })
  version!: string;
}

class SupprimerPieceQuery {
  @Matches(VERSION, { message: 'Version du brouillon invalide' })
  version!: string;
}

class ListerPiecesQuery {
  @IsOptional()
  @IsUUID('all', { message: 'Journal invalide' })
  journal?: string;

  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Le mois doit être au format AAAA-MM' })
  mois?: string;

  @IsOptional()
  @IsIn(['BROUILLON', 'VALIDEE'])
  statut?: 'BROUILLON' | 'VALIDEE';
}

const saisie = (dto: SaisiePieceDto): SaisiePiece => ({
  journalId: dto.journalId,
  datePiece: dto.datePiece,
  libelle: dto.libelle,
  referenceJustificatif: dto.referenceJustificatif ?? null,
  dateJustificatif: dto.dateJustificatif ?? null,
  lignes: dto.lignes.map((l) => ({
    compteId: l.compteId,
    libelle: l.libelle ?? null,
    debit: l.debit,
    credit: l.credit,
    taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,
  })),
});

/**
 * Journaux et brouillons d'écriture (R1c-1, D111). Consultation par les huit rôles Finance ; saisie, modification et suppression
 * d'un brouillon par l'agent de saisie et le comptable (valeurs par défaut à confirmer). Validation : R1c-2.
 */
@ApiTags('Journaux et écritures')
@Controller('dossiers/:dossierId')
export class EcrituresController {
  constructor(private readonly service: EcrituresService) {}

  @Get('journaux')
  @Protected('finance.journal.read')
  journaux(@Param('dossierId', new ParseUUIDPipe()) dossierId: string): Promise<JournalVue[]> {
    return this.service.journaux(dossierId);
  }

  @Get('pieces')
  @Protected('finance.entry.read')
  pieces(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() query: ListerPiecesQuery): Promise<PieceResume[]> {
    return this.service.pieces(dossierId, { journalId: query.journal, mois: query.mois, statut: query.statut });
  }

  @Get('pieces/:pieceId')
  @Protected('finance.entry.read')
  piece(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Param('pieceId', new ParseUUIDPipe()) pieceId: string): Promise<PieceDetail> {
    return this.service.piece(dossierId, pieceId);
  }

  @Post('pieces')
  @Protected('finance.entry.create')
  creer(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Body() dto: SaisiePieceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<PieceDetail> {
    return this.service.creer(dossierId, saisie(dto), actorContextFrom(req, actor));
  }

  @Put('pieces/:pieceId')
  @Protected('finance.entry.create')
  modifier(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('pieceId', new ParseUUIDPipe()) pieceId: string,
    @Body() dto: ModifierPieceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<PieceDetail> {
    return this.service.modifier(dossierId, pieceId, saisie(dto), dto.version, actorContextFrom(req, actor));
  }

  @Delete('pieces/:pieceId')
  @HttpCode(204)
  @Protected('finance.entry.create')
  async supprimer(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('pieceId', new ParseUUIDPipe()) pieceId: string,
    @Query() query: SupprimerPieceQuery,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<void> {
    await this.service.supprimer(dossierId, pieceId, query.version, actorContextFrom(req, actor));
  }

  /** Validation (R1c-2, D111) : comptable ou responsable financier, jamais l'auteur de la pièce. */
  @Post('pieces/:pieceId/validation')
  @HttpCode(200)
  @Protected('finance.entry.validate')
  valider(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('pieceId', new ParseUUIDPipe()) pieceId: string,
    @Body() dto: ValiderPieceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<PieceDetail> {
    return this.service.valider(dossierId, pieceId, dto.version, actorContextFrom(req, actor));
  }

  /** Contrepassation : crée un brouillon inverse, validé ensuite comme toute pièce. */
  @Post('pieces/:pieceId/contrepassation')
  @Protected('finance.entry.create')
  contrepasser(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('pieceId', new ParseUUIDPipe()) pieceId: string,
    @Body() dto: ContrepasserPieceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<PieceDetail> {
    return this.service.contrepasser(dossierId, pieceId, dto.datePiece, dto.libelle, actorContextFrom(req, actor));
  }

  /** « Corriger la pièce » (D128) : brouillon de contrepassation et brouillon de la pièce corrigée, dans une seule transaction. */
  @Post('pieces/:pieceId/correction')
  @Protected('finance.entry.create')
  corriger(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('pieceId', new ParseUUIDPipe()) pieceId: string,
    @Body() dto: CorrigerPieceDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
  ): Promise<{ contrepassation: PieceDetail; correction: PieceDetail }> {
    return this.service.corriger(dossierId, pieceId, dto.datePiece, actorContextFrom(req, actor));
  }
}

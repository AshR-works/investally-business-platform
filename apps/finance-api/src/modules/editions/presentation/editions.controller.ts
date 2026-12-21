import { Controller, Get, Param, ParseEnumPipe, ParseUUIDPipe, Query, Req, Res } from '@nestjs/common';
import { ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { IsIn, IsOptional, IsUUID, Matches } from 'class-validator';
import type { RequestLike } from '@investally/noyau';
import { actorContextFrom } from '@investally/noyau';
import { CurrentActor, Protected } from '../../identite';
import type { AuthenticatedActor } from '../../identite';
import { EditionsService, FORMATS_EXPORT, type FiltreEdition, type FormatExport, type NomEdition } from '../application/editions.service';
import type { FormeBalance, Portee, TableauDeBordDate, TotalRacine } from '../application/editions.service';
import type { Balance, CompteGrandLivre, Journal, Montants, NiveauBalance } from '../application/ports';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PREFIXE = /^\d{1,10}$/;

class EditionQuery {
  @IsUUID('all', { message: 'Exercice invalide' })
  exercice!: string;

  @Matches(DATE, { message: 'La date de début doit être au format AAAA-MM-JJ' })
  du!: string;

  @Matches(DATE, { message: 'La date de fin doit être au format AAAA-MM-JJ' })
  au!: string;

  @IsOptional()
  @IsIn(['1', '2', '3', '4', '5', '6', '7', '8', '9'], { message: 'Classe de 1 à 9' })
  classe?: string;

  @IsOptional()
  @IsUUID('all', { message: 'Journal invalide' })
  journal?: string;

  @IsOptional()
  @Matches(PREFIXE, { message: 'Compte de début : chiffres seulement' })
  compteDe?: string;

  @IsOptional()
  @Matches(PREFIXE, { message: 'Compte de fin : chiffres seulement' })
  compteA?: string;

  /** Édition provisoire (RAF-2, D128) : « true » ajoute les brouillons du dossier ; absent ou « false » : pièces validées seulement. */
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'Édition provisoire : true ou false' })
  provisoire?: string;

  /** Balance, niveau de détail (R1g, D133) : comptes (par défaut), comptes avec sous-totaux, ou regroupée par racine. */
  @IsOptional()
  @IsIn(['comptes', 'sous-totaux', 'regroupee'], { message: 'Niveau : comptes, sous-totaux ou regroupee' })
  niveau?: string;

  /** Balance regroupée : racines de 2, 3 ou 4 chiffres (2 par défaut). */
  @IsOptional()
  @IsIn(['2', '3', '4'], { message: 'Longueur de racine : 2, 3 ou 4' })
  longueurRacine?: string;

  /** Balance : « true » ajoute à zéro les comptes actifs du plan sans mouvement (R1g, D133). */
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'Comptes sans mouvement : true ou false' })
  sansMouvement?: string;

  /** Grand livre : les comptes qui commencent par ces chiffres, avec leur total (R1g, D133) ; pas avec une plage de comptes. */
  @IsOptional()
  @Matches(PREFIXE, { message: 'Racine : chiffres seulement' })
  racine?: string;
}

const filtre = (q: EditionQuery): FiltreEdition => ({
  exerciceId: q.exercice,
  du: q.du,
  au: q.au,
  classe: q.classe,
  journalId: q.journal,
  compteDe: q.compteDe,
  compteA: q.compteA,
  provisoire: q.provisoire === 'true',
  niveau: q.niveau as NiveauBalance | undefined,
  longueurRacine: q.longueurRacine ? Number(q.longueurRacine) : undefined,
  sansMouvement: q.sansMouvement === 'true',
  racine: q.racine,
});

class TableauDeBordQuery {
  @IsUUID('all', { message: 'Exercice invalide' })
  exercice!: string;

  @Matches(DATE, { message: 'La date doit être au format AAAA-MM-JJ' })
  au!: string;
}

const EDITIONS: NomEdition[] = ['balance', 'grand-livre', 'journal'];

/**
 * Éditions comptables (R1d) : balance générale, grand livre, journal ; exports tracés. Pièces validées seulement, sauf édition
 * provisoire (`provisoire=true`, RAF-2, D128), ouverte aux mêmes droits, qui ajoute les brouillons et le dit jusque dans les exports.
 */
@ApiTags('Éditions')
@Controller('dossiers/:dossierId/editions')
export class EditionsController {
  constructor(private readonly service: EditionsService) {}

  /** Tableau de bord (R1h, D134) : mêmes droits que les éditions, pièces validées seulement. */
  @Get('tableau-de-bord')
  @Protected('finance.report.read')
  tableauDeBord(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() q: TableauDeBordQuery): Promise<TableauDeBordDate> {
    return this.service.tableauDeBord(dossierId, q.exercice, q.au);
  }

  @Get('balance')
  @Protected('finance.report.read')
  balance(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() q: EditionQuery): Promise<Balance & Portee & FormeBalance> {
    return this.service.balance(dossierId, filtre(q));
  }

  @Get('grand-livre')
  @Protected('finance.report.read')
  grandLivre(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Query() q: EditionQuery,
  ): Promise<{ comptes: CompteGrandLivre[]; totalPeriode: Montants; racine?: TotalRacine } & Portee> {
    return this.service.grandLivre(dossierId, filtre(q));
  }

  @Get('journal')
  @Protected('finance.report.read')
  journal(@Param('dossierId', new ParseUUIDPipe()) dossierId: string, @Query() q: EditionQuery): Promise<Journal & Portee> {
    return this.service.journal(dossierId, filtre(q));
  }

  /**
   * Export tracé dans le journal d'audit : CSV (séparateur « ; », UTF-8 avec BOM, formules neutralisées), PDF (A4 paysage, numéros
   * et report de page) ou classeur Excel (R1d-2, D112).
   */
  @Get(':edition/:format')
  @ApiProduces('text/csv', 'application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Protected('finance.report.export')
  async exporter(
    @Param('dossierId', new ParseUUIDPipe()) dossierId: string,
    @Param('edition', new ParseEnumPipe(EDITIONS)) edition: NomEdition,
    @Param('format', new ParseEnumPipe(FORMATS_EXPORT)) format: FormatExport,
    @Query() q: EditionQuery,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: RequestLike,
    @Res() res: Response,
  ): Promise<void> {
    const fichier = await this.service.exporter(dossierId, edition, format, filtre(q), actorContextFrom(req, actor));
    res.setHeader('Content-Type', fichier.type);
    res.setHeader('Content-Disposition', `attachment; filename="${fichier.nom}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.send(fichier.contenu);
  }
}

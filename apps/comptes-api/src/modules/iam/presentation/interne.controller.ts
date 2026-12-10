import { createHash } from 'node:crypto';
import {
  CanActivate, Controller, ExecutionContext, Get, Inject, Injectable, Param, ParseUUIDPipe, Query, Res, UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { DomainError } from '@investally/noyau';
import { COMPTES_CONFIG, ComptesConfig } from '../application/comptes-config';
import { ComptesInternesHandler, EtatDeSessionHandler } from '../application/interne/interne.queries';
import { LotInterneDto, RechercheInterneDto } from './dto/interne.dto';

/** Préfixe de l'interface interne : HORS de `/api` (l'aiguilleur ne transmet que `/api/*` au service des comptes). */
export const PREFIXE_INTERNE = 'interne/v1';

interface RequeteInterne {
  headers: Record<string, string | string[] | undefined>;
  appelant?: string;
}

/**
 * Interface interne (D87) : seuls les services qui présentent un jeton de service connu (`SERVICE_TOKENS`, par empreinte)
 * passent. Défense en profondeur : une requête relayée par l'aiguilleur (en-tête `X-Forwarded-For`) n'est jamais une
 * requête interne ; elle reçoit « introuvable », comme si la route n'existait pas.
 */
@Injectable()
export class JetonDeServiceGuard implements CanActivate {
  constructor(@Inject(COMPTES_CONFIG) private readonly config: ComptesConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequeteInterne>();
    if (request.headers['x-forwarded-for'] !== undefined || request.headers['x-forwarded-host'] !== undefined) {
      throw new DomainError('NOT_FOUND', 'Ressource introuvable');
    }
    const header = request.headers.authorization;
    const jeton = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    const appelant = jeton.length >= 32 && jeton.length <= 512 ? this.config.jetonsDeService.get(createHash('sha256').update(jeton).digest('hex')) : undefined;
    if (!appelant) throw new DomainError('UNAUTHENTICATED', 'Jeton de service invalide');
    request.appelant = appelant;
    return true;
  }
}

/**
 * Ce que les plateformes demandent au service des comptes (LC-1, LC-4) : état d'une session (mis en cache 60 s par
 * l'appelant) et lecture des comptes pour lier une fiche du personnel à un compte. Pas de limite de débit par adresse :
 * l'appelant est authentifié et ses demandes sont bornées par son cache.
 */
@ApiExcludeController()
@SkipThrottle()
@UseGuards(JetonDeServiceGuard)
@Controller(PREFIXE_INTERNE)
export class InterneController {
  constructor(
    private readonly etatDeSession: EtatDeSessionHandler,
    private readonly comptes: ComptesInternesHandler,
  ) {}

  @Get('sessions/:id')
  session(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.etatDeSession.execute(id);
  }

  @Get('comptes')
  rechercher(@Query() query: RechercheInterneDto, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.comptes.rechercher({ recherche: query.recherche, limite: query.limite });
  }

  @Get('comptes/assignables')
  assignables(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.comptes.assignables();
  }

  @Get('comptes/lot')
  lot(@Query() query: LotInterneDto, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.comptes.lireLot(query.ids);
  }

  @Get('comptes/:id')
  lire(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.comptes.lire(id);
  }
}

function noStore(res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
}

import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Plateforme } from '@investally/acces';
import { actorContextFrom } from '@investally/noyau';
import { AuthenticatedActor } from '../application/authenticate-access-token.use-case';
import { AcknowledgeEmergencyAlertUseCase, ListOpenEmergencyAlertsHandler } from '../application/admin/emergency-access.use-cases';
import { CheckServicesHandler, ListActiveSessionsHandler, ListSupervisionEventsHandler, SupervisionStream } from '../application/admin/supervision.queries';
import { CurrentActor } from './access-token.guard';
import { SupervisionPageDto } from './dto/supervision.dto';
import { PlateformeRequise, Protected } from './protected.decorator';

/** Données personnelles techniques (adresses IP, appareils) : jamais en cache. */
function noStore(res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
}

/**
 * Supervision (D93, CPT4-4) : lecture seule, sans aucune action. Superviseur et administrateurs des comptes, depuis
 * l'Administration seulement : les droits `iam.session` sont transverses, la plateforme est donc imposée ici.
 */
@ApiTags('admin')
@PlateformeRequise(Plateforme.Administration)
@Controller('admin/supervision')
export class SupervisionController {
  constructor(
    private readonly sessions: ListActiveSessionsHandler,
    private readonly events: ListSupervisionEventsHandler,
    private readonly services: CheckServicesHandler,
  ) {}

  /** Sessions ouvertes de tous les comptes, toutes plateformes. */
  @Get('sessions')
  @Protected('iam.session.read', { minScope: 'ALL' })
  activeSessions(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.sessions.execute();
  }

  /** Connexions réussies et échouées de tous les comptes (90 jours). */
  @Get('logins')
  @Protected('iam.session.read', { minScope: 'ALL' })
  logins(@Query() query: SupervisionPageDto, @Res({ passthrough: true }) res: Response) {
    return this.page('logins', query, res);
  }

  /** Refus d'accès : permission absente, portée insuffisante ou mauvaise plateforme (90 jours). */
  @Get('denials')
  @Protected('audit.log.read', { minScope: 'ALL' })
  denials(@Query() query: SupervisionPageDto, @Res({ passthrough: true }) res: Response) {
    return this.page('denials', query, res);
  }

  /** Journal des actions sur les comptes : invitations, rôles, coupures, réinitialisations, demandes à deux (90 jours). */
  @Get('journal')
  @Protected('audit.log.read', { minScope: 'ALL' })
  journal(@Query() query: SupervisionPageDto, @Res({ passthrough: true }) res: Response) {
    return this.page('journal', query, res);
  }

  /** État des services, vérifié à la demande. */
  @Get('services')
  @Protected('audit.log.read', { minScope: 'ALL' })
  serviceStatus(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.services.execute();
  }

  private page(stream: SupervisionStream, query: SupervisionPageDto, res: Response) {
    noStore(res);
    return this.events.execute({ stream, limit: query.limit, before: query.before ? new Date(query.before) : undefined });
  }
}

/**
 * Alertes de connexion du compte de secours (D93, CPT4-5) : lues par les administrateurs et le superviseur (bandeau),
 * acquittées par un administrateur des comptes, jamais par le compte de secours lui-même.
 */
@ApiTags('admin')
@PlateformeRequise(Plateforme.Administration)
@Controller('admin/alerts')
export class EmergencyAlertsController {
  constructor(
    private readonly listOpen: ListOpenEmergencyAlertsHandler,
    private readonly acknowledge: AcknowledgeEmergencyAlertUseCase,
  ) {}

  @Get()
  @Protected('audit.log.read', { minScope: 'ALL' })
  list(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.listOpen.execute();
  }

  @Post(':id/acknowledge')
  @HttpCode(204)
  @Protected('iam.user.update', { minScope: 'ALL' })
  async acknowledgeOne(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request): Promise<void> {
    await this.acknowledge.execute({ alertId: id, actor: { ...actorContextFrom(req, actor), userId: actor.userId } });
  }
}

import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Plateforme } from '@investally/acces';
import { actorContextFrom } from '@investally/noyau';
import { InviteUserUseCase, ResendInvitationUseCase } from '../application/admin/invitations.use-cases';
import { IssuePasswordResetUseCase } from '../application/admin/password-reset.use-cases';
import {
  ListOwnSessionsHandler,
  LoginHistoryHandler,
  RevokeOtherSessionsUseCase,
  RevokeSessionUseCase,
  RevokeUserSessionsUseCase,
} from '../application/admin/session-management.use-cases';
import { AssignRolesUseCase, SetUserStatusUseCase, UpdateUserUseCase } from '../application/admin/user-management.use-cases';
import { GetUserHandler, ListRolesHandler, ListUsersHandler } from '../application/admin/user-queries';
import { AuthenticatedActor } from '../application/authenticate-access-token.use-case';
import { ResetMfaUseCase } from '../application/mfa-management.use-cases';
import { isPending } from '../application/admin/admin-request-gate';
import { ApproveAdminRequestUseCase, CloseAdminRequestUseCase, ListAdminRequestsHandler } from '../application/admin/admin-requests.use-cases';
import type { AccessContext } from '../application/access-types';
import { CurrentActor } from './access-token.guard';
import { AssignRolesDto, InviteUserDto, ListUsersDto, LoginHistoryQueryDto, RevokeUserSessionsDto, UpdateUserDto } from './dto/admin.dto';
import { Access, PlateformeRequise, Protected } from './protected.decorator';

/** Les réponses d'administration ne doivent jamais être mises en cache (données personnelles). */
function noStore(res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
}

/**
 * Opération mise en attente d'un second administrateur (D93) : 202 Accepted, rien n'est encore appliqué. Sinon, le
 * code de la route s'applique.
 */
function acceptedIfPending<T>(result: T, res: Response): T {
  if (isPending(result)) res.status(202);
  return result;
}

/**
 * Routes d'administration des utilisateurs (`/admin/users`) : chaque route exige une permission, certaines un MFA
 * récent.
 */
@ApiTags('admin')
// Administration des comptes : uniquement depuis une session de la plateforme Administration (D88).
@PlateformeRequise(Plateforme.Administration)
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly listUsers: ListUsersHandler,
    private readonly getUser: GetUserHandler,
    private readonly inviteUser: InviteUserUseCase,
    private readonly resendInvitation: ResendInvitationUseCase,
    private readonly updateUser: UpdateUserUseCase,
    private readonly setStatus: SetUserStatusUseCase,
    private readonly assignRoles: AssignRolesUseCase,
    private readonly resetMfa: ResetMfaUseCase,
    private readonly issueReset: IssuePasswordResetUseCase,
    private readonly revokeSessions: RevokeUserSessionsUseCase,
  ) {}

  @Get()
  @Protected('iam.user.read')
  list(@Query() query: ListUsersDto, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.listUsers.execute({ page: query.page, pageSize: query.pageSize, search: query.search, status: query.status });
  }

  @Get(':id')
  @Protected('iam.user.read')
  get(@Param('id', ParseUUIDPipe) id: string, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.getUser.execute(id);
  }

  /** Crée un compte en attente et envoie le lien d'activation (48 h, usage unique). Attribue des rôles : MFA récent exigé. */
  @Post()
  @HttpCode(201)
  @Protected('iam.user.create', { stepUp: true })
  async invite(
    @Body() dto: InviteUserDto,
    @Access() access: AccessContext,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return acceptedIfPending(await this.inviteUser.execute({ ...dto, access, actor: actorContextFrom(req, actor) }), res);
  }

  @Post(':id/invitations')
  @HttpCode(200)
  @Protected('iam.user.create')
  resend(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.resendInvitation.execute({ userId: id, actor: actorContextFrom(req, actor) });
  }

  @Patch(':id')
  @Protected('iam.user.update')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.updateUser.execute({ userId: id, displayName: dto.displayName, managerId: dto.managerId, actor: actorContextFrom(req, actor) });
  }

  @Post(':id/disable')
  @HttpCode(200)
  @Protected('iam.user.disable', { stepUp: true })
  disable(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.setStatus.execute({ userId: id, enabled: false, actor: actorContextFrom(req, actor) });
  }

  @Post(':id/enable')
  @HttpCode(200)
  @Protected('iam.user.disable', { stepUp: true })
  async enable(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return acceptedIfPending(await this.setStatus.execute({ userId: id, enabled: true, actor: actorContextFrom(req, actor) }), res);
  }

  /** Remplace les rôles. Interdit pour soi-même ; exige un MFA récent. */
  @Put(':id/roles')
  @Protected('iam.user.assign_role', { stepUp: true })
  async roles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignRolesDto,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return acceptedIfPending(await this.assignRoles.execute({ userId: id, roles: dto.roles, actor: actorContextFrom(req, actor) }), res);
  }

  /**
   * Perte du téléphone : supprime le secret et les codes de secours, révoque toutes les sessions (204). Pour un
   * administrateur : demande mise en attente d'un second administrateur (202, D93).
   */
  @Post(':id/mfa/reset')
  @HttpCode(204)
  @Protected('iam.user.reset_mfa', { stepUp: true })
  async resetUserMfa(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.resetMfa.execute({ targetUserId: id, actor: actorContextFrom(req, actor) });
    return isPending(result) ? acceptedIfPending(result, res) : undefined;
  }

  /** Mot de passe oublié, côté administrateur : envoie un lien de réinitialisation (48 h, usage unique). Jamais pour soi-même. */
  @Post(':id/password-reset')
  @HttpCode(200)
  @Protected('iam.user.reset_password', { stepUp: true })
  async sendPasswordReset(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return acceptedIfPending(await this.issueReset.execute({ userId: id, actor: actorContextFrom(req, actor) }), res);
  }

  /** Agit sur n'importe quel utilisateur : exige la portée « Tous » dès la garde (la portée « propre » ne suffit pas). */
  @Post(':id/sessions/revoke')
  @HttpCode(200)
  @Protected('iam.session.revoke', { stepUp: true, minScope: 'ALL' })
  revokeAll(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevokeUserSessionsDto,
    @Access() access: AccessContext,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
  ) {
    return this.revokeSessions.execute({ targetUserId: id, plateforme: dto.plateforme, access, actor: actorContextFrom(req, actor) });
  }
}

/**
 * Demandes de validation à deux (`/admin/requests`, D93, CPT4-2) : un second administrateur approuve ou refuse ce qu'un
 * premier a demandé ; l'auteur peut annuler la sienne. Chaque décision vérifie en plus la permission de l'opération visée.
 */
@ApiTags('admin')
@PlateformeRequise(Plateforme.Administration)
@Controller('admin/requests')
export class AdminRequestsController {
  constructor(
    private readonly listRequests: ListAdminRequestsHandler,
    private readonly approveRequest: ApproveAdminRequestUseCase,
    private readonly closeRequest: CloseAdminRequestUseCase,
  ) {}

  @Get()
  @Protected('iam.user.read')
  list(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.listRequests.execute();
  }

  /** Approuve et applique : jamais sa propre demande ; second facteur récent exigé. */
  @Post(':id/approve')
  @HttpCode(200)
  @Protected('iam.user.read', { stepUp: true })
  approve(@Param('id', ParseUUIDPipe) id: string, @Access() access: AccessContext, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.approveRequest.execute({ requestId: id, access, actor: actorContextFrom(req, actor) });
  }

  /** Refuse : rien n'est appliqué. Jamais sa propre demande (l'auteur annule). */
  @Post(':id/reject')
  @HttpCode(200)
  @Protected('iam.user.read')
  reject(@Param('id', ParseUUIDPipe) id: string, @Access() access: AccessContext, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.closeRequest.execute({ requestId: id, decision: 'reject', access, actor: actorContextFrom(req, actor) });
  }

  /** Annule sa propre demande. */
  @Post(':id/cancel')
  @HttpCode(200)
  @Protected('iam.user.read')
  cancel(@Param('id', ParseUUIDPipe) id: string, @Access() access: AccessContext, @CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.closeRequest.execute({ requestId: id, decision: 'cancel', access, actor: actorContextFrom(req, actor) });
  }
}

/** Route de lecture du catalogue des rôles (`/admin/roles`). */
@ApiTags('admin')
// Administration des comptes : uniquement depuis une session de la plateforme Administration (D88).
@PlateformeRequise(Plateforme.Administration)
@Controller('admin/roles')
export class AdminRolesController {
  constructor(private readonly listRoles: ListRolesHandler) {}

  @Get()
  @Protected('iam.role.read')
  list(@Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.listRoles.execute();
  }
}

/** Mes sessions : je vois et je révoque les miennes (un administrateur des comptes, en portée Tous, peut révoquer celles des autres). */
@ApiTags('auth')
@Controller('auth/sessions')
export class SessionsController {
  constructor(
    private readonly listOwn: ListOwnSessionsHandler,
    private readonly revoke: RevokeSessionUseCase,
    private readonly revokeOthers: RevokeOtherSessionsUseCase,
    private readonly history: LoginHistoryHandler,
  ) {}

  @Get()
  @Protected('iam.session.read')
  list(@CurrentActor() actor: AuthenticatedActor, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.listOwn.execute(actor);
  }

  /** Mon historique de connexions (90 jours, réussies et échouées) : toujours le MIEN, jamais celui d'un autre. */
  @Get('history')
  @Protected('iam.session.read')
  loginHistory(@Query() query: LoginHistoryQueryDto, @CurrentActor() actor: AuthenticatedActor, @Res({ passthrough: true }) res: Response) {
    noStore(res);
    return this.history.execute({ userId: actor.userId, limit: query.limit, before: query.before ? new Date(query.before) : undefined });
  }

  /** Déconnecte tous mes autres appareils (la session courante reste ouverte). Exige un MFA récent. */
  @Post('revoke-others')
  @HttpCode(200)
  @Protected('iam.session.revoke', { stepUp: true })
  revokeAllOthers(@CurrentActor() actor: AuthenticatedActor, @Req() req: Request) {
    return this.revokeOthers.execute({ userId: actor.userId, sessionId: actor.sessionId, actor: actorContextFrom(req, actor) });
  }

  @Delete(':id')
  @HttpCode(204)
  @Protected('iam.session.revoke')
  async revokeOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Access() access: AccessContext,
    @CurrentActor() actor: AuthenticatedActor,
    @Req() req: Request,
  ): Promise<void> {
    await this.revoke.execute({ sessionId: id, access, actor: actorContextFrom(req, actor) });
  }
}

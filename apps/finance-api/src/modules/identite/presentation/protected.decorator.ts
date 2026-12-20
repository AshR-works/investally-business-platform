import { CanActivate, ExecutionContext, Injectable, SetMetadata, UseGuards, applyDecorators, createParamDecorator } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DomainError, actorContextFrom } from '@investally/noyau';
import type { AccessContext } from '@investally/acces';
import { AuthentifierRequeteUseCase, AuthenticatedActor } from '../application/authentifier-requete.use-case';
import { AutorisationService, ScopeName } from '../application/autorisation.service';
import { type Perimetre, PerimetreService } from '../application/perimetre.service';

export const PERMISSION_KEY = 'finance:permission';
export const MIN_SCOPE_KEY = 'finance:min-scope';

const BEARER = /^Bearer ([A-Za-z0-9._~+/=-]+)$/;
/** Identifiant de société bien formé ; un identifiant mal formé est laissé aux validations de la route (400). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RequeteFinance {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  params?: Record<string, string | undefined>;
  actor?: AuthenticatedActor;
  access?: AccessContext;
  perimetre?: Perimetre;
}

/** Identité : jeton Finance valide et session active (sinon 401 avec `WWW-Authenticate: invalid_token`, pour que le client rafraîchisse). */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authentifier: AuthentifierRequeteUseCase) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequeteFinance>();
    const header = request.headers.authorization;
    const match = BEARER.exec(typeof header === 'string' ? header : '');
    const actor = match ? await this.authentifier.execute(match[1]) : null;
    if (!actor) {
      context.switchToHttp().getResponse<{ setHeader(name: string, value: string): void }>().setHeader('WWW-Authenticate', 'Bearer error="invalid_token"');
      throw new DomainError('UNAUTHENTICATED', 'Authentification requise');
    }
    request.actor = actor;
    return true;
  }
}

/** Second facteur vérifié pour la session (jeton portant `otp`), sinon 403 `MFA_REQUIRED`. */
@Injectable()
export class RequireMfaGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!context.switchToHttp().getRequest<RequeteFinance>().actor?.mfaVerified) throw new DomainError('MFA_REQUIRED', 'Vérification MFA requise');
    return true;
  }
}

/**
 * Permission déclarée par `@Protected` (refus si aucune), portée minimale éventuelle ; pose le contexte d'accès sur la requête.
 * Puis la société (D124, ADR-0025) : toute route qui porte `:dossierId` exige que la société soit dans le périmètre de la personne,
 * sinon elle est « introuvable » (404, anti-IDOR). La garde vaut pour toutes les routes protégées, présentes et futures.
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly autorisation: AutorisationService,
    private readonly perimetres: PerimetreService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.get<string | undefined>(PERMISSION_KEY, context.getHandler());
    if (!permission) throw new DomainError('FORBIDDEN', 'Accès refusé');
    const request = context.switchToHttp().getRequest<RequeteFinance>();
    if (!request.actor) throw new DomainError('UNAUTHENTICATED', 'Authentification requise');
    const access = await this.autorisation.contextePour(request.actor);
    const minScope = this.reflector.get<ScopeName | undefined>(MIN_SCOPE_KEY, context.getHandler());
    await this.autorisation.exiger(access, permission, actorContextFrom(request, request.actor), minScope);
    request.access = access;
    const perimetre = await this.perimetres.pour(request.actor.userId, request.actor.droits);
    request.perimetre = perimetre;
    const dossierId = request.params?.dossierId;
    if (dossierId !== undefined && UUID.test(dossierId) && !this.perimetres.couvre(perimetre, dossierId)) {
      await this.autorisation.refuserSociete(dossierId, actorContextFrom(request, request.actor));
    }
    return true;
  }
}

/**
 * Protège une route Finance : identité (jeton Finance, session active) → second facteur → permission. Aucune action Finance n'exige
 * de vérification récente (step-up) : l'API Finance n'en a pas les moyens et n'en déclare pas.
 */
export function Protected(permission: string, options: { minScope?: ScopeName } = {}) {
  return applyDecorators(
    SetMetadata(PERMISSION_KEY, permission),
    SetMetadata(MIN_SCOPE_KEY, options.minScope),
    UseGuards(AccessTokenGuard, RequireMfaGuard, PermissionGuard),
    ApiBearerAuth(),
  );
}

/** Contexte d'accès de l'appelant (droits, équipe), derrière `@Protected`. */
export const Access = createParamDecorator((_data: unknown, context: ExecutionContext): AccessContext => {
  const access = context.switchToHttp().getRequest<RequeteFinance>().access;
  if (!access) throw new DomainError('FORBIDDEN', 'Accès refusé');
  return access;
});

/** Périmètre de l'appelant dans le groupe (D124), derrière `@Protected` : sert à filtrer les listes de sociétés. */
export const PerimetreCourant = createParamDecorator((_data: unknown, context: ExecutionContext): Perimetre => {
  const perimetre = context.switchToHttp().getRequest<RequeteFinance>().perimetre;
  if (!perimetre) throw new DomainError('FORBIDDEN', 'Accès refusé');
  return perimetre;
});

/** Identité de l'appelant authentifié, derrière `@Protected`. */
export const CurrentActor = createParamDecorator((_data: unknown, context: ExecutionContext): AuthenticatedActor => {
  return context.switchToHttp().getRequest<{ actor: AuthenticatedActor }>().actor;
});

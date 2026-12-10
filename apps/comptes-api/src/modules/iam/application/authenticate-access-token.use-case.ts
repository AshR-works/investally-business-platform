import { Inject, Injectable } from '@nestjs/common';
import { DroitsDePlateforme, Plateforme } from '@investally/acces';
import { CLOCK, Clock } from '@investally/noyau';
import { SESSION_REPOSITORY, SessionRepository, USER_REPOSITORY, UserRepository } from '../domain/auth-repositories';
import { ACCESS_TOKEN_SERVICE, AccessTokenService } from './ports';

/** Identité de l'appelant, établie à partir d'un jeton d'accès valide ET d'une session encore active. */
export interface AuthenticatedActor {
  userId: string;
  sessionId: string;
  /** Plateforme du jeton et de la session (identiques, sinon le jeton est refusé). */
  plateforme: Plateforme;
  /** Droits portés par le jeton (information : le service des comptes relit les siens en base à chaque requête). */
  droits: DroitsDePlateforme;
  /** `true` seulement si le second facteur a été vérifié (S3.2). Les endpoints métier l'exigeront en S3.3. */
  mfaVerified: boolean;
  /** MFA vérifié depuis moins de 10 minutes : condition du step-up pour les actions sensibles. */
  hasFreshMfa: boolean;
}

/**
 * Vérifie le jeton (signature, expiration) puis l'état de la session : une session déconnectée, révoquée ou
 * expirée refuse immédiatement le jeton, même encore valide cryptographiquement (révocation immédiate).
 */
@Injectable()
export class AuthenticateAccessTokenUseCase {
  constructor(
    @Inject(ACCESS_TOKEN_SERVICE) private readonly tokens: AccessTokenService,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /**
   * Authentifie un jeton d'accès : signature et échéance, session encore active, compte autorisé à se connecter, MFA
   * effectivement vérifié. `null` à la moindre défaillance.
   */
  async execute(token: string): Promise<AuthenticatedActor | null> {
    const now = this.clock.now();
    const claims = await this.tokens.verify(token, now);
    if (!claims) return null;

    const session = await this.sessions.findById(claims.sid);
    if (!session || session.userId !== claims.sub || !session.isActive(now)) return null;
    // Le jeton d'une plateforme ne vaut que pour la session de cette plateforme (D82).
    if (session.plateforme !== claims.plateforme) return null;

    const user = await this.users.findById(session.userId);
    if (!user || !user.canAuthenticate()) return null;

    const otp = claims.amr.includes('otp');
    return {
      userId: user.id,
      sessionId: session.id,
      plateforme: session.plateforme,
      droits: claims.droits,
      mfaVerified: session.mfaVerified && otp,
      hasFreshMfa: otp && session.hasFreshMfa(now),
    };
  }
}

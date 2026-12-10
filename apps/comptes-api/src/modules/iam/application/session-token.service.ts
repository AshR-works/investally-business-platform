import { Inject, Injectable } from '@nestjs/common';
import { droitsPourPlateforme } from '@investally/acces';
import { ID_GENERATOR, IdGenerator } from '@investally/noyau';
import { GRANT_READER, GrantReader, REFRESH_TOKEN_REPOSITORY, RefreshTokenRepository } from '../domain/auth-repositories';
import { SessionPolicy } from '../domain/session-policy';
import { UserSession } from '../domain/user-session';
import { ACCESS_TOKEN_SERVICE, AccessTokenService, REFRESH_TOKEN_FACTORY, RefreshTokenFactory } from './ports';

/** Jeton d'accès et jeton de rafraîchissement émis, avec leurs échéances. */
export interface IssuedTokens {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

/**
 * Émet les jetons d'une session (connexion, rotation, second facteur). Le jeton d'accès vise la plateforme de la session
 * et porte les droits du compte sur cette plateforme, relus en base à chaque émission (D88, LC-2).
 */
@Injectable()
export class SessionTokenService {
  constructor(
    @Inject(ACCESS_TOKEN_SERVICE) private readonly accessTokens: AccessTokenService,
    @Inject(REFRESH_TOKEN_FACTORY) private readonly refreshFactory: RefreshTokenFactory,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
    @Inject(GRANT_READER) private readonly grants: GrantReader,
  ) {}

  /** Émet le jeton d'accès et un nouveau jeton de rafraîchissement (dont l'empreinte est stockée) pour une session. */
  async issue(input: { session: UserSession; policy: SessionPolicy; familyId: string; amr: string[]; now: Date }): Promise<IssuedTokens> {
    const { session, policy, familyId, now } = input;

    const refresh = this.refreshFactory.generate();
    // Le jeton de rafraîchissement ne survit jamais à la session.
    const refreshTokenExpiresAt = session.expiresAt;
    await this.refreshTokens.save({
      id: this.ids.next(),
      sessionId: session.id,
      familyId,
      tokenHash: refresh.hash,
      issuedAt: now,
      expiresAt: refreshTokenExpiresAt,
      usedAt: null,
      revokedAt: null,
    });

    const access = await this.issueAccess(input);
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: refresh.token,
      refreshTokenExpiresAt,
    };
  }

  /** Émet un jeton d'accès seul (après la vérification du second facteur) : plateforme de la session, droits du moment. */
  async issueAccess(input: { session: UserSession; policy: SessionPolicy; amr: string[]; now: Date }): Promise<{ token: string; expiresAt: Date }> {
    const { session, policy, amr, now } = input;
    const droits = droitsPourPlateforme(await this.grants.grantsOf(session.userId), session.plateforme);
    return this.accessTokens.issue({ sub: session.userId, sid: session.id, amr, plateforme: session.plateforme, droits }, policy.accessTokenMs, now);
  }
}

import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, Clock } from '@investally/noyau';
import type { DroitsDePlateforme } from '@investally/acces';
import { EtatDesSessionsService } from './etat-des-sessions.service';
import { VERIFICATEUR_DE_JETON, VerificateurDeJeton } from './ports';

/** Identité de l'appelant d'une requête Finance, telle que la portent le jeton et l'état de sa session. */
export interface AuthenticatedActor {
  userId: string;
  sessionId: string;
  /** Second facteur vérifié pour cette session (`amr` contient `otp`). */
  mfaVerified: boolean;
  /** Droits du compte sur la plateforme Finance, lus dans le jeton (LC-2). */
  droits: DroitsDePlateforme;
}

/**
 * Authentifie une requête Finance : jeton valide (clé publique, émetteur, audience Finance, échéance), puis session active selon le
 * service des comptes (mémorisée 60 s). Refus par défaut : tout autre cas renvoie `null`.
 */
@Injectable()
export class AuthentifierRequeteUseCase {
  constructor(
    @Inject(VERIFICATEUR_DE_JETON) private readonly jetons: VerificateurDeJeton,
    private readonly sessions: EtatDesSessionsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(jeton: string): Promise<AuthenticatedActor | null> {
    const claims = await this.jetons.verifier(jeton, this.clock.now());
    if (!claims) return null;
    if (!(await this.sessions.accepte(claims.sid, claims.sub))) return null;
    return { userId: claims.sub, sessionId: claims.sid, mfaVerified: claims.amr.includes('otp'), droits: claims.droits };
  }
}

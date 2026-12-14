import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK, Clock } from '@investally/noyau';
import { Plateforme } from '@investally/acces';
import { FINANCE_CONFIG, FinanceConfig } from './finance-config';
import { SOURCE_ETAT_DE_SESSION, SourceEtatDeSession } from './ports';

interface Memoire {
  active: boolean;
  utilisateur: string | null;
  plateforme: string | null;
  expire: number;
}

/** Nombre maximal de sessions mémorisées (borne la mémoire ; au-delà, les plus anciennes sont oubliées). */
const CAPACITE = 10_000;

/**
 * LC-1 = C (D88) : une requête Finance n'est acceptée que si sa session est active selon le service des comptes. La réponse est
 * mémorisée 60 secondes : une révocation agit donc en une minute au plus. Si le service des comptes ne répond pas et que
 * la session n'est pas en mémoire, le jeton (signé, non expiré, 15 min au plus) reste accepté : une panne du service des
 * comptes n'arrête pas la Finance. Une réponse « inactive » mémorisée, elle, n'est jamais levée par une panne.
 */
@Injectable()
export class EtatDesSessionsService {
  private readonly logger = new Logger('EtatDesSessions');
  private readonly memoire = new Map<string, Memoire>();

  constructor(
    @Inject(SOURCE_ETAT_DE_SESSION) private readonly source: SourceEtatDeSession,
    @Inject(FINANCE_CONFIG) private readonly config: FinanceConfig,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Vrai si la session peut servir à cet utilisateur sur la plateforme Finance. */
  async accepte(sessionId: string, userId: string): Promise<boolean> {
    const now = this.clock.now().getTime();
    const connu = this.memoire.get(sessionId);
    if (connu && connu.expire > now) return this.conforme(connu, userId);

    const etat = await this.source.lire(sessionId);
    if (etat === 'indisponible') {
      // Dernier état connu, même périmé : une session vue inactive reste refusée ; sinon le jeton fait foi jusqu'à son échéance.
      if (connu) return this.conforme(connu, userId);
      this.logger.warn('Service des comptes injoignable : jeton accepté sur sa seule signature (LC-1)');
      return true;
    }
    const memoire: Memoire = etat.active
      ? { active: true, utilisateur: etat.utilisateur, plateforme: etat.plateforme, expire: now + this.config.cacheSessionMs }
      : { active: false, utilisateur: null, plateforme: null, expire: now + this.config.cacheSessionMs };
    this.memoriser(sessionId, memoire);
    return this.conforme(memoire, userId);
  }

  private conforme(etat: Memoire, userId: string): boolean {
    return etat.active && etat.utilisateur === userId && etat.plateforme === Plateforme.Finance;
  }

  private memoriser(sessionId: string, etat: Memoire): void {
    this.memoire.delete(sessionId);
    if (this.memoire.size >= CAPACITE) this.memoire.delete(this.memoire.keys().next().value as string);
    this.memoire.set(sessionId, etat);
  }
}

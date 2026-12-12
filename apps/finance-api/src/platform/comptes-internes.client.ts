import { Inject, Injectable } from '@nestjs/common';
import { FINANCE_CONFIG, FinanceConfig } from './app-config.loader';

/** Réponse du service des comptes, ou `indisponible` (arrêté, injoignable, trop lent, réponse illisible, erreur 5xx). */
export type ReponseInterne = { statut: number; corps: unknown } | 'indisponible';

/**
 * Client de l'interface interne du service des comptes (D87) : jeton de service, délai court, aucune nouvelle tentative.
 * Ne lève jamais : une panne du service des comptes est une réponse (`indisponible`) que chaque appelant traite (LC-1, LC-4).
 */
@Injectable()
export class ComptesInternesClient {
  constructor(@Inject(FINANCE_CONFIG) private readonly config: FinanceConfig) {}

  async lire(chemin: string): Promise<ReponseInterne> {
    if (!this.config.jetonDeService) return 'indisponible';
    try {
      const res = await fetch(`${this.config.comptesUrl}${chemin}`, {
        headers: { authorization: `Bearer ${this.config.jetonDeService}`, accept: 'application/json', 'user-agent': 'investally-finance-api' },
        signal: AbortSignal.timeout(this.config.delaiComptesMs),
        redirect: 'error',
      });
      if (res.status >= 500) return 'indisponible';
      const texte = await res.text();
      return { statut: res.status, corps: texte ? JSON.parse(texte) : null };
    } catch {
      return 'indisponible';
    }
  }
}

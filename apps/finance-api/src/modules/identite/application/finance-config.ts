/** Réglages propres à l'API Finance : où joindre le service des comptes, et avec quel jeton de service (D87, LC-1, LC-4). */
export interface FinanceConfig {
  /** Adresse de l'interface interne du service des comptes (réseau des échanges), sans barre finale. */
  comptesUrl: string;
  /** Jeton de service présenté au service des comptes ; `null` en développement sans service des comptes (lecture des comptes indisponible). */
  jetonDeService: string | null;
  /** Durée pendant laquelle l'état d'une session est mémorisé (LC-1 : 60 secondes). */
  cacheSessionMs: number;
  /** Délai au-delà duquel le service des comptes est réputé indisponible. */
  delaiComptesMs: number;
}

export const FINANCE_CONFIG = Symbol('FinanceConfig');

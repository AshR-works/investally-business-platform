import type { Plateforme } from '@investally/acces';

/**
 * Réglages propres au service des comptes (CPT-1), lus par la plateforme technique (`platform/plateformes-config.ts`) :
 * quelle origine désigne quelle plateforme, quels services peuvent appeler l'interface interne, et quelles sondes la
 * supervision interroge.
 */
export interface ComptesConfig {
  /** Origine du navigateur (schéma, hôte, port) → plateforme. La plateforme d'une connexion se déduit de l'origine (D82). */
  plateformesParOrigine: ReadonlyMap<string, Plateforme>;
  /** Empreinte SHA-256 (hexadécimal) d'un jeton de service → nom de l'appelant (`RH`). Les jetons eux-mêmes ne sont jamais ici. */
  jetonsDeService: ReadonlyMap<string, string>;
  /** Nom d'un service → adresse de sa sonde `health/ready` (supervision, D93) : `RH` → `http://127.0.0.1:3011/health/ready`. */
  sondesDeService: ReadonlyMap<string, string>;
}

export const COMPTES_CONFIG = Symbol('ComptesConfig');

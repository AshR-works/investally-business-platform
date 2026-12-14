import { PLATEFORMES, Plateforme } from '@investally/acces';
import type { ComptesConfig } from '../modules/iam/application/comptes-config';

export { COMPTES_CONFIG } from '../modules/iam/application/comptes-config';
export type { ComptesConfig } from '../modules/iam/application/comptes-config';

/** Développement : CRM (apps/web, 3000), RH (apps/hr-web, 3002), Administration (3003, CPT-3), Finance (3004) et Assets (3005), à venir. */
const ORIGINES_DE_DEVELOPPEMENT =
  'CRM=http://127.0.0.1:3000,http://localhost:3000;RH=http://127.0.0.1:3002,http://localhost:3002;ADMINISTRATION=http://127.0.0.1:3003,http://localhost:3003;FINANCE=http://127.0.0.1:3004,http://localhost:3004;ASSETS=http://127.0.0.1:3005,http://localhost:3005';

/**
 * `PLATFORM_ORIGINS` : `RH=https://rh.exemple.cm;ADMINISTRATION=https://admin.exemple.cm` (plusieurs origines par plateforme
 * séparées par des virgules). Obligatoire en production, en https ; une origine ne désigne jamais deux plateformes.
 */
export function parsePlateformesParOrigine(raw: string | undefined, production: boolean): Map<string, Plateforme> {
  const value = raw?.trim() || (production ? '' : ORIGINES_DE_DEVELOPPEMENT);
  if (!value)
    throw new Error('PLATFORM_ORIGINS est obligatoire en production (par exemple « RH=https://rh.exemple.cm;ADMINISTRATION=https://admin.exemple.cm »)');
  const map = new Map<string, Plateforme>();
  for (const part of value
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)) {
    const [nom, liste] = part.split('=', 2).map((p) => p?.trim() ?? '');
    const plateforme = PLATEFORMES.find((p) => p === nom.toUpperCase());
    if (!plateforme) throw new Error(`PLATFORM_ORIGINS : plateforme inconnue « ${nom} » (valeurs possibles : ${PLATEFORMES.join(', ')})`);
    for (const origine of (liste ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)) {
      if (!/^https?:\/\/[^\s/]+$/.test(origine)) throw new Error(`PLATFORM_ORIGINS : origine invalide « ${origine} » (schéma et hôte, sans chemin)`);
      if (production && !origine.startsWith('https://')) throw new Error(`PLATFORM_ORIGINS : origine non https en production « ${origine} »`);
      const deja = map.get(origine);
      if (deja && deja !== plateforme) throw new Error(`PLATFORM_ORIGINS : l'origine « ${origine} » désigne deux plateformes (${deja}, ${plateforme})`);
      map.set(origine, plateforme);
    }
  }
  if (map.size === 0) throw new Error('PLATFORM_ORIGINS ne contient aucune origine');
  return map;
}

/**
 * `SERVICE_TOKENS` : `RH=<empreinte SHA-256 hexadécimale du jeton>` (plusieurs appelants séparés par `;`). Facultatif : sans
 * réglage, l'interface interne refuse tout appel. Le jeton en clair n'est connu que de l'appelant (D87 : interface interne signée).
 */
export function parseJetonsDeService(raw: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of (raw ?? '')
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)) {
    const [appelant, empreinte] = part.split('=', 2).map((p) => p?.trim() ?? '');
    if (!/^[A-Z][A-Z0-9_]{1,30}$/.test(appelant)) throw new Error(`SERVICE_TOKENS : nom d'appelant invalide « ${appelant} » (majuscules, par exemple RH)`);
    if (!/^[0-9a-f]{64}$/.test(empreinte ?? ''))
      throw new Error(`SERVICE_TOKENS : l'empreinte de « ${appelant} » doit être un SHA-256 hexadécimal (64 caractères), jamais le jeton lui-même`);
    if (map.has(empreinte)) throw new Error('SERVICE_TOKENS : deux appelants partagent le même jeton');
    map.set(empreinte, appelant);
  }
  return map;
}

/**
 * `SERVICE_HEALTH_URLS` : `RH=http://127.0.0.1:3011/health/ready` (plusieurs services séparés par `;`). Facultatif : sans
 * réglage, la supervision ne montre que le service des comptes. Adresses de sondes internes : aucune donnée n'y transite.
 */
export function parseSondesDeService(raw: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of (raw ?? '')
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)) {
    const [service, adresse] = part.split('=', 2).map((p) => p?.trim() ?? '');
    if (!/^[A-Z][A-Z0-9_]{1,30}$/.test(service)) throw new Error(`SERVICE_HEALTH_URLS : nom de service invalide « ${service} » (majuscules, par exemple RH)`);
    if (service === 'COMPTES') throw new Error('SERVICE_HEALTH_URLS : le service des comptes est toujours vérifié, ne le déclarez pas');
    if (!/^https?:\/\/[^\s]+$/.test(adresse ?? '')) throw new Error(`SERVICE_HEALTH_URLS : adresse invalide pour « ${service} » (http ou https)`);
    if (map.has(service)) throw new Error(`SERVICE_HEALTH_URLS : le service « ${service} » est déclaré deux fois`);
    map.set(service, adresse);
  }
  return map;
}

/** Lit et valide les réglages du service des comptes. */
export function loadComptesConfig(env: NodeJS.ProcessEnv = process.env): ComptesConfig {
  const production = env.NODE_ENV === 'production';
  return {
    plateformesParOrigine: parsePlateformesParOrigine(env.PLATFORM_ORIGINS, production),
    jetonsDeService: parseJetonsDeService(env.SERVICE_TOKENS),
    sondesDeService: parseSondesDeService(env.SERVICE_HEALTH_URLS),
  };
}

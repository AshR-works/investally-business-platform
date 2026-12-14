import { AppConfig, AppEnvironment } from '@investally/noyau';
import { EMETTEUR_DES_JETONS, Plateforme, audienceDe } from '@investally/acces';
import type { FinanceConfig } from '../modules/identite/application/finance-config';

export { FINANCE_CONFIG } from '../modules/identite/application/finance-config';
export type { FinanceConfig } from '../modules/identite/application/finance-config';

/** Lit l'environnement d'exécution (`production`, `test`, sinon développement). */
function parseEnvironment(raw: string | undefined): AppEnvironment {
  if (raw === 'production' || raw === 'test') return raw;
  return 'development';
}

/** PEM passés en variable d'environnement : les retours à la ligne sont souvent écrits `\n`. */
function pem(raw: string | undefined): string | null {
  const value = raw?.trim();
  return value ? value.replace(/\\n/g, '\n') : null;
}

/** Développement : l'application Finance (apps/finance-web) sur le port 3004. */
const ORIGINES_DE_DEVELOPPEMENT = ['http://127.0.0.1:3004', 'http://localhost:3004'];

/**
 * Configuration de l'API Finance. Elle ne détient AUCUN secret d'identité : ni clé privée des jetons (refus de démarrer si on la
 * lui donne, plan du lot §5.3), ni clé du second facteur, ni fournisseur d'e-mail. Elle vérifie les jetons avec la clé
 * PUBLIQUE du service des comptes, et lui demande l'état des sessions et les comptes par l'interface interne.
 */
export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const environment = parseEnvironment(env.NODE_ENV);
  const production = environment === 'production';

  if (env.JWT_PRIVATE_KEY_PEM?.trim()) {
    throw new Error("JWT_PRIVATE_KEY_PEM est interdite dans l'API Finance : la clé privée des jetons ne vit que dans le service des comptes");
  }
  const publicKeyPem = pem(env.JWT_PUBLIC_KEY_PEM);
  if (production && !publicKeyPem) throw new Error('JWT_PUBLIC_KEY_PEM (clé publique du service des comptes) est obligatoire en production');

  const allowedOrigins = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (production && allowedOrigins.length === 0) throw new Error("ALLOWED_ORIGINS (l'adresse de l'application Finance) est obligatoire en production");
  for (const origine of allowedOrigins) {
    if (!/^https?:\/\/[^\s/]+$/.test(origine)) throw new Error(`ALLOWED_ORIGINS : origine invalide « ${origine} » (schéma et hôte, sans chemin)`);
    if (production && !origine.startsWith('https://')) throw new Error(`ALLOWED_ORIGINS : origine non https en production « ${origine} »`);
  }

  return {
    env: environment,
    cookieSecure: production,
    allowedOrigins: allowedOrigins.length > 0 ? allowedOrigins : ORIGINES_DE_DEVELOPPEMENT,
    trustProxy: env.TRUST_PROXY?.trim() || null,
    publicUrl: '',
    mfa: { encryptionKeyBase64: null },
    releasedDomains: null,
    email: { provider: 'log', logContent: false, microsoft365: null, googleRelay: null },
    documents: { directory: '' },
    jwt: { privateKeyPem: null, publicKeyPem, issuer: EMETTEUR_DES_JETONS, audience: audienceDe(Plateforme.Finance) },
  };
}

/** Réglages de l'accès au service des comptes (interface interne). Obligatoires en production. */
export function loadFinanceConfig(env: NodeJS.ProcessEnv = process.env): FinanceConfig {
  const production = env.NODE_ENV === 'production';
  const url = (env.COMPTES_INTERNE_URL?.trim() || (production ? '' : 'http://127.0.0.1:3001')).replace(/\/+$/, '');
  if (!url) throw new Error('COMPTES_INTERNE_URL (adresse interne du service des comptes) est obligatoire en production');
  if (!/^https?:\/\/[^\s/]+$/.test(url)) throw new Error(`COMPTES_INTERNE_URL invalide « ${url} » (schéma et hôte, sans chemin)`);
  const jeton = env.COMPTES_SERVICE_TOKEN?.trim() || null;
  if (production && !jeton) throw new Error('COMPTES_SERVICE_TOKEN (jeton de service de la Finance) est obligatoire en production');
  if (jeton !== null && (jeton.length < 32 || jeton.length > 512)) throw new Error('COMPTES_SERVICE_TOKEN doit compter de 32 à 512 caractères');
  return { comptesUrl: url, jetonDeService: jeton, cacheSessionMs: 60_000, delaiComptesMs: 2_000 };
}

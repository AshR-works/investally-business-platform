import path from 'node:path';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

/**
 * Application web Administration (CPT-3b). Mêmes en-têtes de sécurité que les applications CRM et RH (`apps/web`, `apps/hr-web`) :
 * toute modification de l'une doit être reportée dans les autres tant qu'elles ne partagent pas ce fichier (dette du jet RH).
 *
 * Politique de contenu : tout vient de notre origine, rien n'est intégrable dans un cadre tiers, aucune connexion sortante.
 * `unsafe-inline` pour les scripts est le compromis de Next.js sans nonce (dette D20) ; `unsafe-eval` seulement en développement.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? ' ws://127.0.0.1:3003 ws://localhost:3003' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Aucun Referer sortant : défense en profondeur pour le jeton d'invitation (déjà dans le fragment, jamais envoyé).
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const config: NextConfig = {
  // Dossier de construction : `.next` par défaut ; NEXT_DIST_DIR permet un second serveur (audit de l'interface sur une pile jetable) sans toucher à la pile locale en cours.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Image de production : sortie « standalone » (un serveur Node minimal), demandée par l'image seulement (NEXT_OUTPUT) pour que le démarrage local reste « next start ».
  // La racine du suivi des fichiers est celle du dépôt : les dépendances d'un espace de travail pnpm sont hors du dossier de l'application.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' as const, outputFileTracingRoot: path.resolve(process.cwd(), '../..') } : {}),
  // Même origine côté navigateur : pas de CORS. L'Administration n'a ni base ni API propres : tous ses appels (connexion, second facteur,
  // session, comptes, rôles, exports) vont au service des comptes, qui reconnaît la plateforme Administration à l'origine du navigateur et
  // n'ouvre les routes `/admin/*` qu'à une session de cette plateforme (D88). Adresse figée à la compilation : recompiler si le port change.
  async rewrites() {
    const comptes = process.env.COMPTES_API_URL ?? 'http://127.0.0.1:3001';
    return [{ source: '/api/:path*', destination: `${comptes}/api/:path*` }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  poweredByHeader: false,
  // Paquet partagé des plateformes (packages/ui) : livré en source TypeScript, compilé par chaque application.
  transpilePackages: ['@investally/ui'],
};

export default config;

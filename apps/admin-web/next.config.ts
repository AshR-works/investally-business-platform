import path from 'node:path';
import type { NextConfig } from 'next';
import { securityHeaders } from '@investally/ui/lib/security-headers';

const isDev = process.env.NODE_ENV !== 'production';

/** En-têtes de sécurité communs aux plateformes (`@investally/ui`, D219) ; seul le port du rechargement à chaud est propre à l'application Administration. */
const enTetes = securityHeaders({ isDev, devPort: 3003 });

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
    return [{ source: '/:path*', headers: enTetes }];
  },
  poweredByHeader: false,
  // Paquet partagé des plateformes (packages/ui) : livré en source TypeScript, compilé par chaque application.
  transpilePackages: ['@investally/ui'],
};

export default config;

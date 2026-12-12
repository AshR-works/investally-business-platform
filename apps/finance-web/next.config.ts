import path from 'node:path';
import type { NextConfig } from 'next';
import { securityHeaders } from '@investally/ui/lib/security-headers';

const isDev = process.env.NODE_ENV !== 'production';

/** En-têtes de sécurité communs aux plateformes (`@investally/ui`, D219) ; seul le port du rechargement à chaud est propre à l'application Finance. */
const enTetes = securityHeaders({ isDev, devPort: 3004 });

const config: NextConfig = {
  // Dossier de construction : `.next` par défaut ; NEXT_DIST_DIR permet un second serveur (audit de l'interface sur une pile jetable) sans toucher à la pile locale en cours.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Image de production : sortie « standalone » (un serveur Node minimal), demandée par l'image seulement (NEXT_OUTPUT) pour que le démarrage local reste « next start ».
  // La racine du suivi des fichiers est celle du dépôt : les dépendances d'un espace de travail pnpm sont hors du dossier de l'application.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' as const, outputFileTracingRoot: path.resolve(process.cwd(), '../..') } : {}),
  // Même origine côté navigateur : pas de CORS. Deux services derrière (D88) : la connexion, le second facteur et la session vont au service des
  // comptes (`/api/v1/auth/*`, qui déduit la plateforme Finance de l'origine du navigateur) ; tout le reste va à l'API Finance. La première règle gagne.
  // Ces adresses sont figées à la compilation : recompiler si un port change.
  async rewrites() {
    const comptes = process.env.COMPTES_API_URL ?? 'http://127.0.0.1:3001';
    const finance = process.env.FINANCE_API_URL ?? 'http://127.0.0.1:3014';
    return [
      { source: '/api/v1/auth/:path*', destination: `${comptes}/api/v1/auth/:path*` },
      { source: '/api/:path*', destination: `${finance}/api/:path*` },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: enTetes }];
  },
  poweredByHeader: false,
  // Paquet partagé des plateformes (packages/ui) : livré en source TypeScript, compilé par chaque application.
  transpilePackages: ['@investally/ui'],
};

export default config;

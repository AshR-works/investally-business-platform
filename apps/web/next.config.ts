import path from 'node:path';
import type { NextConfig } from 'next';
import { securityHeaders } from '@investally/ui/lib/security-headers';

const isDev = process.env.NODE_ENV !== 'production';

/** En-têtes de sécurité communs aux plateformes (`@investally/ui`, D219) ; seul le port du rechargement à chaud est propre à l'application CRM. */
const enTetes = securityHeaders({ isDev, devPort: 3000 });

const config: NextConfig = {
  // Dossier de construction : `.next` par défaut ; NEXT_DIST_DIR permet un second serveur (audit de l'interface sur une pile jetable) sans toucher à la pile locale en cours.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Image de production : sortie « standalone » (un serveur Node minimal), demandée par l'image seulement (NEXT_OUTPUT) pour que le démarrage local reste « next start ».
  // La racine du suivi des fichiers est celle du dépôt : les dépendances d'un espace de travail pnpm sont hors du dossier de l'application.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' as const, outputFileTracingRoot: path.resolve(process.cwd(), '../..') } : {}),
  // Même origine côté navigateur : pas de CORS, l'API reste sur 127.0.0.1.
  async rewrites() {
    const api = process.env.CRM_API_URL ?? 'http://127.0.0.1:3001';
    return [{ source: '/api/:path*', destination: `${api}/api/:path*` }];
  },
  async headers() {
    return [{ source: '/:path*', headers: enTetes }];
  },
  poweredByHeader: false,
  // Paquet partagé des plateformes (packages/ui) : livré en source TypeScript, compilé par chaque application.
  transpilePackages: ['@investally/ui'],
  // Envoi de documents : la taille maximale d'un fichier est de 10 Mo (API) ; le proxy ne doit pas tronquer un fichier
  // pile à la limite (son défaut est exactement 10 Mo, enveloppe comprise).
  experimental: { proxyClientMaxBodySize: 12 * 1024 * 1024 },
};

export default config;

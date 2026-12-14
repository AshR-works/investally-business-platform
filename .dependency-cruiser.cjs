/** Contrat d'architecture (docs/ARCHITECTURE.md). Toute violation fait échouer la CI. */
// API NestJS du dépôt : l'API actuelle et le service des comptes (CPT-1) suivent les mêmes règles de couches. Groupes non capturants : $1 reste le module.
const API = '^apps/(?:api|comptes-api|rh-api|finance-api)';
const MODULES = `${API}/src/modules/([^/]+)`;

module.exports = {
  forbidden: [
    {
      name: 'stock-sans-dependance-crm',
      comment:
        "ADR-0007 : le module Stocks est autonome (hébergé dans le monolithe, conçu pour être extrait vers l'ERP). Il n'importe AUCUN module métier du CRM ; seuls shared-kernel et les interfaces publiques de iam, audit et notifications lui sont ouverts.",
      severity: 'error',
      from: { path: '^apps/api/src/modules/stock' },
      to: { path: '^apps/api/src/modules/(business-development|training|agenda|reporting)' },
    },
    {
      name: 'domain-pur',
      comment: "Le Domain ne dépend ni de NestJS, ni de Prisma, ni de class-validator, ni d'une autre couche.",
      severity: 'error',
      from: { path: `${MODULES}/domain` },
      to: {
        path: [
          'node_modules/@nestjs',
          'node_modules/@prisma',
          'node_modules/class-validator',
          'node_modules/class-transformer',
          'node_modules/express',
          'node_modules/uuid',
          `${MODULES}/(application|infrastructure|presentation)`,
          `${API}/src/platform`,
        ],
      },
    },
    {
      name: 'noyau-pur',
      comment: "Noyau partagé (packages/noyau, D88) : aucune dépendance de cadre, de base ni d'application.",
      severity: 'error',
      from: { path: '^packages/noyau/' },
      to: { path: ['node_modules/@nestjs', 'node_modules/@prisma', '^@nestjs/', '^@prisma/', '^apps/'] },
    },
    {
      name: 'acces-pur',
      comment: "Domaine du contrôle d'accès (packages/acces, D88, LC-2) : pur, partagé par le service des comptes et les plateformes.",
      severity: 'error',
      from: { path: '^packages/acces/' },
      to: {
        path: [
          'node_modules/@nestjs',
          'node_modules/@prisma',
          'node_modules/class-validator',
          'node_modules/class-transformer',
          'node_modules/express',
          '^@nestjs/',
          '^@prisma/',
          '^class-validator$',
          '^class-transformer$',
          '^express$',
          '^apps/',
        ],
      },
    },
    {
      name: 'audit-sans-stockage',
      comment: "Journal d'audit commun (packages/audit) : le stockage (Prisma) reste dans chaque service.",
      severity: 'error',
      from: { path: '^packages/audit/' },
      to: { path: ['node_modules/@prisma', 'node_modules/pg', '^@prisma/', '^pg$', '^apps/'] },
    },
    {
      name: 'paquet-sans-application',
      comment: "Un paquet commun n'importe jamais une application (IW-1 : packages/ui sans écran métier ; D87 : code commun dans packages/).",
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
    {
      name: 'application-isolee',
      comment:
        "D87 : une application (service ou interface) n'importe jamais le code d'une autre ; ce qui est commun passe par packages/. Exception : les tests d'une interface vérifient la parité de ses règles avec celles de l'API (dossier test/).",
      severity: 'error',
      from: { path: '^apps/([^/]+)/', pathNot: '^apps/[^/]+/test/' },
      to: { path: '^apps/', pathNot: '^apps/$1/' },
    },
    {
      name: 'application-sans-persistance-ni-http',
      comment: 'Application : ni Prisma/SQL, ni HTTP, ni Infrastructure, ni Presentation.',
      severity: 'error',
      from: { path: `${MODULES}/application` },
      to: {
        path: ['node_modules/@prisma', 'node_modules/express', 'node_modules/pg', `${MODULES}/(infrastructure|presentation)`, `${API}/src/platform`],
      },
    },
    {
      name: 'presentation-sans-persistance',
      comment: "Un controller n'accède jamais à Prisma, à l'Infrastructure ni au Domain directement.",
      severity: 'error',
      from: { path: `${MODULES}/presentation` },
      to: {
        path: ['node_modules/@prisma', `${MODULES}/infrastructure`, `${MODULES}/domain`, `${API}/src/platform`],
      },
    },
    {
      name: 'prisma-confine',
      comment: 'Seuls infrastructure/ et platform/ importent Prisma (ou son client généré).',
      severity: 'error',
      from: { pathNot: [`${MODULES}/infrastructure`, `${API}/src/platform`, `${API}/prisma`] },
      to: { path: ['node_modules/@prisma', 'apps/(?:api|comptes-api|rh-api|finance-api)/generated/prisma'] },
    },
    {
      name: 'frontiere-de-module',
      comment: "Un module n'importe d'un autre module que son index.ts public (ou son *.module.ts, pour la composition).",
      severity: 'error',
      from: { path: `${MODULES}/` },
      to: {
        path: `${API}/src/modules/`,
        pathNot: [`${API}/src/modules/$1/`, `${API}/src/modules/[^/]+/index\\.ts$`, `${API}/src/modules/[^/]+/[^/]+\\.module\\.ts$`],
      },
    },
    { name: 'pas-de-cycle', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules|apps/(api|comptes-api|rh-api|finance-api)/generated' },
    tsPreCompilationDeps: true,
    exclude: { path: ['\\.spec\\.ts$', '/\\.next[^/]*/'] },
  },
};

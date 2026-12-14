# CLAUDE.md : Investally Business Platform

> Complète `C:\dev\CLAUDE.md` et **prime** en cas de conflit. Dernière révision : 2026-12-14 (squelette et schéma comptable Finance, D100 à D102 ; rôle d'exécution des API, D220 et D222 ; contrôle d'intégrité de la chaîne, D103 ; bandeau d'alerte d'intégrité, D104 ; e-mail d'intégrité bloquant pour la mise en production, D105 ; Prettier et ESLint bloquants, D106 ; « Mon compte » dans les plateformes séparées, D107). *(Exemple produit avec le modèle `templates/CLAUDE.project.md` ; Investally n'avait pas encore de CLAUDE.md : ses règles vivaient dans la mémoire des chats.)*

## À lire impérativement avant toute modification
1. `docs/livrables/05-ETAT-D-AVANCEMENT.md` et `04-SUIVI-DES-SESSIONS.md` (état réel, sessions validées).
2. `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RBAC.md`, `docs/DATA-MODEL.md`, `docs/TECH-DEBT.md`.
3. `docs/QUESTIONS-ET-DECISIONS.md` (décisions prises et questions ouvertes) et `docs/METHODE-D-ARBITRAGE.md`.
4. `docs/design/README.md` et `docs/design/exigences/REGISTRE-EXD.md` (exigences de conception EXD obligatoires).
5. Le dernier rapport de `docs/daily-reports/` et le guide `docs/GUIDE-EXECUTION-LOCALE.md`.

## Présentation
Plateforme propriétaire d'Investally : **CRM** (Business Development + centre de formation Investudy), puis **ERP** (stocks, reporting, RH, finance, fiscalité). Pays : Cameroun. Langue de travail : **français**.
- **Restructuration en cours** (D81, D82, ADR-0020, ADR-0021, validée **oralement** par la Direction générale le 2026-12-03) : identité commune (même compte, même écran de connexion, une session par plateforme) et **quatre plateformes séparées** : RH, Finances, CRM avec Investudy, Assets, plus une application Administration. Ordre de mise en production : identité, RH, Finance, puis CRM et Assets. **État au 2026-12-11** : l'identité commune (`apps/comptes-api`), l'Administration (`apps/admin-web`) et la RH (`apps/rh-api`, `apps/hr-web`) sont séparées dans le code (lot des comptes CPT-0 à CPT-4b, validé, D88 à D94) ; Finance a son architecture (ADR-0024), un squelette (R1a-1, D100 : connexion, accueil, audit, huit rôles) et son schéma comptable avec ses garanties en base (R1a-2, D101, D102), contrôlées chaque nuit (D103), avec un bandeau d'alerte dans l'application Finance (D104) ; aucun écran comptable ; le CRM et Investudy restent dans l'application d'origine (`apps/api`, `apps/web`) jusqu'au lot CRM, avec leurs propres modules `iam` et `hr` (D88, LC-6 A, dette assumée). **Rien n'est déployé** dans cette architecture : l'essai d'ensemble (CPT-5) attend le serveur de préproduction (D95).
- **Périmètre de ce chat** : Investally uniquement. KwataBall (`C:\dev\kwataball`) est un projet distinct, avec son propre chat : ne pas le lire ni le modifier ici. Les enseignements transversaux passent par les standards et Skills partagés (`C:\dev\CLAUDE.md`, `C:\dev\skills`).
- Dépôt : `https://github.com/AshR-works/investally-business-platform` (**public** : aucun secret, aucun e-mail, aucun détail exploitable d'une faille). Responsable produit : l'utilisateur (« Je valide X » = fusion).

## Vision
Un seul système, sécurisé et audité, pour piloter l'activité commerciale, la formation puis les opérations de l'entreprise. Détail : `docs/VISION.md`.
- **Hors périmètre actuel** : code comptable de la Finance (import du plan, codes de taxe, journaux) tant que les pièces P1 à P4 du RAF manquent (D100 n'a levé que le squelette et le schéma comptable) ; Finance V2 (clôture annuelle, états financiers, DSF, import bancaire) ; Assets, Stocks, Reporting, antivirus (bloquant pour la production), Microsoft 365 réel.

## Stack
| Couche | Choix | Contrainte |
|---|---|---|
| Monorepo | pnpm 12 | `pnpm install --frozen-lockfile` ; scripts d'installation à déclarer dans `allowBuilds` |
| API | NestJS 11 (CommonJS), Prisma 7 multiSchema (`bd`, `audit`, `iam`, `docs`, `training`, `hr`) | Node **22** (`.nvmrc`) ; sur un clone neuf, `pnpm --filter @investally/crm-api prisma:generate` avant `pnpm run typecheck` |
| Base | PostgreSQL 17 | tests : base **jetable** (`apps/api/scripts/test-db.mjs`) |
| Web | Next.js 16.4.6 (D78), React 19, Tailwind CSS 4.3.3 (figé) ; `apps/web` (CRM), `apps/hr-web` (RH), `apps/admin-web` (Administration), `apps/finance-web` (Finance), composants communs dans `packages/ui` (dont l'écran « Mon compte » des plateformes, D107) | jetons copiés du design, test d'identité |
| Tests | Jest (API), Vitest (web), dependency-cruiser, axe-core via `scripts/a11y-audit.mjs` | `pnpm run ci` = types + architecture + mise en forme + ESLint + tests |
| Qualité du code | Prettier 3 (code TypeScript et JavaScript, 160 colonnes ; CSS, documentation et données écartés) et ESLint 10 (cinq règles : promesses, variables inutilisées, hooks React), bloquants sur tout le dépôt (D106) | `pnpm format` corrige la mise en forme ; `pnpm lint` ; reformatage déclaré dans `.git-blame-ignore-revs` |

## Architecture
Plateformes séparées en cours (ADR-0021) sur une identité commune ; chaque application suit la Clean Architecture en modules. Règles testées par `pnpm arch` (domaine pur, application sans persistance ni HTTP, présentation sans persistance, ORM confiné, frontière de module, pas de cycle, aucun import d'une application à l'autre, `packages/ui` sans écran métier).

| Application | Rôle | État au 2026-12-11 |
|---|---|---|
| `apps/comptes-api` | service des comptes : connexion, second facteur, une session par plateforme, rôles et droits par plateforme, interface interne par jeton de service | ✅ CPT-1, CPT-4a, CPT-4b |
| `apps/admin-web` | Administration : comptes, rôles, sessions, exports, validation à deux, supervision, compte de secours, « Mon compte » | ✅ CPT-3b, CPT-4a, CPT-4b, D107 |
| `apps/rh-api`, `apps/hr-web` | plateforme RH : annuaire, organigramme, absences et congés (30 jours ouvrés), présences, manager d'équipe, « Mon compte » | ✅ CPT-2, CPT-3a, RH-5, D107 |
| `apps/api`, `apps/web` | application d'origine : CRM, Investudy, et encore `iam` et `hr` jusqu'au lot CRM | ✅ livrée ; migration au lot CRM |
| `apps/finance-api`, `apps/finance-web` | plateforme Finance (ADR-0024) : vérification des jetons Finance, journal d'audit propre, accueil, « Mon compte » (D107) | 🟡 squelette R1a-1, schéma comptable R1a-2 (D100 à D102), contrôle d'intégrité de la chaîne (D103) et son bandeau d'alerte (D104) ; aucun écran comptable |
| `packages/acces`, `packages/audit`, `packages/noyau`, `packages/ui` | code commun : catalogue des rôles et droits, audit, noyau, composants | ✅ CPT-0 |

Le tableau suivant décrit les modules de l'application d'origine. Contrat anti-IDOR : `test/support/idor-registry.ts`.

## Modules de l'application d'origine (état au 2026-12-11)
| Module | Rôle | État |
|---|---|---|
| `iam` | connexion, MFA, rôles (10), permissions (plus de 100), sessions, invitations, exports d'administration | livré (S3.1–S3.5, H2, S3.7–S3.8, lot C) ; repris par `apps/comptes-api` pour les plateformes séparées ; aucune nouvelle fonction de comptes ici (D88) |
| `audit` | journal transactionnel, historique des connexions | livré |
| `business-development` | entreprises (statuts, responsable, fiche 360°), facilitateurs et commissions, contacts, offres, décharges, relances, agenda, opportunités, agréments, ambassadeurs | livré et complet (S1, S4.0 à S4.4c, N1 à N6) |
| `documents` | pièces jointes versionnées, stockage derrière un port | livré (S3.6) |
| `training` | Investudy : catalogue, sessions, apprenants et inscriptions, clôture et présences, évaluations et seuils, certificats et attestations | livré et complet (S5.1 à S5.3c, lot B) |
| `hr` | annuaire, organigramme, absences et congés, contrats, parcours d'intégration et de départ, présences déclaratives | livré dans le CRM (RH-1 à RH-4), **gelé** (D88) ; la plateforme RH séparée (`apps/rh-api`, `apps/hr-web`) le remplace : manager d'équipe, présences et congés à 30 jours ouvrés livrés (RH-5), contrats et parcours retirés (D83, D191) ; écrans RH du CRM à retirer à la mise en production de la RH (D193) |
| `notifications` | envoi des e-mails derrière un port (journal en local, relais SMTP pour la V1, D62) | livré ; aucun envoi réel éprouvé |
| Finance | V1 : socle comptable SYSCOHADA et dépenses (D96), construite en étapes R1 à R5 (D97) ; plateforme séparée `finance-api` et `finance-web`, huit rôles (D98, ADR-0024) ; références du RAF : cahier de paramétrage et plan de comptes rapproché (D99) | squelette R1a-1 (D100) : connexion, accueil, audit, huit rôles `FIN_*` avec le droit d'entrée `finance.workspace.read` ; R1a-2 : noyau comptable dans un seul schéma `comptabilite` (D102), garanties en base (pièce validée intangible, équilibre, numérotation sans trou, périodes, chaînage), valeurs par défaut D101 à confirmer ; contrôle d'intégrité de la chaîne (D221, D103) : trace `controle_chaine` calculée par la base et en ajout seul, tâche de nuit (`finance-controle`) et route `/controles-chaine` (droits `finance.integrity.run` et `.read`, défauts à confirmer), sans écran de consultation avant R1 ; bandeau rouge sur toutes les pages de la Finance pour les détenteurs de `finance.integrity.read` quand le dernier contrôle d'un dossier est en défaut ou qu'aucun contrôle n'a eu lieu depuis 48 h, sans acquittement (D223 soldée, D104, défauts à confirmer) ; aucun e-mail avant la boîte d'envoi entre plateformes : **condition de la mise en production de la Finance** (D224, D105) ; le reste de R1 attend les pièces P1 à P4 du RAF |
| Assets, Stocks, Reporting | | à venir |

Version déployable : V1 = `iam` et `hr` (`RELEASED_DOMAINS`, D60, D61), composition Docker de production écrite le 2026-11-10, **aucun serveur** (PP-Q5). Version par plateformes : compositions de `deploy/plateformes/` (serveur partagé et serveur Finance), **gabarit jamais essayé en entier** (CPT-5 reporté au serveur de préproduction, D95) ; chaque API s'y connecte avec un **rôle d'exécution** qui ne possède pas ses tables (D220, `deploy/plateformes/commun/postgres/role-api.sql`), et la CI démarre la base Finance pour le vérifier ; la V1 d'un bloc aussi (`investally_api`, D222), vérifié par la CI sur la pile V1 démarrée. Étiquette `investally-bp-beta` : état de l'application au 2026-11-25, avant la restructuration.

## Décisions techniques structurantes
ADR-0001 monolithe modulaire · 0002 Prisma confiné à l'infrastructure · 0003 domaine distinct de la persistance · 0004 stratégie d'audit · 0005 CRM séparé de l'ERP · 0006 accès et sécurité · 0007 Stocks autonome hébergé · 0008 stockage des documents derrière un port · 0009 RH légère dans le CRM · 0010 hébergement V1 et relais Google · 0011 à 0018 décisions métier (apprenant, exports, contrats, parcours, présences, Investudy) · 0019 Finance en solution propre · 0020 RH en plateforme séparée · **0021 identité commune et plateformes séparées** (validation orale) · 0023 Finance V1 socle comptable et dépenses · 0024 plateforme Finance. Liste complète : `docs/adr/`.

## Dossiers importants
`apps/api/` et `apps/web/` (application d'origine : CRM, Investudy) · `apps/comptes-api/` (service des comptes) · `apps/admin-web/` (Administration) · `apps/rh-api/` et `apps/hr-web/` (plateforme RH) · `packages/` (`acces`, `audit`, `noyau`, `ui` : code commun, sans écran métier) · `deploy/` (V1 d'un bloc ; `deploy/plateformes/` : gabarits par plateforme) · `docs/` (documentation, `cadrages/`, `design/`, `accessibilite/`, `daily-reports/`, `livrables/`) · `scripts/` (audit d'accessibilité, lancement local, rapports journaliers, conversion HTML).

## Roadmap et backlog (résumé)
Livré : module commercial (S4), Investudy (S5), RH (RH-1 à RH-4), V1 prête à déployer, jet RH, RH-5 (manager d'équipe), lot des comptes CPT-0 à CPT-4b (identité commune, Administration, RH séparée), cadrage technique Finance (R0). L'ordre DEC-005 (S6 reporting → Stocks → S7) est **remplacé dans les faits par D81 et D82** : préproduction de l'identité commune, de l'Administration et de la RH ([CADRAGE-PREPROD-IDENTITE-ET-RH](docs/cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md)), puis Finance (V1 : socle comptable et dépenses, étapes R1 à R5, [plan de releases](docs/cadrages/finance/FINANCE-08-PLAN-DE-RELEASES.md)), puis CRM et Assets. Sources : `docs/livrables/05-ETAT-D-AVANCEMENT.md`, `docs/cadrages/`, `docs/GANTT-PROJET.md` et `docs/RESTE-A-FAIRE-DEVELOPPEMENT.md` (ces deux derniers datent d'avant la restructuration).

## Standards spécifiques
- **Tests** : suivre `docs/CHARTE-DE-TESTS.md` (définition de « terminé » d'un lot) ; une fiche de test par écran (`docs/tests/interfaces/`) et par session (`docs/tests/sessions/`), à tenir à jour à chaque lot ; mutants versionnés dans `scripts/mutants/` (un par lot).
- **Branches** : `main` + `sprint/<code>-<sujet>` ; **jamais de commit direct sur `main`**. Fusion `--no-ff` et étiquette `<session>-validated` **seulement après « Je valide X »**.
- **Avant de demander une validation** : tests et recette exécutés, `docs/QUESTIONS-ET-DECISIONS.md` et `docs/TECH-DEBT.md` à jour.
- **Décisions structurantes** : méthode d'arbitrage (options, grille pondérée, recommandation) ; ne jamais décider à la place de l'utilisateur.
- **Design** : toute modification du design met à jour `docs/design/` (changelog, version, registre EXD, DDR, captures, prototype) dans le même lot.
- **Règles de fer** : ne jamais coller ni copier dans ce dépôt du contenu d'un autre projet (leçon du 2026-10-22 : un prompt d'un autre projet avait écrasé `docs/design/releases/index.json`, restauré depuis Git) ; base **jetable** uniquement, jamais la vraie ; pas de mot de passe administrateur par défaut ; l'API n'écoute que sur `127.0.0.1` ; ne jamais tester le service Microsoft 365 réel ; ne jamais supprimer l'ancienne copie OneDrive sans accord ; ne pas utiliser les maquettes PDF tierces de `C:\dev\external ressources` sans demande.
- **Commandes** : installer `pnpm install --frozen-lockfile` · qualité `pnpm run ci` · mise en forme `pnpm format` · ESLint `pnpm lint` · intégration `node apps/api/scripts/test-db.mjs` · lancer en local `node scripts/local-stack.mjs --demo` (application d'origine) ou `node scripts/plateformes-local.mjs --seed=demo` (plateformes séparées ; aide-mémoire `docs/TESTER-EN-LOCAL.md`) · clôturer la journée `pnpm report:close`.
- **Pièges connus** : Node 26 local alors que le projet vise Node 22 ; pnpm 12 refuse les scripts d'installation non déclarés (CI Linux) ; les réécritures Next.js sont figées à la compilation (recompiler si le port de l'API change) ; `scripts/test-db.mjs` doit sortir en erreur si un test échoue ; `pnpm ci` (sans `run`) est la commande intégrée de pnpm 12 qui supprime et réinstalle tous les `node_modules`, pas le script qualité (D199) ; les deux piles locales partagent le port 3001 (l'une ou l'autre) ; une pile des plateformes créée avant D100 garde des comptes sans leurs rôles Finance (repartir d'une pile neuve) ; des tests lisent le code source : passer par `compact` (`apps/web/test/support/source.ts`) plutôt que chercher un texte exact que Prettier peut couper ; 14 anciens scripts de mutants ne s'appliquent plus tels quels après le reformatage (D225).

## Priorités actuelles (2026-12-11)
1. **Serveur de préproduction (PP-Q5) et question 10** (sous-domaines et certificats, PP-Q2) : ils bloquent l'essai d'ensemble (CPT-5) et la préproduction de l'identité commune, de l'Administration et de la RH ; le code de ces plateformes est prêt.
2. **Finance, étape R1** : remettre au RAF la note, le questionnaire et le plan de comptes rapproché (D99), puis obtenir les pièces P1 à P4 ; obtenir les réponses du RCCI.
3. **Confirmer les valeurs par défaut** appliquées par l'équipe technique : D89 à D92 et D94 (lot des comptes), MGR-2, MGR-4 à MGR-6 (D84) ; droits du contrôle d'intégrité (D103) et bandeau d'alerte (D104).
4. Tenir les rapports journaliers (`pnpm report:close`) : aucun rapport entre le 2026-10-23 et le 2026-12-06.

**Décisions qui attendent l'utilisateur** : PP-Q2, PP-Q5 à PP-Q7 du cadrage de la préprod · confirmations de D89 à D92, D94, D103, D104 et MGR-2, MGR-4 à MGR-6 · réponses du responsable des affaires financières (questionnaire, pièces P1 à P4) et du RCCI · avis juridique (D11) · défauts « à confirmer » du registre.

# CLAUDE.md : Investally Business Platform

> Complète `C:\dev\CLAUDE.md` et **prime** en cas de conflit. Dernière révision : 2026-12-11 (Finance). *(Exemple produit avec le modèle `templates/CLAUDE.project.md` ; Investally n'avait pas encore de CLAUDE.md : ses règles vivaient dans la mémoire des chats.)*

## À lire impérativement avant toute modification
1. `docs/livrables/05-ETAT-D-AVANCEMENT.md` et `04-SUIVI-DES-SESSIONS.md` (état réel, sessions validées).
2. `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RBAC.md`, `docs/DATA-MODEL.md`, `docs/TECH-DEBT.md`.
3. `docs/QUESTIONS-ET-DECISIONS.md` (décisions prises et questions ouvertes) et `docs/METHODE-D-ARBITRAGE.md`.
4. `docs/design/README.md` et `docs/design/exigences/REGISTRE-EXD.md` (exigences de conception EXD obligatoires).
5. Le dernier rapport de `docs/daily-reports/` et le guide `docs/GUIDE-EXECUTION-LOCALE.md`.

## Présentation
Plateforme propriétaire d'Investally : **CRM** (Business Development + centre de formation Investudy), puis **ERP** (stocks, reporting, RH, finance, fiscalité). Pays : Cameroun. Langue de travail : **français**.
- **Restructuration en cours** (D81, D82, ADR-0020, ADR-0021, validée **oralement** par la Direction générale le 2026-12-03) : identité commune (même compte, même écran de connexion, une session par plateforme) et **quatre plateformes séparées** : RH, Finances, CRM avec Investudy, Assets, plus une application Administration. Ordre de mise en production : identité, RH, Finance, puis CRM et Assets. Le code actuel reste un monolithe ; la trace écrite n'est plus exigée (D83, 2026-12-07) : la séparation peut commencer une fois CAD-PP et IW tranchées.
- **Périmètre de ce chat** : Investally uniquement. KwataBall (`C:\dev\kwataball`) est un projet distinct, avec son propre chat : ne pas le lire ni le modifier ici. Les enseignements transversaux passent par les standards et Skills partagés (`C:\dev\CLAUDE.md`, `C:\dev\skills`).
- Dépôt : `https://github.com/AshR-works/investally-business-platform` (**public** : aucun secret, aucun e-mail, aucun détail exploitable d'une faille). Responsable produit : l'utilisateur (« Je valide X » = fusion).

## Vision
Un seul système, sécurisé et audité, pour piloter l'activité commerciale, la formation puis les opérations de l'entreprise. Détail : `docs/VISION.md`.
- **Hors périmètre actuel** : code Finance tant que le lot R0 (cadrage technique) n'est pas clos ; Finance V2 (clôture annuelle, états financiers, DSF, import bancaire) ; Assets, Stocks, Reporting, antivirus (bloquant pour la production), Microsoft 365 réel.

## Stack
| Couche | Choix | Contrainte |
|---|---|---|
| Monorepo | pnpm 12 | `pnpm install --frozen-lockfile` ; scripts d'installation à déclarer dans `allowBuilds` |
| API | NestJS 11 (CommonJS), Prisma 7 multiSchema (`bd`, `audit`, `iam`, `docs`, `training`, `hr`) | Node **22** (`.nvmrc`) ; sur un clone neuf, `pnpm --filter @investally/crm-api prisma:generate` avant `pnpm run typecheck` |
| Base | PostgreSQL 17 | tests : base **jetable** (`apps/api/scripts/test-db.mjs`) |
| Web | Next.js 16.4.6 (D78), React 19, Tailwind CSS 4.3.3 (figé) ; `apps/web` (CRM), `apps/hr-web` (RH, jet), composants communs dans `packages/ui` | jetons copiés du design, test d'identité |
| Tests | Jest (API), Vitest (web), dependency-cruiser, axe-core via `scripts/a11y-audit.mjs` | `pnpm run ci` = types + architecture + tests |

## Architecture
Monolithe modulaire, Clean Architecture ; règles testées par `pnpm arch` (domaine pur, application sans persistance ni HTTP, présentation sans persistance, ORM confiné, frontière de module, pas de cycle). Contrat anti-IDOR : `test/support/idor-registry.ts`.

## Modules (état au 2026-12-07)
| Module | Rôle | État |
|---|---|---|
| `iam` | connexion, MFA, rôles (10), permissions (plus de 100), sessions, invitations, exports d'administration | livré (S3.1–S3.5, H2, S3.7–S3.8, lot C) |
| `audit` | journal transactionnel, historique des connexions | livré |
| `business-development` | entreprises (statuts, responsable, fiche 360°), facilitateurs et commissions, contacts, offres, décharges, relances, agenda, opportunités, agréments, ambassadeurs | livré et complet (S1, S4.0 à S4.4c, N1 à N6) |
| `documents` | pièces jointes versionnées, stockage derrière un port | livré (S3.6) |
| `training` | Investudy : catalogue, sessions, apprenants et inscriptions, clôture et présences, évaluations et seuils, certificats et attestations | livré et complet (S5.1 à S5.3c, lot B) |
| `hr` | annuaire, organigramme, absences et congés, contrats, parcours d'intégration et de départ, présences déclaratives | livré dans le CRM (RH-1 à RH-4) ; plateforme RH séparée en **jet** (`apps/hr-web`, organigramme et absences seulement, D81, D191), validé par la DGA pour la RH le 2026-12-04 avec trois spécifications (D83) : congés de 30 jours par an, profil « Manager d'équipe » (D84, à construire) et retour des présences, contrats et parcours retirés |
| `notifications` | envoi des e-mails derrière un port (journal en local, relais SMTP pour la V1, D62) | livré ; aucun envoi réel éprouvé |
| Finance | V1 : socle comptable SYSCOHADA et dépenses (D96), construite en étapes R1 à R5 (D97) ; plateforme séparée `finance-api` et `finance-web`, huit rôles (D98, ADR-0024) ; références du RAF : cahier de paramétrage et plan de comptes rapproché (D99) | lot R0 (cadrage technique) en cours, **aucun code** ; R1 attend les pièces P1 à P4 du RAF |
| Assets, Stocks, Reporting | | à venir |

Version déployable : V1 = `iam` et `hr` (`RELEASED_DOMAINS`, D60, D61), composition Docker de production écrite le 2026-11-10, **aucun serveur** (PP-Q5). Étiquette `investally-bp-beta` : état de l'application au 2026-11-25, avant la restructuration.

## Décisions techniques structurantes
ADR-0001 monolithe modulaire · 0002 Prisma confiné à l'infrastructure · 0003 domaine distinct de la persistance · 0004 stratégie d'audit · 0005 CRM séparé de l'ERP · 0006 accès et sécurité · 0007 Stocks autonome hébergé · 0008 stockage des documents derrière un port · 0009 RH légère dans le CRM · 0010 hébergement V1 et relais Google · 0011 à 0018 décisions métier (apprenant, exports, contrats, parcours, présences, Investudy) · 0019 Finance en solution propre · 0020 RH en plateforme séparée · **0021 identité commune et plateformes séparées** (validation orale) · 0023 Finance V1 socle comptable et dépenses · 0024 plateforme Finance. Liste complète : `docs/adr/`.

## Dossiers importants
`apps/api/` (API) · `apps/web/` (interface CRM) · `apps/hr-web/` (application RH, jet) · `packages/ui/` (composants communs, sans écran métier) · `deploy/` (production) · `docs/` (documentation, `cadrages/`, `design/`, `accessibilite/`, `daily-reports/`, `livrables/`) · `scripts/` (audit d'accessibilité, lancement local, rapports journaliers, conversion HTML).

## Roadmap et backlog (résumé)
Livré : module commercial (S4), Investudy (S5), RH (RH-1 à RH-4), V1 prête à déployer, jet RH. L'ordre DEC-005 (S6 reporting → Stocks → S7) est **remplacé dans les faits par D81 et D82** : préproduction de l'identité commune, de l'Administration et de la RH ([CADRAGE-PREPROD-IDENTITE-ET-RH](docs/cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md)), puis Finance (V1 : socle comptable et dépenses, étapes R1 à R5, [plan de releases](docs/cadrages/finance/FINANCE-08-PLAN-DE-RELEASES.md)), puis CRM et Assets. Sources : `docs/livrables/05-ETAT-D-AVANCEMENT.md`, `docs/cadrages/`, `docs/GANTT-PROJET.md` et `docs/RESTE-A-FAIRE-DEVELOPPEMENT.md` (ces deux derniers datent d'avant la restructuration).

## Standards spécifiques
- **Tests** : suivre `docs/CHARTE-DE-TESTS.md` (définition de « terminé » d'un lot) ; une fiche de test par écran (`docs/tests/interfaces/`) et par session (`docs/tests/sessions/`), à tenir à jour à chaque lot ; mutants versionnés dans `scripts/mutants/` (un par lot).
- **Branches** : `main` + `sprint/<code>-<sujet>` ; **jamais de commit direct sur `main`**. Fusion `--no-ff` et étiquette `<session>-validated` **seulement après « Je valide X »**.
- **Avant de demander une validation** : tests et recette exécutés, `docs/QUESTIONS-ET-DECISIONS.md` et `docs/TECH-DEBT.md` à jour.
- **Décisions structurantes** : méthode d'arbitrage (options, grille pondérée, recommandation) ; ne jamais décider à la place de l'utilisateur.
- **Design** : toute modification du design met à jour `docs/design/` (changelog, version, registre EXD, DDR, captures, prototype) dans le même lot.
- **Règles de fer** : ne jamais coller ni copier dans ce dépôt du contenu d'un autre projet (leçon du 2026-10-22 : un prompt d'un autre projet avait écrasé `docs/design/releases/index.json`, restauré depuis Git) ; base **jetable** uniquement, jamais la vraie ; pas de mot de passe administrateur par défaut ; l'API n'écoute que sur `127.0.0.1` ; ne jamais tester le service Microsoft 365 réel ; ne jamais supprimer l'ancienne copie OneDrive sans accord ; ne pas utiliser les maquettes PDF tierces de `C:\dev\external ressources` sans demande.
- **Commandes** : installer `pnpm install --frozen-lockfile` · qualité `pnpm run ci` · intégration `node apps/api/scripts/test-db.mjs` · lancer en local `node scripts/local-stack.mjs --demo` · clôturer la journée `pnpm report:close`.
- **Pièges connus** : Node 26 local alors que le projet vise Node 22 ; pnpm 12 refuse les scripts d'installation non déclarés (CI Linux) ; les réécritures Next.js sont figées à la compilation (recompiler si le port de l'API change) ; `scripts/test-db.mjs` doit sortir en erreur si un test échoue ; `pnpm ci` (sans `run`) est la commande intégrée de pnpm 12 qui supprime et réinstalle tous les `node_modules`, pas le script qualité (D199).

## Priorités actuelles (2026-12-07)
1. **Trancher les décisions de la préprod** (CAD-PP-1 à CAD-PP-5) et des interfaces web (IW-1 à IW-7), puis démarrer le lot des comptes (identité commune). Le jet RH est validé et la trace écrite n'est plus exigée (D83).
2. **Lot RH du manager d'équipe** (D84, [arbitrage](docs/cadrages/rh/ARBITRAGE-PROFIL-MANAGER-RH.md)) : onzième rôle, portée par l'organigramme, présences reprises dans `apps/hr-web`, congés à 30 jours ; lot à risque réel (mutants, Postman).
3. Obtenir la réponse à la **question 10** (sous-domaines et certificats, PP-Q2) et le serveur (PP-Q5) avant l'installation de la préprod.
4. Tenir les rapports journaliers (`pnpm report:close`) : aucun rapport entre le 2026-10-23 et le 2026-12-06.

**Décisions qui attendent l'utilisateur** : CAD-PP-1 à 5 · IW-1 à IW-7 · MGR-2, MGR-4 à MGR-6 (valeurs par défaut appliquées, D84 ; congés en jours ouvrés décidés le 2026-12-07) · PP-Q2, PP-Q5 à PP-Q7 du cadrage de la préprod · consultation du responsable des affaires financières et du RCCI (D80) · avis juridique (D11) · défauts « à confirmer » du registre.

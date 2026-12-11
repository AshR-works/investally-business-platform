# CPT-0 — socle commun du lot des comptes : recette

*Branche `sprint/cpt-0-socle-commun` · 2026-12-08 · décisions [D86 (IW-1, IW-2), D87, D88 (LC-5, LC-6)](QUESTIONS-ET-DECISIONS.md) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md).*

Premier sous-lot du lot des comptes. Il prépare le code commun dont auront besoin le service des comptes (CPT-1) et l'API RH séparée (CPT-2). **Aucun changement de comportement** : mêmes routes, mêmes droits, mêmes réponses.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`packages/noyau`** (`@investally/noyau`) | Ancien `apps/api/src/shared-kernel/`, déplacé (historique Git conservé) : erreurs et événements du domaine, ports (horloge, identifiants), contexte d'acteur. Ajouté au plan (LC-5 ne nommait que `acces` et `audit`) parce que le journal d'audit en dépend |
| **`packages/acces`** (`@investally/acces`) | Catalogue des permissions, rôles, portées, règle d'accès, et leurs tests, déplacés depuis `iam/domain` (LC-2). Le module `iam` les réexporte par son `index.ts` : les autres modules n'ont pas changé |
| **`packages/audit`** (`@investally/audit`) | Domaine, ports et services d'enregistrement et de lecture du journal d'audit ; le stockage Prisma et le module NestJS restent dans `apps/api/src/modules/audit` |
| **Compilation** | Les paquets se compilent dans leur dossier `dist` (`pnpm build:packages`), consommé par l'API comme une dépendance. Une compilation de l'API qui inclurait leurs sources est impossible (`rootDir`, essai consigné). `pnpm typecheck` et `pnpm test` compilent d'abord les paquets ; la pile locale (`scripts/local-stack.mjs`), la base jetable (`apps/api/scripts/test-db.mjs`) et l'image de l'API (`apps/api/Dockerfile`) aussi |
| **Règles d'architecture** | `pnpm arch` couvre désormais `apps/web`, `apps/hr-web` et `packages/` : `noyau-pur`, `acces-pur`, `audit-sans-stockage`, `paquet-sans-application` (IW-1), `application-isolee` (D87 ; exception : tests de parité des interfaces dans `test/`) |
| **Catalogue pnpm (IW-2)** | `pnpm-workspace.yaml` fixe Next.js 16.4.6, React 19.3.1, Tailwind CSS 4.3.3 et TypeScript 5.9.3 ; `apps/web`, `apps/hr-web`, `packages/ui`, l'API et les paquets utilisent `catalog:` |
| **Documentation RBAC** | `apps/api/scripts/gen-rbac-doc.mjs` lit le paquet `@investally/acces` ; `docs/RBAC.md` régénéré, **identique** |

**Écart constaté au plan** : l'import direct de `iam/domain/roles` par `training` signalé à la lecture du code n'existe que dans des fichiers de test (exclus des règles) ; aucune correction nécessaire.

## Preuves (dossier de travail, 2026-12-08)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre (paquets, API, applications web, `packages/ui`) |
| Architecture | `pnpm arch` : aucune violation (1 438 modules) |
| **Mutants** | `scripts/mutants/cpt0-architecture.py` : **6 sur 6 tués** (accès qui importe NestJS, noyau qui importe Prisma, audit qui importe le pilote PostgreSQL, paquet qui importe une application, application RH qui importe le CRM, contournement du point d'entrée d'un module) |
| Tests unitaires de l'API | 1 533 réussis (1 ignoré, existant) + **38** dans `packages/acces` = **1 571**, comme avant |
| Intégration (base jetable neuve) | **549 réussis**, 37 suites, comme avant |
| Tests web | CRM : 846 ; application RH : 21, comme avant |
| Installation figée | `pnpm install --frozen-lockfile` à jour |
| Pile locale (jeu `demo` fictif, `--rebuild`) | Paquets puis API compilés ; santé « ok » ; route RH sans jeton : 401 ; connexion d'un compte fictif : 200, second facteur demandé |

## Limites
- **L'image de l'API n'a pas été construite localement** (Docker absent du poste) : la CI (`images`) l'a construite avec succès (PR #118).
- Sur un clone neuf, lancer `pnpm build:packages` après `pnpm install` (README) ; la pile locale et la base jetable le font d'elles-mêmes si les dossiers `dist` manquent. Le piège mérite une ligne dans `CLAUDE.md` (à faire avec ton accord, configuration persistante).
- Dette LC-6 inchangée : `apps/api` garde ses modules `iam` et `hr` jusqu'au lot CRM.

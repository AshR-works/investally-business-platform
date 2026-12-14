# Correction D209 — Prettier et ESLint : recette

*Branche `fix/d209-lint-format` · 2026-12-14 · option C ([D106](QUESTIONS-ET-DECISIONS.md)) · dette [D209](TECH-DEBT.md) soldée, nouvelle dette D225.*

Le standard commun impose ESLint et Prettier ; le dépôt n'avait ni l'un ni l'autre. Ils sont installés, réglés, appliqués à tout le code et bloquants dans `pnpm run ci` et la CI.

## Ce qui change
| Élément | Contenu |
|---|---|
| Dépendances de développement | `prettier` 3.10.2, `eslint` 10.17.0, `@eslint/js` 10.0.1, `typescript-eslint` 8.75.0, `eslint-plugin-react-hooks` 7.1.1 (versions figées, racine du dépôt). `dependency-cruiser`, déclaré « latest », est passé de 18.9.0 à 18.9.1 à cette installation |
| Prettier (`.prettierrc.json`, `.prettierignore`) | Guillemets simples, 160 colonnes, virgules finales, fins de ligne LF ; code TypeScript et JavaScript seulement. Documentation, données et **feuilles de style** écartées (jetons copiés du design, règles d'une ligne vérifiées par les tests) |
| Reformatage | Un commit dédié (786 fichiers), déclaré dans `.git-blame-ignore-revs` : `git blame` et GitHub l'ignorent. Le style du dépôt (plusieurs propriétés par ligne) diffère de celui de Prettier (une par ligne) : le changement est large quelle que soit la largeur ; 160 colonnes est le réglage le moins intrusif essayé (140 : 844 fichiers, 180 : 752, mais lignes trop longues) |
| ESLint (`eslint.config.mjs`) | Cinq règles, sur les fichiers TypeScript avec les informations de type : promesse non attendue, promesse mal employée, variable inutilisée ; pour les applications web et `packages/ui`, règles des hooks React et dépendances des effets. Directives de désactivation existantes conservées (elles documentent une intention) |
| Existant | 37 alertes relevées et corrigées : 32 variables ou imports inutilisés (dont `policy` dans le service des jetons, sans effet), 2 directives déplacées par Prettier remises à leur place, la minuterie d'inactivité (dépendance voulue sur l'état d'avertissement, rendue explicite et commentée), un filtre de la fiche de rendez-vous (`Boolean(value)`, même comportement). **Aucune promesse non attendue** dans le code |
| Contrôles | `pnpm format:check` et `pnpm lint` (tout le dépôt) dans `pnpm run ci` et dans la CI, après les règles d'architecture |
| Tests | Onze assertions qui cherchaient un texte exact dans le code lisent une vue compacte du source (`compact`, `apps/web/test/support/source.ts`), insensible à la mise en forme ; leur intention est inchangée |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types, architecture | `pnpm run typecheck` sans erreur ; `pnpm arch` sans violation |
| Mise en forme, ESLint | `pnpm format:check` et `pnpm lint` : aucun écart, aucune alerte |
| Unitaires (après reformatage et corrections) | API d'origine **1 533** (configuration Jest en ligne, voir les limites), service des comptes **493**, API RH **249**, API Finance **37**, `@investally/acces` **56**, CRM web **857**, RH web **33**, Administration **26**, Finance web **12** : mêmes nombres qu'avant |
| Intégration (bases jetables neuves) | service des comptes **187 / 187**, API RH **52 / 52**, API Finance **51 / 51** ; API d'origine : jouée par la CI |
| **Mutants** (manuels) | **3 sur 3 tués** : promesse lancée sans `await` dans le service d'intégrité (ESLint, code 1) ; hook appelé sous condition dans le bandeau d'intégrité (ESLint, code 1) ; ligne mal formée (Prettier, code 1) |

## Limites
- Les tests unitaires de `apps/api` ne se lancent pas par `pnpm` dans ce dossier de travail (chemin en `.claude`) : lancés avec une configuration Jest en ligne. Ses tests d'intégration ne sont joués que par la CI.
- 14 scripts de mutants des lots passés ne retrouvent plus leurs motifs après le reformatage (dette D225).
- ESLint avec les informations de type prend environ une minute sur tout le dépôt.

# Fiche de test de session : R1a-1 (squelette de la plateforme Finance)

*2026-12-12 · branche `sprint/fin-r1a-squelette` · [recette](../../SPRINT-FIN-R1A1-RECETTE.md) · décision D100 · lot classé à risque réel (identité, droits).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm build:packages`, `pnpm finance-api prisma:generate`, `pnpm run typecheck`, `pnpm arch` | Tout vert | ✅ (dossier de travail) |
| 2 | Catalogue des rôles | `pnpm --filter @investally/acces test` | Huit rôles Finance avec second facteur ; chacun n'ouvre que la Finance ; seuls eux ont `finance.*` ; le Super administrateur n'en a aucun | ✅ 55 |
| 3 | Unitaires de l'API Finance | `pnpm finance-api exec jest --testPathIgnorePatterns integration` | Tout vert | ✅ 30 |
| 4 | Intégration sur base jetable | `cd apps/finance-api && node scripts/test-db.mjs` | Tout vert, base supprimée ensuite | ✅ 14 |
| 5 | Jeton d'une autre plateforme | Jetons RH, CRM, Administration, Assets | 401 ; jeton Finance : 200 | ✅ |
| 6 | Jeton falsifié | Autre clé, expiré | 401 | ✅ |
| 7 | Second facteur | Jeton `pwd` seul | 403 `MFA_REQUIRED` | ✅ |
| 8 | Compte sans droit Finance | Jeton Finance sans droit, puis avec des droits RH et CRM | 403, refus audité (module `finance`) ; droits étrangers ignorés | ✅ |
| 9 | Session étrangère | Session RH, session d'un autre compte | 401 | ✅ |
| 10 | Révocation et cache | Session révoquée, compte désactivé ; horloge avancée de 61 s | Refusés après le délai de 60 s ; un seul appel au service des comptes dans le délai | ✅ |
| 11 | Service des comptes arrêté | `identite-http`, scénario « service arrêté » | Session jamais vue acceptée sur la seule signature ; session vue révoquée toujours refusée | ✅ |
| 12 | Rôle × route | `identite-http`, 22 rôles × route `espace` | 200 pour les huit rôles Finance, 403 pour tous les autres | ✅ |
| 13 | Journal en ajout seul | `UPDATE`, `DELETE`, `TRUNCATE` sur `audit.audit_log` | Refusés par la base | ✅ |
| 14 | Application Finance | `pnpm --filter @investally/finance-web test` | Tout vert | ✅ 8 |
| 15 | Non-régression | Service des comptes (unitaires, rôle × route, exports), API RH (unitaires, intégration), application d'origine (unitaires), CRM web, Administration, RH web | Tout vert | ✅ (voir la recette) |
| 16 | Mutants | `py -3.12 -I -X utf8 scripts/mutants/r1a1-finance-squelette.py` | Tous tués, aucun fichier modifié ensuite | ✅ 25/25 |
| 17 | Navigateur et accessibilité | [Fiche d'écran 71](../interfaces/71-accueil-finance.md) avec la pile `node scripts/plateformes-local.mjs --seed=demo` | Connexion, accueil, refus d'un compte RH, déconnexion à 1 h | ⏸ non joué |
| 18 | Postman | — | Non joué (dette D203) | ⏸ |
| 19 | Images | CI, tâche `images` | Images de l'API et de l'application Finance construites | À constater sur la PR |

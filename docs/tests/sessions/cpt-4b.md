# Fiche de test de session : CPT-4b (supervision et compte de secours)

*2026-12-11 · branche `sprint/cpt-4b-supervision` · [recette](../../SPRINT-CPT-4B-RECETTE.md) · décisions [D93](../../QUESTIONS-ET-DECISIONS.md) et D94 · fiche d'écran [70](../interfaces/70-supervision-administration.md).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Qualité | `pnpm run typecheck`, `pnpm arch`, Jest (`packages/acces`, `apps/comptes-api`, `apps/rh-api`, `apps/api`), Vitest des trois interfaces | Tout vert | ✅ types, architecture (940 modules) ; Jest 52, 488, 249, 1 530 ; Vitest 846, 33, 26 |
| 2 | Intégration | `node apps/comptes-api/scripts/test-db.mjs` (base jetable), puis le CRM | Tout vert | ✅ comptes 179, CRM 552 |
| 3 | Superviseur en lecture seule | Matrice rôle × route (`rbac-http`) et `supervision.integration.spec.ts` | Les cinq vues et la liste des alertes répondent au superviseur ; toute route d'écriture lui est refusée (403) ; un compte métier est refusé partout | ✅ intégration |
| 4 | Plateforme exigée | Jeton d'une plateforme métier sur `/admin/supervision/*` | 403 | ✅ matrice rôle × route (mutant S1 tué) |
| 5 | Sessions ouvertes | Session ouverte, puis fermée | La première est listée, la seconde non | ✅ intégration |
| 6 | Flux séparés | Connexions, refus, journal | Chaque vue ne lit que ses actions ; curseur de date et limite (100 au plus, 400 au-delà) | ✅ intégration |
| 7 | État des services | `SERVICE_HEALTH_URLS` avec un service qui répond et un qui ne répond pas | Comptes et RH « en service », Finance « en panne » ; jamais d'erreur 500 | ✅ intégration |
| 8 | Connexion du compte de secours | Mot de passe correct, puis incorrect | Une alerte, une ligne d'audit et un e-mail par compte d'administration actif à la première ; rien à la seconde ; un échec d'envoi n'empêche pas la connexion | ✅ unitaires et intégration |
| 9 | Acquittement | Superviseur, compte de secours, administrateur ; deux fois | 403, 403, 204, puis 409 ; contrainte en base contre l'auto-acquittement | ✅ intégration |
| 10 | Rôle de secours | Invitation ou attribution du rôle par l'API | 400 ; seul `admin:create --role=secours` le crée | ✅ unitaires et intégration |
| 11 | Dernier administrateur | Un administrateur et un superviseur actifs ; désactiver l'administrateur | Refusé : le superviseur ne compte pas ; le compte de secours, lui, compte | ✅ unitaires |
| 12 | Écrans et bandeau | `a11y-audit-plateformes.mjs --application administration` (pile neuve, seed demo) | 0 violation ; bandeau affiché après une vraie connexion du compte de secours, puis acquitté | ✅ 22 états, 0 violation (1 point à vérifier sur chacune des deux fenêtres de confirmation) |
| 13 | Parcours du superviseur à l'écran | Fiche 70, scénarios 1, 8 et 11, avec `superviseur@` | Accueil sur la supervision, pas de bouton d'action | ⏸ à jouer à la main |
| 14 | Mutants | `python scripts/mutants/cpt4b-supervision.py` | 15 tués sur 15 | ✅ 15 / 15 |

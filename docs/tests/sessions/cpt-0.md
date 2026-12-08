# Fiche de test de session : CPT-0 (socle commun du lot des comptes)

*2026-12-08 · branche `sprint/cpt-0-socle-commun` · [recette](../../SPRINT-CPT-0-RECETTE.md) · lot classé à risque réel (lot des comptes), sous-lot sans changement de comportement.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm build:packages`, `pnpm crm-api prisma:generate`, `pnpm run ci` | Tout vert | ✅ (dossier de travail) |
| 2 | Règles d'architecture | `py -3.12 -I -X utf8 scripts/mutants/cpt0-architecture.py` | 6 mutants tués, aucun fichier modifié ensuite | ✅ 6/6 |
| 3 | Comportement inchangé (API) | Tests unitaires et d'intégration sur base jetable | 1 571 et 549 réussis, comme avant | ✅ |
| 4 | Comportement inchangé (interfaces) | `pnpm --filter @investally/crm-web test`, `pnpm --filter @investally/hr-web test` | 846 et 21 réussis | ✅ |
| 5 | Droits inchangés | `pnpm crm-api docs:rbac` après compilation | `docs/RBAC.md` sans différence | ✅ |
| 6 | Pile locale | `node scripts/local-stack.mjs --seed=demo --avec-rh --rebuild` | « Compilation des paquets communs », puis API prête | ✅ `--sans-interface` : paquets puis API compilés, santé « ok », route RH sans jeton 401, connexion d'un compte fictif 200 (second facteur demandé) |
| 7 | Image de l'API | CI, tâche `images` | Image construite, pile de production démarrée | ✅ CI (tâche `images`, PR #118) |

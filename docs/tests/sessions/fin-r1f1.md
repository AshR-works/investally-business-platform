# Fiche de test de session : R1f-1 (saisie rapide des pièces)

*2026-12-20 · branche `sprint/fin-r1f1-saisie-rapide` · [recette](../../SPRINT-FIN-R1F1-RECETTE.md) · décisions D114, D123 · fiche d'écran [75](../interfaces/75-ecritures-finance.md), scénarios 22 à 28*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Calculs dans les montants | `pnpm --filter @investally/finance-web test` | Abréviations, virgule, pourcentage, priorités, arrondi au franc ; refus expliqués ; aucun évaluateur de code | ✅ |
| 2 | Recherche de compte, solde, duplication, TTC, libellé reporté | Même commande | Fonctions pures et corps envoyé | ✅ 58 tests |
| 3 | Parcours au clavier | Pile jetable, `saisie@` puis `controle@` | Fiche 75, scénarios 22 à 28 | ✅ 2026-12-20, 29 contrôles, trois passages |
| 4 | Accessibilité | axe-core sur cinq états de la fenêtre | Aucune violation | ✅ après correction de la liste d'erreurs ; ☐ lecteur d'écran |
| 5 | Mutants | `python scripts/mutants/fin-r1f1-saisie-rapide.py` | 16 / 16 tués | ✅ |
| 6 | Non-régression | Types, architecture, mise en forme, ESLint, puis les tests de chaque application | Tout passe | ✅ sauf `apps/api` : dans ce dossier de travail (sous `.claude`), Jest n’y trouve aucun test ; lot sans lien, laissé à la CI GitHub |

# Fiche de test de session : R1e-3 (tenue des codes de taxe et tolérance réglable)

*2026-12-20 · branche `sprint/fin-r1e3-taxes-tenue` · [recette](../../SPRINT-FIN-R1E3-RECETTE.md) · décisions D118 (option C), D121, D122 · dettes D230 et D232 soldées · fiche d'écran [77](../interfaces/77-codes-taxe-finance.md), scénarios 12 à 17*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Domaine de la tenue | `pnpm --filter @investally/finance-api test` | Nouveau code, refus, taux décomposé, clôture la veille (29 février), RG-TVA-06, état, tolérance | ✅ 26 tests |
| 2 | Droits | `node apps/finance-api/scripts/test-db.mjs --tests=taxes-tenue` | 403 pour les sept autres rôles Finance et l'administrateur des comptes ; `finance.taxes.manage` au seul responsable financier | ✅ |
| 3 | Tenue par l'API | Même commande | Création, refus 400, nouveau taux, taux déjà appliqué, état et 409, 404 depuis un autre dossier, audits | ✅ 14 tests |
| 4 | Tolérance (D122) | Même commande | 1 F au départ, bornes 0 à 10 en base, audit, T7 à 0 F et à 3 F, anomalies de la saisie | ✅ |
| 5 | Écran | `pnpm --filter @investally/finance-web test` | Aucune méthode dans la page, deux POST et deux PUT dans la bibliothèque, jamais DELETE ; corps envoyés et refus | ✅ 49 tests |
| 6 | Parcours à l'écran et accessibilité | Pile jetable, `finance@` puis `comptable@` ; axe-core sur six états | Fiche 77, scénarios 12 à 17 ; aucune violation | ✅ 2026-12-20 ; ☐ lecteur d'écran |
| 7 | Mutants | Neutraliser RG-TVA-06 ; remplacer la tolérance du dossier par 1 F | Un test échoue dans chaque cas | ✅ 2/2 (manuels) |

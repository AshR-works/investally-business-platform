# Fiche de test de session : R1b-2 (dossier et exercices)

*2026-12-14 · branche `sprint/fin-r1b2-exercices` · étiquette `r1b2-validated` · [recette](../../SPRINT-FIN-R1B2-RECETTE.md) · décisions D101, D108, D109 · fiche d'écran [74](../interfaces/74-exercices-finance.md). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Règle d'ouverture (D101) | `npx jest src/modules/exercices` dans `apps/finance-api` | Le suivant commence le lendemain du précédent ; premier exercice avec un début ; fin après le début ; deux ouverts au plus ; dates du calendrier seulement | ✅ 6 unitaires |
| 2 | Premier exercice | Intégration `exercices` | Exercice créé, douze périodes créées par la base, ligne d'audit dans la même transaction | ✅ |
| 3 | Exercice suivant | Même test, exercice de six mois | Début déduit, fin libre | ✅ |
| 4 | Refus de la base | Autre début, troisième exercice ouvert, fin avant le début | 409 avec la règle en cause, sans message technique ; rien n'est écrit | ✅ |
| 5 | Dates invalides | `fin: 2026-02-30` | 400 | ✅ |
| 6 | Droits | Huit rôles Finance ; ouverture par chacun | Lecture par les huit ; ouverture par `FIN_MANAGER` seul, 403 pour les sept autres (valeurs par défaut à confirmer) ; 401, 404 | ✅ |
| 7 | Pile jetable | Avec `finance@` : ouvrir 2027 puis un troisième exercice ; avec `comptable@` : ouvrir | 2027 avec 12 périodes ; troisième refusé (409, message clair) ; `comptable@` 403 | ✅ (pile jetable, API) |
| 8 | Écran « Dossier et exercices » | Fiche 74 : identité du dossier, exercices et périodes, bouton d'ouverture selon le droit, début imposé, fin proposée à douze mois, aucun bouton de clôture | Conforme à la fiche | ☐ à jouer dans le navigateur |
| 9 | Mutants | `python scripts/mutants/fin-r1b2-exercices.py` | Tous tués | ✅ 11/11 |
| 10 | Clôtures | — | Hors lot (D108, réponses du RAF attendues) | ⏸ |

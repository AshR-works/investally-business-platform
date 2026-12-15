# Fiche de test de session : R1c-2 (validation et contrepassation)

*2026-12-14 · branche `sprint/fin-r1c2-validation` · étiquette `r1c2-validated` · [recette](../../SPRINT-FIN-R1C2-RECETTE.md) · décision D111 · fiche d'écran [75](../interfaces/75-ecritures-finance.md). Lot à risque réel (argent, séparation des tâches). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Validation | Intégration `ecritures` | Numéro définitif sans trou, chaîne mise à jour, audit « validation » | ✅ |
| 2 | Pas sa propre pièce (G9) | L'auteur ou un modificateur valide, par l'API puis directement en base | Refusé dans les deux cas (409 côté API) | ✅ |
| 3 | Refus sans numéro consommé | Pièce avec anomalies, version périmée, période close | Refusée ; aucun numéro consommé | ✅ |
| 4 | Contrepassation (G10) | Contrepasser une pièce validée, puis une seconde fois | Brouillon inverse dans le même journal, lignes figées ; seconde refusée (409) | ✅ |
| 5 | Garanties en base | Journal ou lignes d'une contrepassation modifiés en SQL | Refusé par la base | ✅ |
| 6 | Droits | `saisie@` valide ; `comptable@` et `finance@` valident | 403 pour `saisie@` ; validation par les deux autres (valeur par défaut à confirmer) | ✅ |
| 7 | Essai complet | Pile jetable : 20 pièces saisies par `saisie@`, validées par `comptable@`, contrepassation de `BQ1-2026-000001` validée par `finance@` | BQ1 1 à 13, VE 1 à 2, CA 1 à 3, AC 1, OD 1 ; banque 8 175 000, caisse 680 000, résultat 1 387 292 ; contrepassation `BQ1-2026-000014` ; chaîne CONFORME, 21 pièces | ✅ (pile jetable, API) |
| 8 | Écran « Écritures » | Fiche 75, scénarios 11 à 15 : confirmation avant validation, raison affichée quand on ne peut pas valider, contrepassation | Conforme à la fiche | ☐ à jouer dans le navigateur |
| 9 | Mutants | `python scripts/mutants/fin-r1c2-validation.py` | Tous tués | ✅ 18/18 |
| 10 | Sens strict de « sa propre pièce » | — | À soumettre au RCCI | ⏸ décision |

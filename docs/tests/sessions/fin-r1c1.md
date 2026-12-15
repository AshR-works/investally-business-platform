# Fiche de test de session : R1c-1 (journaux et brouillons d'écriture)

*2026-12-14 · branche `sprint/fin-r1c1-saisie` · étiquette `r1c1-validated` · [recette](../../SPRINT-FIN-R1C1-RECETTE.md) · décisions D101, D109, D111 · fiche d'écran [75](../interfaces/75-ecritures-finance.md). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Règles de saisie | `npx jest src/modules/ecritures` dans `apps/finance-api` | Exercice clos, compte collectif, débit et crédit sur une même ligne, journal des à-nouveaux, montant décimal refusés ou signalés ; anomalies calculées | ✅ 13 unitaires |
| 2 | Journaux de démonstration | Pile `--seed=demo` avec le plan | Six comptes de D111 ajoutés ; journaux AC, VE, BQ1 (521000), CA (571000), OD | ✅ |
| 3 | Saisie d'un brouillon | Intégration `ecritures` | Créé avec sa version et une ligne d'audit | ✅ |
| 4 | Brouillon incomplet | Pièce déséquilibrée | Enregistrée avec ses anomalies, non validable | ✅ |
| 5 | Modification concurrente | Deux modifications sur la même version | La seconde refusée (409) | ✅ |
| 6 | Pièce validée | Validation par la base | Numérotée `BQ1-2026-000001`, ni modifiable ni supprimable | ✅ |
| 7 | Droits et périmètre | Huit rôles ; pièce ou compte d'un autre dossier | Huit rôles lisent ; `saisie@` et `comptable@` saisissent (valeur par défaut à confirmer) ; 401, 403, 404 | ✅ |
| 8 | Jeu d'essai | Les 20 pièces du jeu d'essai corrigé, par `saisie@` (pile jetable) | Aucune anomalie ; total 20 082 708 au débit et au crédit | ✅ (pile jetable, API) |
| 9 | Écran « Écritures » | Fiche 75, scénarios 1 à 10 : totaux et anomalies pendant la saisie, « Équilibrer sur 521000 », modification et suppression d'un brouillon | Conforme à la fiche | ☐ à jouer dans le navigateur |
| 10 | Mutants | `python scripts/mutants/fin-r1c1-saisie.py` | Tous tués | ✅ 18/18 |

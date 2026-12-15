# Fiche de test de session : R1d (éditions comptables)

*2026-12-14 · branche `sprint/fin-r1d-editions` · étiquette `r1d-validated` · [recette](../../SPRINT-FIN-R1D-RECETTE.md) · format D111 · fiche d'écran [76](../interfaces/76-editions-finance.md). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Calculs | `npx jest src/modules/editions` dans `apps/finance-api` | Période dans l'exercice ; balance (soldes d'un seul côté, deux totaux, solde net, équilibre) ; grand livre (report, ordre, solde progressif) ; journal (totaux par journal) | ✅ |
| 2 | Pièces validées seulement | Intégration `editions` : un brouillon dans la période | Absent des trois éditions | ✅ |
| 3 | Balance d'une période | Novembre, avec des mouvements d'octobre | Antérieur = octobre ; période = novembre ; filtre par classe | ✅ |
| 4 | Grand livre et journal | Plage de comptes ; filtre par journal | Report puis lignes dans l'ordre ; seules les pièces du journal choisi | ✅ |
| 5 | Export CSV | `…/balance/csv` | Séparateur « ; », BOM, CRLF, formules neutralisées, lignes de total ; une ligne d'audit « EXPORT » | ✅ |
| 6 | Droits et erreurs | Huit rôles ; période hors exercice ; exercice d'un autre dossier | Huit rôles consultent, trois exportent (valeurs par défaut à confirmer) ; 400, 404, 401, 403 | ✅ |
| 7 | Jeu d'essai | Pile jetable : 20 pièces validées, balance de l'exercice | 18 comptes, aucun écart avec le fichier du jeu, équilibrée ; banque 8 175 000, caisse 680 000, résultat 1 387 292 ; export 403 pour `demandeur@` | ✅ (pile jetable, API) |
| 8 | Écran « Éditions » | Fiche 76, scénarios 1 à 11 | Conforme à la fiche | ☐ à jouer dans le navigateur |
| 9 | Mutants | `python scripts/mutants/fin-r1d-editions.py` | Tous tués | ✅ 13/13 |

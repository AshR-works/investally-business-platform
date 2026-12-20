# Fiche de test de session : RAF-1 (rôle du RAF et « Corriger la pièce »)

*2026-12-20 · branche `sprint/fin-raf1-role-et-correction` · [recette](../../SPRINT-FIN-RAF1-RECETTE.md) · décision D128 · écrans : [fiche 75](../interfaces/75-ecritures-finance.md) (scénarios 29, 30), [fiche 73](../interfaces/73-plan-comptable-finance.md) (scénario 13)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Le RAF saisit | `node apps/finance-api/scripts/test-db.mjs --tests=ecritures` | 201 ; validation de sa propre pièce refusée (409) ; contrepassation possible | ✅ |
| 2 | Le RAF crée un compte | `--tests=plan-comptable` | 201 et audit ; les autres rôles Finance 403 | ✅ |
| 3 | Corriger la pièce | `--tests=ecritures` | Deux brouillons, origine inchangée, audit, validation par un autre, chaîne intacte | ✅ |
| 4 | Refus sans rien créer | Même commande | 409, 400, 403, 401, 404 ; aucune pièce de plus | ✅ |
| 5 | Tout ou rien | Même commande | Pièce corrigée refusée par la base : pas de contrepassation non plus | ✅ |
| 5 bis | Pas de doublon (C1 à C3) | `--tests=ecritures` | Pièce corrigée validée seulement après la contrepassation (API 409, base) ; contrepassation non supprimable avant la pièce corrigée ; lien figé ; « Contrepassation en attente » puis « Contrepassée » | ✅ |
| 6 | Écran et accessibilité | Pile jetable, `saisie@` | Bouton, fenêtre, pièce corrigée ouverte, liste ; axe sans violation | ✅ (captures `raf1-01` à `raf1-04`) |
| 7 | Mutants et non-régression | `python scripts/mutants/fin-raf1-role-et-correction.py`, `pnpm run ci` | Tous tués ; tout passe | ✅ 17 / 17 ; CI locale verte hors `apps/api` (chemin du dossier de travail, paquet non modifié) |

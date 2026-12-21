# Fiche de test de session : modèles d'écritures partagés par société

*2026-12-20 · branche `sprint/fin-modeles-ecritures` · [recette](../../SPRINT-FIN-MODELES-RECETTE.md) · décisions D130, D131 · écrans : [fiche 79](../interfaces/79-modeles-ecritures-finance.md), [fiche 75](../interfaces/75-ecritures-finance.md) (scénario 32)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Règles du modèle | `npx jest src/modules/modeles` (dans `apps/finance-api`) | Refus lisibles ; équilibre exigé seulement si tout est fixe et sans taxe | ✅ 7 / 7 |
| 2 | API, droits et périmètre | `node apps/finance-api/scripts/test-db.mjs --tests=modeles` | Tenue réservée au comptable et au RAF ; lecture par qui saisit ; 401, 403 ; société hors périmètre 404 ; version périmée 409 ; audit | ✅ 8 / 8 |
| 3 | Garanties en base | Même commande | Pas de suppression ; société figée ; compte d'une autre société refusé ; taxe sans montant ; nom unique sans casse ; version d'un pas | ✅ |
| 4 | Copie à la création d'une société | Même commande, et `--tests=societes-groupe` | Modèles actifs seulement, comptes et codes de la nouvelle société | ✅ |
| 5 | Écran de tenue | Pile jetable, `finance@` | Menu Paramétrage, création avec taxe, désactivation et réactivation | ✅ (captures `modeles-01` à `modeles-03`, axe 0 violation) |
| 6 | « Depuis un modèle » | Même pile, `saisie@` | Pièce pré-remplie, taxe au taux du jour, annonce « rien n’est enregistré » | ✅ (captures `modeles-04` et `modeles-05`, taxe 96 250 F sur 500 000 F, axe 0 violation) |
| 7 | Mutants et non-régression | `python scripts/mutants/fin-modeles-ecritures.py`, `pnpm run ci` | Tous tués ; tout passe | ✅ 18 / 18 (B1 a d’abord survécu : la suppression échouait aussi sur la clé étrangère des lignes ; le test vérifie désormais le motif du refus) ; CI locale : types, architecture, mise en forme et ESLint verts ; tests verts dans tous les paquets (sauf `apps/api`, sans test trouvé dans le dossier de travail) ; libellé de la ressource ajouté dans `apps/web` (test de traduction du catalogue) |

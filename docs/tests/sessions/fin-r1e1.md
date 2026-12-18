# Fiche de test de session : R1e-1 (codes de taxe et versions datées)

*2026-12-18 · branche `sprint/fin-r1e1-taxes` · [recette](../../SPRINT-FIN-R1E1-RECETTE.md) · décisions D118 (option B), D119 · dette D231*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Taux et montants | `npx jest src/modules/taxes/domain/taux` (dans `apps/finance-api`) | « 19,25 », « 19.25 » et « 19,25 % » lus 192 500 ; plus de 4 décimales, négatif et plus de 100 % refusés ; 17,5 % + 10 % = 19,25 % ; 1 000 F à 19,25 % = 193 F | ✅ |
| 2 | Lecture du classeur | `npx jest src/modules/taxes/domain/taxes-csv` | Colonnes à n'importe quelle place ; une ligne par version, triées ; chaque erreur avec sa ligne ; recouvrement refusé | ✅ |
| 3 | Différence avec la base | `npx jest src/modules/taxes/domain/difference-taxes` | Création, mise à jour, ajout et correction de version ; rien de supprimé ; compte inconnu refusé | ✅ |
| 4 | Garanties en base | Intégration `taxes` (`node scripts/test-db.mjs`) | T1 à T5 refusent chaque écriture interdite, avec un message clair | ✅ |
| 5 | Import complet | Même suite | 3 codes, 4 versions ; audit `CodesTaxe` avec nom et empreinte, sans contenu ; réimport « inchangé » | ✅ |
| 6 | Tout ou rien | Même suite | Taux faux ou compte inconnu : aucune ligne, aucun audit | ✅ |
| 7 | Loi suivante | Même suite | Fin posée sur l'ancienne version, nouvelle version ajoutée, code désactivé ; codes absents laissés ; recouvrement refusé | ✅ |
| 8 | Consultation | Même suite : `GET /dossiers/:id/taxes?date=…` | 200 pour les huit rôles Finance ; taux en vigueur à la date (18,5 au 31/12/2025, 19,25 au 01/01/2026) ; 403 administrateur des comptes et RH ; 400 date invalide ; 404 dossier inconnu | ✅ |
| 9 | Commande compilée | Base jetable `--keep`, `dossier-demo`, `importer-plan`, puis `importer-taxes` | Créés (0), inchangés (0), compte faux (2), sans argument (1) | ✅ |
| 10 | Pile locale | `node scripts/plateformes-local.mjs --seed=demo` avec `codes-de-taxe.csv` déposé dans le dossier de la pile, puis dans le dépôt | Importé dans le premier cas ; ignoré avec un avertissement dans le second | ☐ à jouer |

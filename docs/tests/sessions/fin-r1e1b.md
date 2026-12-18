# Fiche de test de session : R1e-1b (écran des codes de taxe)

*2026-12-18 · branche `sprint/fin-r1e1b-taxes-ecran` (après `sprint/fin-r1e1-taxes`) · [recette](../../SPRINT-FIN-R1E1B-RECETTE.md) · décisions D118 (option B), D119 · fiche d'écran [77](../interfaces/77-codes-taxe-finance.md)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Fonctions de l'écran | `pnpm --filter @investally/finance-web test` | Adresse avec date, date du jour locale, dates invalides refusées, période, version en vigueur bornes comprises, taux affiché, décomposition, filtre et recherche sans accents | ✅ 40 / 40 (5 nouveaux) |
| 2 | Menu | Même commande | Entrée « Codes de taxe » derrière `finance.taxes.read`, après le plan de comptes | ✅ |
| 3 | Lecture seule | Même commande | Aucune requête d'écriture dans la page ni dans `lib/taxes.ts` | ✅ |
| 4 | Qualité | `pnpm --filter @investally/finance-web exec tsc --noEmit`, `pnpm arch`, `pnpm lint`, `pnpm format:check` | Propres | ✅ |
| 5 | Pile jetable | Pile décalée (`INVESTALLY_PLATEFORMES_PORT_DECALAGE=200`), plan et classeur fictifs, `comptable@` | Fiche 77, scénarios 1 à 4, 6 et 9 | ✅ |
| 6 | Accessibilité | axe-core (liste 1280 et 375 px, fenêtre), Échap, puis fiche 77 scénario 11 au lecteur d'écran | Aucune violation ; focus rendu au bouton « Détail » | ✅ axe-core et clavier (2026-12-18) ; ☐ lecteur d'écran |

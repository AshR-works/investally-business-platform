# Fiche de test de session : RAF-2 (éditions provisoires avec les brouillons)

*2026-12-20 · branche `sprint/fin-raf2-editions-provisoires` · [recette](../../SPRINT-FIN-RAF2-RECETTE.md) · décision D128 (points 6 et 7) · écran : [fiche 76](../interfaces/76-editions-finance.md) (scénarios 15 à 19)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Brouillons compris sur demande | `node apps/finance-api/scripts/test-db.mjs --tests=editions` | Sans `provisoire` ou avec `false` : pièces validées seulement, brouillons comptés ; avec `true` : brouillons dans la balance, le grand livre et le journal, marqués ; ceux d'un autre dossier jamais ; `oui` refusé (400) | ✅ |
| 2 | Brouillon déséquilibré | Même commande | Balance et journal provisoires déséquilibrés ; édition normale équilibrée | ✅ |
| 3 | Exports provisoires | Même commande ; tests du générateur | « provisoire » dans le nom, le titre et l'audit ; mention sur chaque page du PDF, en tête du classeur | ✅ |
| 4 | Droits | Même commande | Huit rôles lisent, trois exportent ; 401 ; 403 sans rôle Finance | ✅ |
| 5 | Écran et accessibilité | Pile jetable | Case décochée par défaut, titre et mention, pastille « Brouillon » ; axe sans violation | ✅ (captures `raf2-01` à `raf2-04`, axe 0 violation) |
| 6 | Mutants et non-régression | `python scripts/mutants/fin-raf2-editions-provisoires.py`, `pnpm run ci` | Tous tués ; tout passe | ✅ 14 / 14 ; CI locale verte (sauf `apps/api`, sans test trouvé dans le dossier de travail) |

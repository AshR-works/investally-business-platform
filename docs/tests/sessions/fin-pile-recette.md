# Fiche de test de session : pile de recette de la Finance

*2026-12-21 · branche `sprint/fin-pile-recette` · [recette](../../SPRINT-FIN-PILE-RECETTE.md) · décision D132 · [guide](../../GUIDE-PILE-DE-RECETTE-FINANCE.md)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Logique | `npx jest src/cli/recette` (dans `apps/finance-api`) | Arguments contrôlés, balance attendue lue, écarts au franc près, rapport CSV | ✅ 5 / 5 |
| 2 | Installation comme en production | `--seed=recette` sur un dossier neuf, plan complet du RAF | Société, exercice, 268 comptes, journaux, codes de taxe, contrôle conforme ; arrêt à la première erreur | ✅ (arrêt constaté sur un fichier de taxes refusé) |
| 3 | Idempotence | Relancer `--seed=recette` | Rien de recréé | ✅ |
| 4 | Chargement en brouillons | `recette charger` | 20 pièces ; second chargement refusé ; compte inconnu refusé | ✅ |
| 5 | Comparaison | `recette comparer` sans et avec `--brouillons`, puis `--mode=soldes` et un écart volontaire | Écarts sans les brouillons ; identique avec ; écart d'un franc signalé, code 2 | ✅ |
| 6 | Données hors du dépôt | Fichier pris dans le dépôt | Refusé | ✅ |
| 7 | Effacement | `reset` | Dossier de la pile supprimé | ✅ |
| 8 | Non-régression | `pnpm run ci` | Tout passe | ✅ types, architecture, mise en forme et ESLint verts ; tests verts dans tous les paquets (sauf `apps/api`, sans test trouvé dans le dossier de travail) ; intégration Finance complète 160 / 160 |

# Fiche de test de session : G-c (choix de la société et accueil Finance)

*2026-12-20 · branche `sprint/fin-gc-societe-et-accueil` · [recette](../../SPRINT-FIN-GC-RECETTE.md) · décisions D124 (G-9), D125, D129 · écran : [fiche 71](../interfaces/71-accueil-finance.md) (scénarios 14 à 20)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Compteurs de l'accueil | `node apps/finance-api/scripts/test-db.mjs --tests=accueil` | Mes brouillons (créés ou modifiés), pièces des autres à valider, validées exclues, par société | ✅ |
| 2 | Périmètre | Même commande | Société hors habilitation jamais montrée ; portée groupe : toutes, `groupe` vrai | ✅ |
| 3 | Droits | Même commande | Chaque chiffre derrière son droit ; huit rôles ; 401 ; 403 sans rôle Finance | ✅ |
| 4 | Intégrité | Même commande | Conforme, en défaut, sans contrôle récent, premier contrôle à venir | ✅ |
| 5 | Choix de la société et vue groupe | Pile jetable, `finance@` puis `saisie@` | Liste avec « Groupe Investally », choix gardé, « Choisissez une société » en vue groupe, pas de liste pour une seule société | ✅ (captures `gc-01` à `gc-06`, axe 0 violation) |
| 6 | Accueil et « Mon compte » | Même pile | « À faire », modules par rubrique, « À venir », aucun code d'étape ; droits dans « Mon compte » | ✅ |
| 7 | Mutants et non-régression | `python scripts/mutants/fin-gc-societe-et-accueil.py`, `pnpm run ci` | Tous tués ; tout passe | ✅ 17 / 17 ; types, architecture, mise en forme et ESLint verts ; tests verts dans tous les paquets (sauf `apps/api`, sans test trouvé dans le dossier de travail) |

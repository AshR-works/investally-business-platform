# Fiche de test de session : G-a (groupe Investally : rattachement et habilitations)

*2026-12-21 · branche `sprint/fin-ga-groupe-habilitations` · [recette](../../SPRINT-FIN-GA-RECETTE.md) · décisions D124, D126 · [ADR-0025](../../adr/0025-finance-groupe-de-societes.md) · aucun écran nouveau*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Garanties en base (G1, G2, H1 à H4) | `node apps/finance-api/scripts/test-db.mjs --tests=groupe-habilitations.integration` | Pas sa propre mère, un seul niveau, portée cohérente, une seule active, ni suppression ni modification hors retrait | ✅ |
| 2 | Sans habilitation | Même commande | Investally ouverte ; société rattachée introuvable (404) sur les 23 routes, refus audité ; absente de `GET /dossiers` | ✅ |
| 3 | Aucune route oubliée | Même commande | Les routes `:dossierId` servies par l'API sont exactement celles du balayage | ✅ |
| 4 | Habilitations SOCIETE, GROUPE, retrait | Même commande | Société désignée seule ; tout le groupe, y compris une société créée après ; retrait immédiat | ✅ |
| 5 | Contrôle d'intégrité | Même commande | Lancement, liste et alertes limités au périmètre | ✅ |
| 6 | Gestion des habilitations | Même commande | 403 pour les rôles Finance, 401 sans jeton ; accorder, lister, retirer avec audit ; 409, 404, 400 ; pas d'auto-habilitation ; compte de secours admis | ✅ |
| 7 | Mutants | `python scripts/mutants/fin-ga-groupe-habilitations.py` | 19 / 19 tués | ✅ après renforcement de deux tests (trois survivants au premier passage) |
| 8 | Non-régression | `pnpm run ci`, puis l'intégration Finance complète | Tout passe | ✅ Finance 129 en intégration ; sauf `apps/api` (aucun test trouvé dans ce dossier de travail), laissé à la CI GitHub |

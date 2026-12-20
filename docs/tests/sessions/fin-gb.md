# Fiche de test de session : G-b (sociétés du groupe : création, fiche d'identité, habilitations à l'écran)

*2026-12-20 · branche `sprint/fin-gb-societes-du-groupe` · [recette](../../SPRINT-FIN-GB-RECETTE.md) · décisions D124, D127 · [ADR-0025](../../adr/0025-finance-groupe-de-societes.md) · écran : [fiche 78](../interfaces/78-societes-du-groupe-finance.md)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Création et copie | `node apps/finance-api/scripts/test-db.mjs --tests=societes-groupe` | Identité nettoyée ; comptes (actifs et inactifs), journaux, codes de taxe et toutes leurs versions copiés avec les mêmes numéros, contreparties sur les comptes de la nouvelle société ; tolérance reprise ; premier exercice et ses douze périodes ; source intacte ; audit | ✅ |
| 2 | Refus à la création | Même commande | Mère rattachée 400, nom pris 409, dates incohérentes 400, sociétés inconnues 404, rien de créé | ✅ |
| 3 | Transaction | Même commande | Un refus de la base à la dernière étape n'a rien laissé : ni société, ni compte | ✅ |
| 4 | Fiche d'identité | Même commande | Audit champ par champ ; aucun audit sans changement ; nom pris 409 ; devise et rattachement refusés (400) | ✅ |
| 5 | Droits et périmètre | Même commande, et `--tests=groupe-habilitations` | Création et fiche : 403 pour les rôles Finance, 401 sans jeton ; liste et fiche selon le périmètre ; l'administrateur et le compte de secours voient tout le groupe ; routes `/societes/:dossierId` dans le balayage des routes | ✅ |
| 6 | Noms des personnes | `--tests=societes-groupe` | Nom affiché, recherche par nom ; service des comptes arrêté : liste sans noms, recherche 503 | ✅ |
| 7 | Écran | Pile jetable, compte de secours puis comptable | Création, fiche, habilitation, retrait ; la comptable habilitée ne voit qu'Investudy | ✅ (captures `gb-01` à `gb-10`) |
| 8 | Accessibilité | axe-core sur les huit états | Aucune violation | ✅ |
| 9 | Mutants | `python scripts/mutants/fin-gb-societes-du-groupe.py` | 21 / 21 tués | ✅ au premier passage |
| 10 | Non-régression | `pnpm run ci`, puis l'intégration Finance complète | Tout passe | ✅ Finance 137 en intégration ; sauf `apps/api` (aucun test trouvé dans ce dossier de travail), laissé à la CI GitHub |

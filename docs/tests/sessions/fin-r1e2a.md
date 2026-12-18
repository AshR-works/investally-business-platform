# Fiche de test de session : R1e-2a (taxe portée par les lignes d'écriture)

*2026-12-18 · branche `sprint/fin-r1e2-taxe-lignes` · [recette](../../SPRINT-FIN-R1E2A-RECETTE.md) · décisions D118, D120 · dette D231 (en partie)*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Règles de saisie | `npx jest src/modules/ecritures/domain` (dans `apps/finance-api`) | Version à la date, bornes comprises ; refus base, code, compte, code inactif, date sans taux ; contrepassation à version imposée ; anomalie à 19 252, pas à 19 249, 19 250 et 19 251 | ✅ |
| 2 | Gel à l'import | `npx jest src/modules/taxes/domain/difference-taxes` | Version jamais utilisée corrigible ; utilisée : taux refusé, fin au 31/12 et à la date de la dernière pièce permises, la veille refusée | ✅ |
| 3 | Saisie et validation | Intégration `taxe-lignes` (`node scripts/test-db.mjs`) | Taxe rendue (taux « 19,25 », montant attendu), audit `lignesDeTaxe`, VE-2026-000001, chaîne intacte ; version 2025 au 31/12/2025 | ✅ |
| 4 | Écart d'un franc | Même suite | 19 252 F : anomalie, 409 ; 19 251 F : validée | ✅ |
| 5 | Garanties T6, T7, T8 | Même suite, SQL direct et import | Chaque écriture interdite refusée avec son message ; aucun numéro attribué après un refus ; import refusé en entier, puis nouvelle loi acceptée | ✅ |
| 6 | Empreinte | Même suite | Pièce sans taxe : empreinte égale à l'ancienne formule ; base falsifiée : « contenu modifié » | ✅ |
| 7 | Contrepassation | Même suite | Version 2025 gardée en janvier 2026, date modifiable, base figée (400), validée, chaîne intacte | ✅ |
| 8 | Mutants | Retirer le contrôle du montant de T7 ; changer la tolérance en « ≥ 1 F » | Un test échoue dans chaque cas | ✅ 2/2 (manuels) |

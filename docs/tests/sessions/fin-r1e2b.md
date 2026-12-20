# Fiche de test de session : R1e-2b (saisie de la ligne de taxe à l'écran)

*2026-12-20 · branche `sprint/fin-r1e2b-saisie-taxe` · [recette](../../SPRINT-FIN-R1E2B-RECETTE.md) · décisions D118, D120 · dette D231 soldée · fiche d'écran [75](../interfaces/75-ecritures-finance.md), scénarios 17 à 21*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Calcul en entiers | `pnpm --filter @investally/finance-web test` | 19,25 % de 100 000 = 19 250 ; 123 457 → 23 765 ; taux illisibles refusés | ✅ |
| 2 | Lignes proposées | Même commande | Une ligne, ou deux pour une taxe pour compte ; refus : aucun taux, base, taxe nulle, compte fermé, pas de miroir | ✅ |
| 3 | Anomalies pendant la saisie | Même commande | 1 F accepté, 50 F signalé ; taux du code à la date prioritaire ; code sans taux signalé | ✅ |
| 4 | Droits et envoi | Même commande (lecture du source et corps envoyé) | Bouton derrière `finance.taxes.read`, absent d'une contrepassation ; seuls `codeTaxeId` et `base` envoyés | ✅ |
| 5 | Parcours à l'écran | Pile jetable, `comptable@` puis `finance@` (fiche 75, scénarios 17 à 21) | Ligne 443100 à 19 250 ; écart signalé ; TVAS sur deux lignes ; date sans taux ; validé VE-2026-000004, chaîne intacte | ✅ 2026-12-20 |
| 6 | Accessibilité | axe-core sur le panneau, la ligne ajoutée, l'écart signalé | Aucune violation | ✅ ; ☐ lecteur d'écran |
| 7 | Mutants | Retirer le contrôle de l'écart ; ligne miroir du même côté | Un test échoue dans chaque cas | ✅ 2/2 (manuels) |

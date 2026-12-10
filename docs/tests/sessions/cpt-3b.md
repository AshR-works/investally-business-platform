# Fiche de test de session : CPT-3b (application Administration)

*2026-12-10 · branche `sprint/cpt-3b-administration` · [recette](../../SPRINT-CPT-3B-RECETTE.md) · fiches d'écran [66](../interfaces/66-utilisateurs-administration.md), [67](../interfaces/67-droits-administration.md), [68](../interfaces/68-exports-administration.md), et [51](../interfaces/51-connexion-application-rh.md), [52](../interfaces/52-second-facteur-application-rh.md), [65](../interfaces/65-inactivite-application-rh.md) rejouées sur 3003.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Qualité | `pnpm run typecheck`, `pnpm arch`, Vitest de `apps/admin-web`, `apps/hr-web` et `apps/web` | Tout vert | ✅ types, architecture ; Vitest 14, 33 et 846 |
| 2 | Pile des plateformes | `node scripts/plateformes-local.mjs --seed=demo` | Administration prête sur 3003 en plus de la RH | ✅ |
| 3 | Connexion de l'administrateur | Administrateur local, second facteur | Cookie `inv_session_administration` ; menu Utilisateurs, Droits, Exports | ✅ audit |
| 4 | Compte métier refusé | `compte1@` sur 3003 | Refus neutre (401) | ✅ |
| 5 | Direction | `direction@` sur 3003 | Entre (droit `audit.log.read`), aucun écran ; `/admin/users` refusé | ✅ constaté ; point ouvert pour CPT-4 (D92) |
| 6 | Coupure par plateforme | Fiche 66, scénarios 2 à 4 | « Toutes les plateformes » par défaut ; une seule plateforme possible | ✅ fenêtre et choix (audit, tests) ; ⏸ effet sur une session RH ouverte à jouer à la main |
| 7 | Inactivité | Fiche 65 sur 3003 | Avertissement, Échap, échéance, « Session fermée » | ✅ audit |
| 8 | Accessibilité | `node scripts/a11y-audit-plateformes.mjs --application administration` | Aucune violation | ✅ 11 états, 0 violation (après correction de la matrice des droits) |
| 9 | Images | CI, tâche `images` | Images RH et Administration construites | À constater sur la PR |

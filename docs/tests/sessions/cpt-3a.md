# Fiche de test de session : CPT-3a (application RH sur les nouvelles API, avertissement d'inactivité)

*2026-12-10 · branche `sprint/cpt-3-applications-web` · [recette](../../SPRINT-CPT-3A-RECETTE.md) · fiches d'écran [51 à 64](../interfaces/) (pile des plateformes) et [65](../interfaces/65-inactivite-application-rh.md).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Qualité | `pnpm run typecheck`, `pnpm arch`, Vitest de `apps/hr-web` et `apps/web` | Tout vert | ✅ 33 et 846 |
| 2 | Pile des plateformes | `node scripts/plateformes-local.mjs --seed=demo` | Comptes, API RH et application RH prêtes ; 13 fiches liées ; relancée : rien n'est recréé | ✅ |
| 3 | Connexion par le service des comptes | Connexion RH puis second facteur | Cookie `inv_session_rh`, jeton `investally:rh` aux seuls droits RH ; RH refusée avant le second facteur | ✅ |
| 4 | Écrans RH par l'API RH | Personnel, organigramme, comptes à lier | Données de l'API RH ; noms des comptes liés ; aucune adresse e-mail des comptes | ✅ |
| 5 | Portée « Équipe » (LC-3) | `compte2@` sur Personnel | Sa seule fiche | ✅ |
| 6 | Avertissement | Fiche 65, scénarios 1 à 3 | Fenêtre, focus, annonce, Échap prolonge | ✅ navigateur et audit |
| 7 | Échéance | Fiche 65, scénario 4 | Retour à la connexion, « Session fermée », session fermée côté serveur | ✅ audit |
| 8 | Deux onglets | Fiche 65, scénarios 6 et 7 | Avertissement et prolongation partagés | ⏸ couvert par la logique (tests) ; à jouer à la main |
| 9 | Accessibilité | `node scripts/a11y-audit-plateformes.mjs --compte <compte sans second facteur>` | Aucune violation | ✅ 14 états, 0 violation (après correction du calendrier et du tableau commun) |
| 10 | Réglage d'essai hors poste local | Test `effectiveLimitMs` | Ignoré sur un autre hôte et hors de 3 à 180 | ✅ |
| 11 | Image de l'application RH | CI, tâche `images` | Construite | *Rectifié (CPT-3b) : l'étape manquait dans la CI ; ajoutée par CPT-3b* |

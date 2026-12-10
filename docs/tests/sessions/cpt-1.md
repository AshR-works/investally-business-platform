# Fiche de test de session : CPT-1 (service des comptes)

*2026-12-10 · branche `sprint/cpt-1-service-comptes` · [recette](../../SPRINT-CPT-1-RECETTE.md) · lot classé à risque réel (identité, droits, sessions).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm build:packages`, `pnpm comptes-api prisma:generate`, `pnpm run typecheck`, `pnpm arch` | Tout vert | ✅ (dossier de travail) |
| 2 | Unitaires | `pnpm comptes-api exec jest --testPathIgnorePatterns integration` ; `pnpm --filter @investally/acces test` | Tout vert | ✅ 457 et 44 |
| 3 | Intégration sur base jetable | `cd apps/comptes-api && node scripts/test-db.mjs` | Tout vert, base supprimée ensuite | ✅ 159 |
| 4 | Connexion par plateforme | `plateformes-http` : origine RH puis Administration | Deux sessions, cookies `inv_session_rh` et `inv_session_administration`, audience `investally:rh` sans droits `iam.user.*` | ✅ |
| 5 | Entrée refusée | Compte « Chargé de compte » vers l'Administration et la Finance | 401, corps identique à un mauvais mot de passe ; entrée RH acceptée | ✅ |
| 6 | Cookie croisé | Cookie RH présenté depuis l'origine Administration | 401 | ✅ |
| 7 | Jeton RH sur l'administration | SuperAdmin avec MFA, jeton RH, routes `/admin/*` | 403 et refus audités ; jeton Administration : 200 | ✅ |
| 8 | Révocation par plateforme | Administrateur : `{ "plateforme": "RH" }`, puis sans plateforme | Session RH seule coupée, puis l'autre ; deux traces d'audit distinctes ; plateforme inconnue : 400 | ✅ |
| 9 | Interface interne | Sans jeton, jeton inconnu, jeton de session, `X-Forwarded-For`, `X-Forwarded-Host`, chemin sous `/api` | 401, 401, 401, 404, 404, 404 | ✅ |
| 10 | État de session et comptes | Jeton de service valide | Session active puis inactive après déconnexion ; compte : nom, e-mail, statut seulement ; compte inconnu 404 ; limite > 50 : 400 | ✅ |
| 11 | Inactivité | Tests unitaires de la politique et du rafraîchissement | 3 h ; 1 h sur la Finance ; durée absolue inchangée | ✅ |
| 12 | Mutants | `py -3.12 -I -X utf8 scripts/mutants/cpt1-comptes.py` | Tous tués sauf les équivalents, aucun fichier modifié ensuite | ✅ 32/33 (P4 équivalent) |
| 13 | Postman | — | Non joué (dette D203) | ⏸ |
| 14 | Image du service | CI, tâche `images` | Image construite | À constater sur la PR |

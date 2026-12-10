# Fiche de test de session : CPT-2 (API RH séparée)

*2026-12-10 · branche `sprint/cpt-2-api-rh` · [recette](../../SPRINT-CPT-2-RECETTE.md) · lot classé à risque réel (identité, droits, isolation des pannes).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm build:packages`, `pnpm rh-api prisma:generate`, `pnpm run typecheck`, `pnpm arch` | Tout vert | ✅ (dossier de travail) |
| 2 | Unitaires | `pnpm rh-api exec jest --testPathIgnorePatterns integration` | Tout vert | ✅ 246 |
| 3 | Intégration sur base jetable | `cd apps/rh-api && node scripts/test-db.mjs` | Tout vert, base supprimée ensuite | ✅ 52 |
| 4 | Jeton d'une autre plateforme | Jetons CRM, Finance, Administration, Assets d'un compte RH à session active | 401 ; jeton RH : 200 | ✅ |
| 5 | Jeton falsifié | Autre clé, expiré, autre émetteur, illisible | 401 avec `WWW-Authenticate: Bearer error="invalid_token"` | ✅ |
| 6 | Second facteur | Jeton `pwd` seul | 403 `MFA_REQUIRED` | ✅ |
| 7 | Compte sans droit RH | Jeton sans droit `hr.*`, puis jeton portant des droits `iam.*` et `bd.*` | 403 sur toutes les routes, refus audités | ✅ |
| 8 | Révocation | Session révoquée dans le service des comptes ; horloge avancée de 30 s puis 61 s | Acceptée à 30 s, refusée à 61 s ; compte désactivé : idem | ✅ |
| 9 | Session étrangère | Session CRM, session d'un autre compte, session inconnue | 401 | ✅ |
| 10 | Service des comptes arrêté | `identite-http`, scénario « service arrêté » | RH lisible ; session vue révoquée refusée ; liaison d'un compte et comptes à lier : 503 ; reprise au redémarrage | ✅ |
| 11 | Équipe = organigramme (LC-3) | Responsable commercial, responsable RH de la fiche d'un chargé de compte | Voit ses collaborateurs directs, pas les indirects ni les autres ; l'équipe suit un changement de responsable | ✅ |
| 12 | Rôle × route | `identite-http`, 11 rôles × routes RH | 403 exactement sans la permission | ✅ |
| 13 | Configuration | `app-config.loader.spec` | Clé privée refusée ; production sans clé publique, origine https, adresse ou jeton de service : refus de démarrer | ✅ |
| 14 | Interface interne (service des comptes) | `plateformes-http` : `comptes/lot` et `comptes/assignables` | Inconnus omis, désactivés exclus, lot > 200 ou non UUID : 400 | ✅ |
| 15 | Mutants | `py -3.12 -I -X utf8 scripts/mutants/cpt2-api-rh.py` | Tous tués sauf les équivalents, aucun fichier modifié ensuite | ✅ 26/26 |
| 16 | Postman | — | Non joué (dette D203) | ⏸ |
| 17 | Image de l'API RH | CI, tâche `images` | Image construite | À constater sur la PR |

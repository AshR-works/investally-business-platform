# CPT-2 — API RH séparée : recette

*Branche `sprint/cpt-2-api-rh` · 2026-12-10 · décisions [D82, D88 (LC-1, LC-2, LC-3, LC-4), D191, D90](QUESTIONS-ET-DECISIONS.md) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-2.md).*

Troisième sous-lot du lot des comptes. La RH devient une API à part, avec sa base, qui ne détient **aucun secret d'identité** : elle vérifie les jetons émis par le service des comptes avec sa clé **publique**, demande l'état des sessions et lit les comptes par l'interface interne. Lot à risque réel : identité, droits, isolation des pannes.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`apps/rh-api`** (`@investally/rh-api`) | Copie du module `hr` de `apps/api` **sans les contrats ni les parcours** (D191 : `apps/hr-web` ne montre que l'annuaire, l'organigramme, les absences et les présences ; valeur par défaut D90), plus le module `audit` (journal propre). Base jetable `scripts/test-db.mjs` (port 54331), image `apps/rh-api/Dockerfile`, port 3011 en développement |
| **Base** | Schémas `hr` et `audit` seulement : journal d'audit **partitionné** dès la création et protégé contre la modification, puis les migrations RH reprises d'`apps/api` (employés, absences, présences, congés à 30 jours). Aucune clé vers un autre schéma |
| **Module `identite`** | Vérification ES256 avec la clé **publique** : émetteur `investally-comptes`, audience **unique** `investally:rh`, échéance, droits bien formés ; droits hors RH ignorés. Puis **état de la session** auprès du service des comptes, mémorisé **60 s** (LC-1 = C) : session active, du même compte, ouverte sur la RH. Gardes `Protected` (jeton → second facteur → permission), refus audités `ACCESS_DENIED` dans le journal de la RH. Même point d'entrée que l'ancien `iam` : le code RH n'a changé que son import |
| **Panne du service des comptes** (LC-1 C) | Session jamais vue : le jeton (15 min au plus) est accepté sur sa seule signature ; session vue révoquée : reste refusée ; lecture des fiches : sans le nom du compte lié ; liaison d'un compte et liste des comptes à lier : **503 `UNAVAILABLE`** (nouveau code du noyau), jamais « introuvable » |
| **Droits** (LC-2, LC-3) | Droits lus dans le jeton, plus aucune lecture de la base des comptes. Portée « Équipe » = **collaborateurs directs dans l'organigramme RH** pour tous les rôles : concerne `hr.employee.read` des rôles Responsable commercial et Responsable Investudy (avant : hiérarchie des comptes) ; la vue des écarts entre les deux hiérarchies (D58) disparaît |
| **Comptes** (LC-4) | `UserDirectory` par l'interface interne : deux lectures ajoutées au service des comptes, `GET /interne/v1/comptes/lot?ids=` (200 UUID au plus) et `GET /interne/v1/comptes/assignables` (actifs ou en attente, par nom, 2 000 au plus). L'e-mail renvoyé par l'interface n'est jamais repris par la RH |
| **Configuration** | `JWT_PUBLIC_KEY_PEM`, `ALLOWED_ORIGINS` (https), `COMPTES_INTERNE_URL` et `COMPTES_SERVICE_TOKEN` obligatoires en production ; **refus de démarrer si `JWT_PRIVATE_KEY_PEM` est fournie** (plan §5.3) ; ni clé du second facteur, ni e-mail, ni dossier de documents (PP-Q4) ; aucun cookie |
| **Outillage** | `pnpm arch` couvre `apps/rh-api` ; CI : génération Prisma, migrations et intégration de l'API RH sur sa propre base, image construite ; composition `deploy/plateformes/serveur-partage/rh` passée à la vraie image (jeton de service, plus de volume de documents) |

## Preuves (dossier de travail, 2026-12-10)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre |
| Architecture | `pnpm arch` : aucune violation |
| Tests unitaires de l'API RH | **246** réussis : 233 repris du module RH, 13 nouveaux (état des sessions, vérification des jetons, configuration) |
| Intégration de l'API RH (base jetable neuve) | **52** réussis, 4 suites : les trois suites RH reprises (personnel, absences, présences) et `identite-http` (13 tests) face à un faux service des comptes |
| Rôle × route | Pour chacun des **11 rôles** et chacune des routes RH : 403 exactement là où le jeton ne porte pas la permission, jamais 401 ni 500 ailleurs. Découverte des routes : toutes protégées par `hr.*` (santé exceptée), aucune route d'identité, de compte, de contrat ni de parcours |
| IDOR | Repris d'`apps/api` : fiche, absence ou présence hors portée = 404 ; plus, LC-3 : un collaborateur indirect, ou d'un autre responsable, n'est pas dans l'équipe ; un changement de responsable dans l'organigramme agit à la requête suivante |
| Essai « service des comptes arrêté » | `identite-http` : service arrêté, nouvelle session acceptée, annuaire, organigramme et fiche lisibles, session révoquée toujours refusée, liaison 503, retour à la normale au redémarrage |
| Révocation | Refusée après 61 s (horloge avancée), acceptée à 30 s ; un seul appel au service des comptes pour deux requêtes |
| Service des comptes | 457 tests unitaires et **160** d'intégration (dont les deux nouvelles lectures internes) |
| **Mutants** | `scripts/mutants/cpt2-api-rh.py` : **26 sur 26 tués** du premier coup (jeton : 9 ; état de session : 8 ; droits et équipe : 5 ; comptes par l'interface interne : 4). J2 montre que le second contrôle d'audience n'est pas redondant : jose accepte un jeton à plusieurs audiences qui contient la RH. Les fichiers sont restaurés après chaque mutant |
| Installation figée | `pnpm install --frozen-lockfile` à jour |

## Limites et écarts
- **`apps/hr-web` parle toujours à `apps/api`** : son branchement sur l'API RH et le service des comptes est l'objet de CPT-3. L'API RH n'est donc pas encore exercée par une interface.
- **Deux implémentations du module RH** (dette D206) : `apps/api` garde la sienne (contrats et parcours compris) jusqu'à la bascule.
- **Postman non produit** (dette D203 élargie) : mêmes raisons que pour CPT-1.
- **Image non construite localement** (Docker absent du poste) : la CI la construit (tâche `images`).
- **Pas de registre anti-IDOR** propre à l'API RH (dette D207) : les tests d'IDOR repris le couvrent route par route.
- Les **valeurs par défaut D90** sont à confirmer.

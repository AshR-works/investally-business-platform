# CPT-1 — service des comptes : recette

*Branche `sprint/cpt-1-service-comptes` · 2026-12-10 · décisions [D82, D86 (IW-3, IW-4), D87, D88 (LC-1, LC-2, LC-4, LC-6), D89](QUESTIONS-ET-DECISIONS.md) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-1.md).*

Deuxième sous-lot du lot des comptes. Le service des comptes devient une application à part, avec sa base. Il ouvre **une session par plateforme** et émet des jetons qui portent les droits de la plateforme visée. Lot à risque réel : identité, droits, sessions.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`apps/comptes-api`** (`@investally/comptes-api`) | Copie des modules `iam`, `audit` et `notifications` de `apps/api` (LC-6 : l'ancienne API reste entière, dette D202), avec sa configuration, ses outils en ligne de commande (`seed-core`, `create-admin`, `demo:users`), sa base jetable (`scripts/test-db.mjs`, port 54330) et son image (`apps/comptes-api/Dockerfile`). Retirés : la publication par domaine (`RELEASED_DOMAINS`) et le stockage de documents |
| **Base** | Schémas `audit` et `iam` seulement. Migration initiale avec le journal d'audit **partitionné** dès la création, protégé contre la modification. Seconde migration : type `Plateforme` et colonne `user_sessions.plateforme` (obligatoire, indexée avec le compte) |
| **Plateformes** (`packages/acces/src/plateformes.ts`) | Rattachement de chaque permission à une plateforme, ou transverse (`iam.session.*`) ; droits d'un compte sur une plateforme ; règle d'entrée ; audience des jetons (`investally:<plateforme>`) |
| **Session par plateforme** (D82) | Plateforme déduite de l'origine (`PLATFORM_ORIGINS`) ; refus neutre d'un compte sans droit propre ; cookie `inv_session_<plateforme>` ; rafraîchissement refusé depuis une autre plateforme ; droits relus à chaque rafraîchissement (accès retiré : session révoquée) |
| **Jeton ciblé** (LC-2) | Émetteur `investally-comptes`, audience de la plateforme, claim `droits` (permission → portée). Vérification : audience connue et unique, droits bien formés, session de la même plateforme |
| **Droits par plateforme** | Le garde de permission vérifie d'abord la plateforme (refus audité) ; les routes `/admin/*` exigent un jeton Administration (`@PlateformeRequise`) ; le profil ne renvoie que les droits de la plateforme de la session |
| **Inactivité** (IW-3) | 3 h partout, 1 h sur la Finance ; durées absolues inchangées (7 jours ; 12 h pour les rôles privilégiés) |
| **Révocation** (IW-4) | `POST /admin/users/:id/sessions/revoke` avec `{ "plateforme": "RH" }` facultatif : une plateforme ou toutes ; audit `platform_sessions_revoked` ou `all_sessions_revoked` |
| **Interface interne** (LC-1, LC-4) | `GET /interne/v1/sessions/:id` (état : actif, compte, plateforme), `GET /interne/v1/comptes?recherche=` et `GET /interne/v1/comptes/:id` (nom, e-mail, statut). Jeton de service par empreinte (`SERVICE_TOKENS`) ; 404 si la requête est relayée par l'aiguilleur ; hors Swagger ; `no-store` |
| **E-mails** | Fournisseur `microsoft365` (repris), obligatoire en production ; la composition l'exige déjà (PP-Q6 ouverte) |
| **Outillage** | `pnpm arch` couvre `apps/comptes-api` (mêmes règles que l'API) ; CI : génération Prisma, migrations et intégration du service des comptes sur sa propre base, image construite ; composition `deploy/plateformes/serveur-partage/comptes` passée à la nouvelle image (`PLATFORM_ORIGINS`, `SERVICE_TOKENS`, plus de volume de documents) |

## Preuves (dossier de travail, 2026-12-10)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre (paquets, deux API, applications web) |
| Architecture | `pnpm arch` : aucune violation (1 537 modules) |
| Tests unitaires du service | **457** réussis (dont 12 sur les plateformes et l'interface interne, 7 sur `PLATFORM_ORIGINS` et `SERVICE_TOKENS`, et ceux de la politique de session, du jeton et des routes internes) |
| Paquet `acces` | **44** réussis (6 nouveaux : plateformes) |
| Ancienne API (`apps/api`) | **1 533** tests unitaires réussis, comme avant : le paquet `acces` modifié ne la change pas |
| Intégration (base jetable neuve) | **159 réussis** : 11 suites, dont `plateformes-http` (8 tests) et un bloc « plateforme » de `rbac-http` |
| Rôle × route | `rbac-http` : chaque route protégée, pour chaque rôle, d'après la matrice du code ; plus, pour chaque rôle qui entre dans l'Administration, **toutes les routes `/admin/*` refusent son jeton RH (403)** |
| IDOR | Compte, session ou cible inconnus : 404 (administration, révocation, interface interne) ; la session d'un autre compte n'est jamais touchée (tests repris d'`apps/api`) |
| **Mutants** | `scripts/mutants/cpt1-comptes.py` : **32 sur 33 tués** (plateforme du jeton : 18 ; révocation par plateforme : 3 ; durée d'inactivité : 5 ; jeton de service : 7). Seul survivant, P4 (audience retirée des options de vérification), est **équivalent** : une audience inconnue est refusée ensuite par `plateformeDeAudience` (défense en profondeur). Le premier passage a laissé 4 survivants : trois tests ont été ajoutés (permissions transverses dans le jeton, session Finance à 1 h, configuration des jetons de service) |
| Installation figée | `pnpm install --frozen-lockfile` à jour |

## Limites et écarts
- **Postman non produit** pour le service des comptes (dette D203) : le générateur ne lit que l'API du CRM, et Newman n'est pas installé (installation sur ton accord). Les mêmes parcours sont joués par les tests d'intégration HTTP.
- **Pas encore de consommateur** de l'interface interne ni du cache de 60 s : ils arrivent avec l'API RH (CPT-2, dette D205). Le `apps/hr-web` actuel parle toujours à `apps/api`.
- **Image non construite localement** (Docker absent du poste) : la CI la construit (tâche `images`).
- **Aucun envoi d'e-mail réel** éprouvé (application Microsoft 365 à créer, PP-Q6).
- Les préfixes `finance.*` et `assets.*` sont rattachés à leurs plateformes sans aucune permission au catalogue : personne n'entre encore dans la Finance ni dans les Assets.
- Les **valeurs par défaut D89** (rattachement des permissions, refus neutre, routes d'administration réservées au jeton Administration…) sont à confirmer.
- Rotation des jetons de service non outillée (dette D204).

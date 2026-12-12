# R1a-1 — Squelette de la plateforme Finance : recette

*Branche `sprint/fin-r1a-squelette` · 2026-12-12 · décisions [D96 à D100](QUESTIONS-ET-DECISIONS.md) · [architecture (ADR-0024)](adr/0024-plateforme-finance.md) · [plan de releases](cadrages/finance/FINANCE-08-PLAN-DE-RELEASES.md) · [fiche de session](tests/sessions/fin-r1a1.md) · [fiche d'écran](tests/interfaces/71-accueil-finance.md).*

Premier code de la plateforme Finance, démarré avant les pièces P1 à P4 du RAF (D100, option B). Il ne contient **aucune règle comptable** : il pose l'application, sa base, son journal d'audit, la vérification des jetons émis par le service des comptes et les huit rôles de D98. Lot à risque réel (identité, droits), traité comme CPT-2.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`apps/finance-api`** (`@investally/finance-api`, port 3014) | Construite sur le modèle de `apps/rh-api`, sans rien de la RH : modules `platform`, `audit`, `identite` et `espace`. Base à elle (schéma `audit` seul) : journal **partitionné** et protégé contre la modification et la suppression dès la première migration. Aucune clé privée, aucun second facteur, aucun e-mail |
| **Vérification des jetons** | ES256 avec la clé **publique** : émetteur `investally-comptes`, audience **unique** `investally:finance`, échéance, droits bien formés ; droits d'une autre plateforme ignorés. Puis état de la session auprès du service des comptes, mémorisé 60 s (LC-1 C) : session d'une **autre plateforme**, d'un autre compte, révoquée ou compte désactivé : 401. Second facteur exigé (`amr` avec `otp`). Refus audités (`ACCESS_DENIED`, module `finance`) |
| **Une route** | `GET /api/v1/espace` (droit `finance.workspace.read`) : identifiant de la personne et ses droits Finance, sans e-mail |
| **`apps/finance-web`** (port 3004) | Écrans de connexion communs (`packages/ui`), accueil « Votre accès » (rôles et droits lisibles) et « Ce qui arrive » (étapes R1 à R5, sans date). Déconnexion après **1 heure** sans activité, comme le service des comptes (`FINANCE_IDLE_MS`). Mêmes en-têtes de sécurité que le CRM |
| **Rôles** (`@investally/acces`) | Huit rôles `FIN_*` (D98) avec second facteur obligatoire. Un seul droit métier, `finance.workspace.read` (D100) ; chacun ouvre la plateforme Finance et **elle seule**. Le Super administrateur n'a aucun droit `finance.*`. L'Administration et le CRM les affichent dans une famille « Plateforme Finance » |
| **Comptes de démonstration** | `finance@` reçoit Responsable financier et Signataire ; nouveaux comptes `comptable@`, `controle@`, `saisie@`, `demandeur@` (avec Consultation) et `approbateur@` : les huit rôles sont couverts |
| **Outillage** | `pnpm arch` couvre les deux applications ; CI : génération Prisma, migrations et intégration de l'API Finance sur sa propre base, deux images construites ; pile locale `scripts/plateformes-local.mjs` (API Finance, application Finance, jeton de service) ; composition `deploy/plateformes/serveur-finance/finance` passée aux vraies variables (migration, jeton de service, sonde de santé) |

## Preuves (dossier de travail, 2026-12-11 et 2026-12-12)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre (dans `pnpm run ci`) |
| Architecture | `pnpm arch` : aucune violation (988 modules, 4 715 dépendances) |
| Catalogue des rôles (`packages/acces`) | **55** tests réussis, dont trois nouveaux (huit rôles avec second facteur ; chacun n'ouvre que la Finance ; seuls eux détiennent `finance.*`) |
| API Finance, unitaires | **30** réussis |
| API Finance, intégration (base jetable neuve, port 54332) | **14** réussis : 200 sans e-mail ; 401 sans jeton, avec un jeton d'une autre plateforme, une autre clé, un jeton expiré ; `MFA_REQUIRED` ; 403 audité sans droit ; droits étrangers ignorés ; cache de 60 s ; compte désactivé ; session d'une autre plateforme ou d'un autre compte ; service des comptes arrêté ; toutes les routes gardées par `finance.*` ; rôle × route (seuls les huit rôles Finance entrent) ; journal en ajout seul |
| Application Finance | **8** tests réussis (menu, aucune autre plateforme, droits lisibles, étapes, inactivité égale à celle du service des comptes, en-têtes identiques au CRM, réécritures) |
| Service des comptes | **493** tests unitaires réussis ; intégration : les suites rôle × route et exports rejouées après correction (**49** réussis) |
| API RH, application d'origine, applications web | RH : 249 unitaires ; application d'origine : 1 532 unitaires ; Administration 26, RH web 33, CRM web 846 (dont le test exhaustif des combinaisons de rôles, voir écarts) |
| **Mutants** | `scripts/mutants/r1a1-finance-squelette.py` : **25 sur 25 tués** du premier coup (jeton : 9 ; état de session : 7 ; droits et audit : 4 ; route : 1 ; catalogue des rôles : 4), aucun fichier modifié ensuite |
| Installation figée | `pnpm install --frozen-lockfile --offline` à jour |

## Corrections faites pendant la recette
- **Comptes Finance seuls dans les tests du service des comptes** : l'aide de test connectait tout compte métier à la RH ; un compte qui n'a que des rôles Finance est (à juste titre) refusé par la RH. Il se connecte désormais à la Finance.
- **Test exhaustif des combinaisons de rôles du CRM** (`apps/web/test/s38.test.ts`) : 22 rôles donnent 4 millions de combinaisons, le test ne finissait plus. Il couvre maintenant toutes les combinaisons des 14 rôles hors Finance, puis toutes celles des 8 rôles Finance ajoutées à un rôle métier.
- **Comptes de démonstration** : les huit rôles Finance sont couverts dans le service des comptes ; l'application d'origine n'en crée pas (ils n'y ouvrent rien).

## Limites et écarts
- **Aucun écran comptable** : c'est le périmètre de D100. R1a-2 (schéma comptable et garanties en base) suit ; l'import du plan, les codes de taxe, les journaux et la recette avec le RAF attendent les pièces P1 à P4.
- **Un seul droit pour huit rôles** (dette D218) : la séparation des tâches arrive avec les modules.
- **Le CRM actuel connaît les rôles Finance** (dette D217), comme pour les rôles d'administration (D212).
- **Quatrième copie** des styles et en-têtes (dette D219).
- **Non joué dans un navigateur** ni audité (axe) : le script d'audit des plateformes ne connaît pas encore l'application Finance ; la fiche d'écran 71 reste à jouer.
- **Images non construites localement** (Docker absent, D95) : la CI les construit. Lien entre le service des comptes (serveur partagé) et le serveur Finance non défini (D87, PP-Q5).
- **Postman non produit** (dette D203).

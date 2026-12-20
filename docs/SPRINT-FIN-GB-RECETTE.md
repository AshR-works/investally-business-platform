# G-b — Sociétés du groupe : création, fiche d'identité, habilitations à l'écran : recette

*Branche `sprint/fin-gb-societes-du-groupe` · 2026-12-20 · décisions D124 (groupe Investally, G-4, G-5), D127 (valeurs par défaut) · [ADR-0025](adr/0025-finance-groupe-de-societes.md) · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-MULTI-SOCIETES-ET-ACCUEILS.md) · lot précédent : [G-a](SPRINT-FIN-GA-RECETTE.md)*

Deuxième des trois lots du groupe Investally. G-a a posé le rattachement et les habilitations, vérifiés côté serveur. G-b permet de **créer une société rattachée** avec une copie du paramétrage d'une société du groupe et son premier exercice, de tenir sa **fiche d'identité**, et de gérer les **habilitations à l'écran**, avec le nom des personnes. Le choix de la société dans l'en-tête et le nouvel accueil viennent avec G-c.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Base** (migration `20261222000000_gb_societes_identite`) | Fiche d'identité sur `dossier` : sigle, forme juridique, activité, régime fiscal, en plus de la raison sociale, du NIU et du RCCM. Raison sociale non vide, garantie en base. Rien d'autre ne change : la longueur des comptes et la devise restent figées par la garde existante. |
| **Création d'une société** (`POST /societes`) | Rattachée à une tête de groupe (Investally). Copie, **dans une seule transaction**, de tous les comptes de la société source (actifs ou non, mêmes numéros), de ses journaux (contreparties reportées sur les comptes de la nouvelle société), de ses codes de taxe avec toutes leurs versions datées, et de sa tolérance de taxe. Source par défaut : la société mère ; une autre société du groupe peut être choisie. Ouverture du premier exercice (G-5) : par défaut les dates de l'exercice en cours de la source ; la base crée les douze périodes. Audit de la création avec le résumé de la copie. Refus : mère elle-même rattachée (400), raison sociale déjà prise dans le groupe (409, sans casse ni accents), dates incohérentes (400), société inconnue (404). |
| **Fiche d'identité** (`GET /societes`, `GET /societes/:dossierId`, `PUT /societes/:dossierId/identite`) | Liste et fiche lisibles par toute personne de la Finance, pour les sociétés de son périmètre (la garde de G-a s'applique à `/societes/:dossierId`). Modification réservée à `finance.companies.manage`, **auditée champ par champ** ; sans changement, pas d'audit ; la devise et le rattachement ne passent pas par la fiche (400). |
| **Périmètre de qui gère les sociétés** | Le droit `finance.companies.manage` (administrateur des comptes, compte de secours) ouvre **tout le groupe** sans habilitation (D127) : sans cela, l'administrateur ne verrait pas la société qu'il vient de créer. |
| **Noms des personnes** (soldant la dette D233) | `GET /habilitations` renvoie le nom de chaque personne, lu au service des comptes par son interface interne ; `GET /habilitations/personnes?recherche=` cherche une personne par nom ou e-mail. Service des comptes injoignable : liste sans les noms (`nomsDisponibles: false`), recherche 503. |
| **Écran « Sociétés du groupe »** (`/societes` de l'application Finance) | Réservé à `finance.companies.manage`, entrée de menu après « Codes de taxe ». Liste des sociétés (raison sociale et sigle, rattachement, forme juridique, NIU, bouton « Fiche ») ; fenêtre « Nouvelle société du groupe » (fiche, société copiée, premier exercice) ; fenêtre de la fiche ; liste des habilitations avec le nom des personnes, habilitations retirées sur demande ; fenêtre « Nouvelle habilitation » (recherche d'une personne, portée, société) ; retrait confirmé par la fenêtre commune. Composants communs seulement. |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **137 / 137** dont 7 nouveaux (`societes-groupe.integration.spec.ts`) et 1 de plus dans G-a (qui gère les sociétés voit tout le groupe). Le balayage des routes de G-a inclut `GET /societes/:dossierId` et `PUT /societes/:dossierId/identite`. |
| Unitaires | `finance-api` **193** (186 avant) : fiche d'identité, différences auditées, comparaison des noms, premier exercice, règle du périmètre. `finance-web` **64** (58 avant) : contrôles de l'écran, libellés, entrée de menu. |
| Mutants | Script versionné `scripts/mutants/fin-gb-societes-du-groupe.py` : **21 / 21 tués** au premier passage : copie (contreparties, versions de taxe, comptes inactifs, tolérance), premier exercice, refus de création, garantie en base, droits, fiche (audit, nom pris, différences), périmètre de qui gère les sociétés, liste filtrée, noms des personnes, menu et contrôle de l'écran. Le mutant P2 de G-a a été réécrit pour suivre la nouvelle règle du périmètre. |
| Navigateur (pile jetable, ports décalés, plan et codes de taxe fictifs) | Création d'« Investudy SARL » par l'administrateur des comptes : « 16 comptes, 5 journaux et 5 codes de taxe copiés, premier exercice ouvert » ; habilitation de la comptable sur Investudy avec son nom affiché ; parcours rejoué par script avec le compte de secours (création, refus, fiche, habilitation, retrait, habilitations retirées), puis la comptable : elle ne voit qu'Investudy SARL et ses 16 comptes, sans le menu « Sociétés du groupe ». Dix captures hors du dépôt (`C:\investally\captures\2026-12-20-finance-gb\`). |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) : **aucune violation** sur les huit états (liste, nouvelle société, refus, société créée, fiche, nouvelle habilitation, confirmation du retrait, habilitations retirées). Lecteur d'écran non joué. |
| Qualité et non-régression | Types, architecture (aucune violation), Prettier et ESLint propres. Tests unitaires : finance-api 193, comptes-api 496, rh-api 249, crm-web 864, hr-web 47, admin-web 26, finance-web 64, acces 58. `apps/api` n'a pas été joué en local (Jest n'y trouve aucun test dans un dossier de travail sous `.claude`) : laissé à la CI GitHub, comme les intégrations hors Finance. |

## Défauts trouvés et corrigés pendant la recette
- Le texte d'aide des champs (NIU, RCCM…) entrait dans leur nom lu par un lecteur d'écran : il est sorti du libellé et relié par `aria-describedby`.
- Les boutons radio s'affichaient au-dessus de leur texte (le style commun ne règle que les cases à cocher) : alignés comme dans les écrans RH.
- Le bouton « Rechercher » était dans le libellé du champ de recherche : il en est sorti.
- Les boutons de la dernière colonne des deux tableaux étaient tronqués : largeur minimale, comme la colonne « Détail » des codes de taxe.
- Le retrait d'une habilitation utilisait une fenêtre propre : il passe par la fenêtre de confirmation commune (`ConfirmDialog`).
- Le test de G-a donnait l'administrateur des comptes aux rôles « sans habilitation » : avec D127, il voit tout le groupe ; le test emploie les rôles Finance seuls et vérifie à part que l'administrateur et le compte de secours voient tout.

## Limites
- **Valeurs D127** à confirmer (direction produit, RAF).
- **Investudy n'est pas créée** : il faut son identité, la confirmation de sa nature juridique et, pour le retrait des comptes propres à la société de bourse, leur liste (dette D236). Tant que cette liste manque, la copie est complète.
- **Le choix de la société** dans les écrans comptables reste la liste déroulante existante (plan de comptes) ; l'en-tête et le nouvel accueil viennent avec G-c.
- **La société n'est pas encore systématique dans le détail de l'audit** (dette D234).
- **Ni suppression ni archivage** d'une société ; une création ne s'annule pas.
- **Lecteur d'écran non joué** (fiche 78, scénario 12).

## Reconstruction
Appliquer la migration (`prisma migrate deploy`), puis recompiler l'API Finance et l'application Finance. Aucune donnée existante ne change.

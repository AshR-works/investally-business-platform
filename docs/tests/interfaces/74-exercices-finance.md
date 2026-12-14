# Fiche de test — Dossier et exercices de l'application Finance

| | |
|---|---|
| **Route** | `/exercices` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id`, `GET` et `POST /api/v1/dossiers/:id/exercices` |
| **Livrée par** | R1b-2 (D101, D108, D109) |
| **Accès** | Session **Finance** avec second facteur ; lecture `finance.fiscalyear.read` (huit rôles), ouverture `finance.fiscalyear.open` (responsable financier) : valeurs par défaut à confirmer |
| **Rôles de test** | `finance@` (responsable financier), `comptable@` (comptable), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve : `node scripts/plateformes-local.mjs --seed=demo`. Le dossier de démonstration naît avec l'exercice de l'année en cours ([guide](../../TESTER-EN-LOCAL.md)).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `comptable@`. | Menu « Accueil », « Dossier et exercices », « Plan de comptes » | ☐ | |
| 2 | **Identité du dossier** | Ouvrir « Dossier et exercices ». | « Investally (démonstration) » ; CM · CEMAC ; XAF ; 6 chiffres ; identifiant fiscal et RCCM « non renseigné » | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 3 | **Exercice et périodes** | Même page. | Exercice du 01/01 au 31/12 de l'année, « Ouvert », douze périodes de janvier à décembre, toutes « Ouverte » | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 4 | **Sans droit d'ouvrir** | Même page avec `comptable@`. | Aucun bouton d'ouverture, ni de clôture | ☐ (API : ✔ 403) | |
| 5 | **Ouvrir l'exercice suivant** | Avec `finance@`, « Ouvrir l'exercice suivant ». | Début imposé (1er janvier suivant, non modifiable), fin proposée au 31 décembre ; après validation, message « Exercice … ouvert, avec 12 périodes » et nouvel exercice en tête | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 6 | **Deux exercices ouverts** | Après le scénario 5. | Le bouton est remplacé par « Deux exercices sont ouverts : il faudra clôturer le plus ancien… » | ☐ (API : ✔ 409) | |
| 7 | **Fin avant le début** | Avec un dossier à un seul exercice, saisir une fin antérieure au début. | Message d'erreur dans la fenêtre ; rien n'est créé | ☐ (tests : ✔) | |
| 8 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance | ☐ | |

## Accessibilité
- ☐ Clavier : bouton d'ouverture, champs de date et boutons de la fenêtre atteignables ; Échap ferme la fenêtre.
- ☐ Lecteur d'écran : message de réussite annoncé (`role="status"`), erreur annoncée (`role="alert"`), liste des périodes nommée ; l'état « Ouvert » n'est pas porté par la seule couleur.
- ☐ Audit automatisé : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, bloc « dossier et exercices » : dates, début imposé, deux ouverts au plus, bouton derrière son droit, aucune clôture.
- `apps/finance-api/test/exercices.integration.spec.ts` : routes, règles, audit, droits.
- `apps/finance-api/src/modules/exercices/**/*.spec.ts` : règle d'ouverture, garde de la base.

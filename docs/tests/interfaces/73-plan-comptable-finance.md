# Fiche de test — Plan de comptes de l'application Finance

| | |
|---|---|
| **Route** | `/plan-comptable` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers` et `GET /api/v1/dossiers/:id/comptes` |
| **Livrée par** | R1b-1 (D109, plan de comptes provisoire) |
| **Accès** | Session de la plateforme **Finance** avec second facteur ; `finance.accounts.read` (les huit rôles `FIN_*`, valeur par défaut à confirmer, et les administrateurs des comptes) ; `finance.accounts.create` pour « Nouveau compte » (administrateur des comptes et compte de secours, D116) |
| **Rôles de test** | `saisie@` (Saisie), `comptable@` (Comptable), `admin2@` (Administrateur des comptes), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`, avec le plan reçu le 11 décembre, numéros complétés à six chiffres (D110), enregistré en CSV dans `plan-de-comptes.csv` du dossier de la pile ([guide](../../TESTER-EN-LOCAL.md)). La pile annonce « Plan de comptes provisoire importé : 210 créé(s) » au premier démarrage, puis « 210 inchangé(s) ».

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `saisie@`. | Menu « Accueil » et « Plan de comptes » | ☐ | |
| 2 | **Plan validé** | Ouvrir « Plan de comptes ». | Aucun avertissement « provisoire » : le plan du RAF est le plan de référence (D116) | ☐ (tests : ✔) | |
| 3 | **Liste complète** | Même page. | En-tête « Investally (démonstration) · comptes à 6 chiffres · XAF » ; « 210 comptes », triés par numéro ; colonnes Numéro, Libellé, Collectif, Lettrable, État | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 4 | **Filtre par classe** | Cliquer « 6 Charges ». | 53 comptes, tous commençant par 6 ; « Toutes » rend les 210 | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 5 | **Recherche** | Saisir « fournisseur », puis « 52 ». | 5 comptes dont 401000 ; puis les comptes dont le numéro commence par 52 | ☐ (API : ✔ pour « fournisseur ») | 2026-12-14, équipe technique (API seule) |
| 6 | **Aucun résultat** | Saisir « zzz ». | « Aucun compte ne correspond à ces critères. » | ☐ | |
| 7 | **Lecture seule pour les rôles Finance** | Avec `saisie@` ou `comptable@`, parcourir l'écran. | Aucun bouton « Nouveau compte », ni pour modifier ou supprimer un compte | ☐ (tests : ✔) | |
| 8 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance ; l'API répond 401 sans jeton, 403 à un compte sans le droit | ☐ (API : ✔ 401) | |
| 10 | **Menu de l'administrateur des comptes** | Se connecter à la Finance avec `admin2@`. | Menu « Accueil » et « Plan de comptes » seulement : ni écritures, ni éditions, ni dossier | ☐ (API : ✔) | |
| 11 | **Créer un compte** | Avec `admin2@`, « Nouveau compte » : 571100, « Caisse succursale », lettrable. | Fenêtre fermée, message « Compte 571100 « Caisse succursale » créé. », le compte apparaît dans la liste, actif ; une ligne d'audit « Compte » créée | ☐ (API : ✔) | 2026-12-15, équipe technique (API seule) |
| 12 | **Refus à la création** | Même fenêtre : 57110, puis 071100, puis 521000 (existant), puis libellé vide. | Message sans envoi pour les trois premiers cas de format ; « Le compte 521000 existe déjà dans ce dossier. » ; « Le libellé est obligatoire. » ; rien n'est créé | ☐ (API : ✔) | 2026-12-15, équipe technique (API seule) |
| 13 | **Création par le RAF** (D128) | Avec `finance@`, « Nouveau compte » : 571300, « Caisse annexe ». Avec `comptable@` : pas de bouton. | Compte créé et audité comme pour `admin2@` ; aucun bouton pour les autres rôles Finance (API 403, intégration ✔) | ☐ | |
| 9 | **Pile sans plan** | Pile neuve sans `plan-de-comptes.csv`. | La pile l'annonce et démarre ; l'écran indique « le plan n'a pas encore été importé » | ☐ | |

## Accessibilité
- ☐ Clavier : filtres de classe (boutons à bascule), recherche, choix du dossier et tableau atteignables ; le nombre de comptes est annoncé (`aria-live`).
- ☐ L'état « Actif » n'est pas porté par la seule couleur (badge avec texte) ; la fenêtre « Nouveau compte » garde le focus, se ferme avec Échap, et la création est annoncée (`role="status"`).
- ☐ Audit automatisé : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, bloc « plan de comptes » : adresse et filtres, classes, plus d'avertissement provisoire, bouton derrière `finance.accounts.create`, contrôle avant l'envoi, droits lisibles ; menu derrière `finance.accounts.read`.
- `apps/finance-api/test/plan-comptable.integration.spec.ts` : import (tout ou rien, sans suppression, audit) et routes (huit rôles, filtres, 401, 403, 404, 400) ; création (D116) : 201 et audit, compte de secours, 403 pour les huit rôles Finance, 401, 404, 400 et doublon.
- `apps/finance-api/src/modules/plan-comptable/domain/nouveau-compte.spec.ts` : règles d'un nouveau compte ; `packages/acces/src/*.spec.ts` : droit réservé aux administrateurs des comptes.
- `apps/finance-api/src/modules/plan-comptable/domain/*.spec.ts` et `src/cli/plan-comptable.logic.spec.ts` : lecture du CSV, différence, commandes.

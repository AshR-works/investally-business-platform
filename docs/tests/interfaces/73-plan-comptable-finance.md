# Fiche de test — Plan de comptes de l'application Finance

| | |
|---|---|
| **Route** | `/plan-comptable` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers` et `GET /api/v1/dossiers/:id/comptes` |
| **Livrée par** | R1b-1 (D109, plan de comptes provisoire) |
| **Accès** | Session de la plateforme **Finance** avec second facteur ; `finance.accounts.read` (les huit rôles `FIN_*`, valeur par défaut à confirmer) |
| **Rôles de test** | `saisie@` (Saisie), `comptable@` (Comptable), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`, avec le plan reçu le 11 décembre, numéros complétés à six chiffres (D110), enregistré en CSV dans `plan-de-comptes.csv` du dossier de la pile ([guide](../../TESTER-EN-LOCAL.md)). La pile annonce « Plan de comptes provisoire importé : 210 créé(s) » au premier démarrage, puis « 210 inchangé(s) ».

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `saisie@`. | Menu « Accueil » et « Plan de comptes » | ☐ | |
| 2 | **Avertissement provisoire** | Ouvrir « Plan de comptes ». | Encadré permanent : plan provisoire, non complété par le RAF ni validé par l'expert-comptable, numéros et libellés susceptibles de changer | ☐ | |
| 3 | **Liste complète** | Même page. | En-tête « Investally (démonstration) · comptes à 6 chiffres · XAF » ; « 210 comptes », triés par numéro ; colonnes Numéro, Libellé, Collectif, Lettrable, État | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 4 | **Filtre par classe** | Cliquer « 6 Charges ». | 53 comptes, tous commençant par 6 ; « Toutes » rend les 210 | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 5 | **Recherche** | Saisir « fournisseur », puis « 52 ». | 5 comptes dont 401000 ; puis les comptes dont le numéro commence par 52 | ☐ (API : ✔ pour « fournisseur ») | 2026-12-14, équipe technique (API seule) |
| 6 | **Aucun résultat** | Saisir « zzz ». | « Aucun compte ne correspond à ces critères. » | ☐ | |
| 7 | **Lecture seule** | Parcourir l'écran. | Aucun bouton pour créer, modifier ou supprimer un compte | ☐ (tests : ✔) | |
| 8 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance ; l'API répond 401 sans jeton, 403 à un compte sans le droit | ☐ (API : ✔ 401) | |
| 9 | **Pile sans plan** | Pile neuve sans `plan-de-comptes.csv`. | La pile l'annonce et démarre ; l'écran indique « le plan n'a pas encore été importé » | ☐ | |

## Accessibilité
- ☐ Clavier : filtres de classe (boutons à bascule), recherche, choix du dossier et tableau atteignables ; le nombre de comptes est annoncé (`aria-live`).
- ☐ L'avertissement est un `role="note"` lisible par un lecteur d'écran ; l'état « Actif » n'est pas porté par la seule couleur (badge avec texte).
- ☐ Audit automatisé : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, bloc « plan de comptes » : adresse et filtres, classes, avertissement, aucune écriture, droit lisible ; menu derrière `finance.accounts.read`.
- `apps/finance-api/test/plan-comptable.integration.spec.ts` : import (tout ou rien, sans suppression, audit) et routes (huit rôles, filtres, 401, 403, 404, 400).
- `apps/finance-api/src/modules/plan-comptable/domain/*.spec.ts` et `src/cli/plan-comptable.logic.spec.ts` : lecture du CSV, différence, commandes.

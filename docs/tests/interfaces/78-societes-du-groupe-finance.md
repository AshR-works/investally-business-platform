# Fiche de test — Sociétés du groupe de l'application Finance

| | |
|---|---|
| **Route** | `/societes` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/societes`, `POST /societes`, `GET /societes/:dossierId`, `PUT /societes/:dossierId/identite`, `GET /habilitations`, `GET /habilitations/personnes?recherche=`, `POST /habilitations`, `POST /habilitations/:id/retrait` |
| **Livrée par** | G-b (D124, ADR-0025, valeurs par défaut D127) ; habilitations : G-a (D126) |
| **Accès** | Session **Finance** avec second facteur ; écran et gestion : `finance.companies.manage` (administrateur des comptes, compte de secours), qui voit **tout le groupe** (D127, à confirmer) ; liste et fiche par l'API : toute personne de la Finance, pour les sociétés de son périmètre |
| **Rôles de test** | `admin2@` (administrateur des comptes), `secours@` (compte de secours), `comptable@` et `saisie@` (personnes à habiliter), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve (`node scripts/plateformes-local.mjs --seed=demo`) avec un plan et un classeur de codes de taxe **fictifs** déposés dans le dossier de la pile (`plan-de-comptes.csv`, `codes-de-taxe.csv`), jamais dans le dépôt. Essai du 2026-12-20 : 16 comptes, 5 journaux, 5 codes de taxe.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `admin2@`, puis avec `comptable@`. | « Sociétés du groupe » après « Codes de taxe » pour `admin2@` ; absente pour `comptable@` | ✔ (2026-12-20, équipe technique, pile jetable, `gb-10`) | |
| 2 | **Liste** | Ouvrir « Sociétés du groupe ». | Investally « Tête de groupe » ; texte d'explication ; « Aucune habilitation : chaque personne de la Finance travaille sur Investally. » | ✔ (`gb-01`) | |
| 3 | **Nouvelle société, refus** | « Nouvelle société », « Créer la société » sans rien saisir. | « La raison sociale est obligatoire (2 caractères au moins). » annoncé dans la fenêtre | ✔ (`gb-03`) | |
| 4 | **Nouvelle société** | Raison sociale « Investudy SARL », sigle, forme juridique, activité ; « Paramétrage copié depuis » : la société mère ; exercice laissé vide. | « Société Investudy SARL créée et rattachée à Investally (démonstration) : 16 comptes, 5 journaux et 5 codes de taxe copiés, premier exercice ouvert. » ; la société apparaît « Rattachée à … » | ✔ (2026-12-20, `gb-04`) | |
| 5 | **Nom déjà pris** | Recréer « investudy sarl ». | « Une société du groupe porte déjà cette raison sociale. » | ☐ (intégration : ✔) | |
| 6 | **Fiche d'identité** | « Fiche » d'Investudy SARL, saisir le RCCM, « Enregistrer la fiche ». | « Fiche de … enregistrée. » ; journal d'audit : ancienne et nouvelle valeur du seul RCCM | ✔ (`gb-05`) ; audit : intégration ✔ | |
| 7 | **Nouvelle habilitation** | « Nouvelle habilitation », chercher « comptable », choisir la personne, portée « Une société », Investudy SARL. | Personne trouvée avec son nom et son e-mail ; « Habilitation accordée à … sur Investudy SARL. » ; ligne « Active » avec le nom | ✔ (2026-12-20, `gb-06`, `gb-07`) | |
| 8 | **Effet de l'habilitation** | Se connecter avec `comptable@`, ouvrir « Plan de comptes ». | Investudy SARL seulement, avec les comptes copiés ; Investally n'est plus proposée | ✔ (`gb-10`) | |
| 9 | **Retrait** | « Retirer » sur une habilitation, confirmer ; cocher « Afficher les habilitations retirées ». | Fenêtre de confirmation qui explique l'effet ; « Habilitation de … retirée. » ; ligne « Retirée le … » | ✔ (`gb-08`, `gb-09`) | |
| 10 | **Service des comptes arrêté** | Arrêter le service des comptes pendant une session ouverte, recharger. | « Le service des comptes ne répond pas : les personnes sont désignées par leur identifiant de compte. » ; la recherche affiche un refus clair | ☐ (intégration : ✔) | |
| 11 | **Sans droit** | Ouvrir `/societes` avec `comptable@`. | Le seul message « Votre compte n'a pas le droit de gérer les sociétés du groupe. » | ☐ (API : 403 ✔) | |
| 12 | **Accessibilité** | Clavier seul, puis lecteur d'écran (NVDA ou Narrateur). | Fenêtres nommées, champs étiquetés avec leur aide en description, choix de la personne et de la portée en groupes de boutons radio avec légende, refus annoncés | ☐ lecteur d'écran | |

## Accessibilité
- ✅ axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA, pile jetable, 2026-12-20) : liste, nouvelle société, refus, société créée, fiche, nouvelle habilitation, confirmation du retrait, habilitations retirées : **aucune violation**.
- Champs étiquetés ; textes d'aide hors du libellé, reliés par `aria-describedby` ; refus annoncés (`role="alert"`), actions annoncées (`role="status"`) ; retrait par la fenêtre commune `ConfirmDialog`. ☐ Lecteur d'écran à jouer.

## Tests automatisés
- `apps/finance-web/test/societes.test.ts` : longueurs de la fiche, contrôle avant l'envoi, dates de l'exercice, libellés, garde de l'écran et confirmation du retrait.
- `apps/finance-web/test/finance-web.test.ts` : entrée de menu derrière `finance.companies.manage`.
- `apps/finance-api/test/societes-groupe.integration.spec.ts` et `groupe-habilitations.integration.spec.ts` : API, copie, transaction, audit, droits, périmètre, noms des personnes.

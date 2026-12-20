# Fiche de test — Codes de taxe de l'application Finance

| | |
|---|---|
| **Route** | `/taxes` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id/taxes?date=AAAA-MM-JJ` |
| **Livrée par** | R1e-1b (D118 option B) ; données : R1e-1 (classeur validé par le RAF, importé par `importer-taxes`) |
| **Accès** | Session **Finance** avec second facteur ; consultation `finance.taxes.read` (huit rôles Finance, D119, valeur par défaut à confirmer) ; **aucune modification** depuis l'écran (dette D230) |
| **Rôles de test** | `comptable@` (consulte), `fiscalite@` (consulte), `rh@` (sans rôle Finance), `admin2@` (administrateur des comptes, sans le droit) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve (`node scripts/plateformes-local.mjs --seed=demo`) avec un plan et un classeur de codes de taxe **fictifs** déposés dans le dossier de la pile (`plan-de-comptes.csv`, `codes-de-taxe.csv`), jamais dans le dépôt. Classeur d'essai : TVAC 18,5 % en 2025 puis 17,5 % + 10 % de centimes additionnels depuis 2026 ; TVAD et TVAS (pour compte, compte miroir) à 17,5 % + 10 % ; AIR 5,5 % ; un ancien code inactif, échu fin 2024.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `comptable@`. | Entrée « Codes de taxe » après « Plan de comptes » | ✔ (2026-12-18, équipe technique, pile jetable) | |
| 2 | **Liste** | Ouvrir « Codes de taxe ». | « 5 codes » ; taux au jour : TVAC, TVAD et TVAS 19,25 %, AIR 5,5 %, ancien code « Aucun à cette date » et « Inactif » ; mention « Consultation seule » | ✔ (2026-12-18) | |
| 3 | **Taux à une autre date** | « Taux en vigueur au » : 01/06/2025. | TVAC 18,5 % ; les autres « Aucun à cette date » ; titre de colonne « Taux au 01/06/2025 » | ✔ (2026-12-18) | |
| 4 | **Filtre par sens** | « Pour compte ». | « 1 code » : TVAS | ✔ (2026-12-18) | |
| 5 | **Recherche** | Saisir « collectee » (sans accent), puis « 4472 ». | TVAC, puis AIR | ☐ (unitaire : ✔) | |
| 6 | **Détail** | « Détail » de TVAS. | Sens, compte de taxe 445400, compte miroir 443200, exigibilité « À l'encaissement », rubrique ; versions datées avec « En vigueur au … » et la décomposition « 17,5 % + 10 % de centimes additionnels » ; « Fermer » ou Échap rend le focus au bouton | ✔ (2026-12-18 ; Échap et retour du focus vérifiés) | |
| 7 | **Date incomplète** | Effacer le jour de la date. | Message « Choisissez une date complète pour lire les taux. » annoncé ; la liste n'est pas rechargée | ☐ | |
| 8 | **Aucun code** | Pile sans classeur déposé. | « Aucun code de taxe dans ce dossier : le classeur du RAF n'a pas encore été importé. » | ☐ | |
| 9 | **Lecture seule** | Parcourir l'écran. | Aucun bouton de création, de modification ni de suppression | ✔ (2026-12-18 ; test du source : aucune requête d'écriture) | |
| 10 | **Sans droit** | Appeler l'API avec `admin2@`, puis ouvrir l'écran avec `admin2@` ; se connecter avec `rh@`. | 403 ; à l'écran, le seul message de refus, sans tableau ni « classeur pas encore importé » (défaut corrigé le 2026-12-20) ; pas de session Finance | ☐ (intégration R1e-1 : ✔ 403) | |
| 11 | **Accessibilité** | Clavier seul, puis lecteur d'écran (NVDA ou Narrateur). | Filtres, date, recherche et « Détail » atteignables ; nombre de codes annoncé ; tableau avec titre ; fenêtre de détail nommée « Code … » | ☐ lecteur d'écran à jouer ; axe-core ✔ (aucune violation, 1280 et 375 px, fenêtre), Échap ✔ (2026-12-18) | |

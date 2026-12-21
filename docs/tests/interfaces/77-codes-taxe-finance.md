# Fiche de test — Codes de taxe de l'application Finance

| | |
|---|---|
| **Route** | `/taxes` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id/taxes?date=AAAA-MM-JJ` ; tenue : `POST /dossiers/:id/taxes`, `POST /dossiers/:id/taxes/:codeId/versions`, `PUT /dossiers/:id/taxes/:codeId/etat`, `GET` et `PUT /dossiers/:id/tolerance-taxe` |
| **Livrée par** | R1e-1b (D118 option B) ; données : R1e-1 (classeur validé par le RAF, importé par `importer-taxes`) ; tenue : R1e-3 (D118 option C, D121) et tolérance (D122) |
| **Accès** | Session **Finance** avec second facteur ; consultation `finance.taxes.read` (huit rôles Finance, D119, valeur par défaut à confirmer) ; tenue `finance.taxes.manage` (responsable financier seul, D121, à confirmer) ; rien ne se supprime |
| **Rôles de test** | `finance@` (responsable financier : tient les codes et la tolérance), `comptable@` (consulte), `fiscalite@` (consulte), `rh@` (sans rôle Finance), `admin2@` (administrateur des comptes, sans le droit) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve (`node scripts/plateformes-local.mjs --seed=demo`) avec un plan et un classeur de codes de taxe **fictifs** déposés dans le dossier de la pile (`plan-de-comptes.csv`, `codes-de-taxe.csv`), jamais dans le dépôt. Classeur d'essai : TVAC 18,5 % en 2025 puis 17,5 % + 10 % de centimes additionnels depuis 2026 ; TVAD et TVAS (pour compte, compte miroir) à 17,5 % + 10 % ; AIR 5,5 % ; un ancien code inactif, échu fin 2024.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `comptable@`. | Entrée « Codes de taxe » après « Plan de comptes » | ✔ (2026-12-18, équipe technique, pile jetable) | |
| 2 | **Liste** | Ouvrir « Codes de taxe ». | « 5 codes » ; taux au jour : TVAC, TVAD et TVAS 19,25 %, AIR 5,5 %, ancien code « Aucun à cette date » et « Inactif » ; mention « Consultation seule » pour `comptable@`, texte de tenue et « Nouveau code » pour `finance@` | ✔ (2026-12-18) ; tenue ✔ (2026-12-20, `r1e3-01`, `08`) | |
| 3 | **Taux à une autre date** | « Taux en vigueur au » : 01/06/2025. | TVAC 18,5 % ; les autres « Aucun à cette date » ; titre de colonne « Taux au 01/06/2025 » | ✔ (2026-12-18) | |
| 4 | **Filtre par sens** | « Pour compte ». | « 1 code » : TVAS | ✔ (2026-12-18) | |
| 5 | **Recherche** | Saisir « collectee » (sans accent), puis « 4472 ». | TVAC, puis AIR | ☐ (unitaire : ✔) | |
| 6 | **Détail** | « Détail » de TVAS. | Sens, compte de taxe 445400, compte miroir 443200, exigibilité « À l'encaissement », rubrique ; versions datées avec « En vigueur au … » et la décomposition « 17,5 % + 10 % de centimes additionnels » ; la croix de l’en-tête ou Échap ferme la fenêtre et rend le focus au bouton ; plus de bouton « Fermer » (EXD-15, retiré le 2026-12-21) | ✔ (2026-12-18 ; Échap et retour du focus vérifiés) | |
| 7 | **Date incomplète** | Effacer le jour de la date. | Message « Choisissez une date complète pour lire les taux. » annoncé ; la liste n'est pas rechargée | ☐ | |
| 8 | **Aucun code** | Pile sans classeur déposé. | « Aucun code de taxe dans ce dossier : le classeur du RAF n'a pas encore été importé. » ; avec `finance@`, « Nouveau code » permet de créer le premier | ☐ | |
| 9 | **Lecture seule** | Parcourir l'écran avec `comptable@`. | Aucun bouton de création, de modification ni de suppression ; la tolérance est lue, sans formulaire | ✔ (2026-12-18) ; ✔ (2026-12-20, `r1e3-08`) | |
| 10 | **Sans droit** | Appeler l'API avec `admin2@`, puis ouvrir l'écran avec `admin2@` ; se connecter avec `rh@`. | 403 ; à l'écran, le seul message de refus, sans tableau ni « classeur pas encore importé » (défaut corrigé le 2026-12-20) ; pas de session Finance | ☐ (intégration R1e-1 : ✔ 403) | |
| 11 | **Accessibilité** | Clavier seul, puis lecteur d'écran (NVDA ou Narrateur). | Filtres, date, recherche et « Détail » atteignables ; nombre de codes annoncé ; tableau avec titre ; fenêtre de détail nommée « Code … » | ☐ lecteur d'écran à jouer ; axe-core ✔ (aucune violation, 1280 et 375 px, fenêtre), Échap ✔ (2026-12-18) | |
| 12 | **Nouveau code** (R1e-3) | `finance@`, « Nouveau code » : code, sens Vente, libellé, compte 443100, case « Taux principal et centimes additionnels », 10 % et 10 %, valable du 01/01/2027. | Fenêtre « Nouveau code de taxe » ; comptes actifs et non collectifs seulement ; « Code … créé. » annoncé ; liste relue | ✔ (2026-12-20, `r1e3-03`) | |
| 13 | **Refus** | Même fenêtre avec le code TVAC. | « Le code TVAC existe déjà dans ce dossier. » annoncé dans la fenêtre (`role="alert"`) | ✔ (2026-12-20, `r1e3-02`) ; autres refus : intégration | |
| 14 | **Nouveau taux daté** | Détail de TVAC, « Nouveau taux daté », 18 % valable d'une date après le dernier taux. | « Nouveau taux daté du code TVAC enregistré. » ; le taux précédent est clos la veille ; une date non postérieure est refusée | ✔ (2026-12-20, `r1e3-04`, `05`) | |
| 15 | **Taux déjà appliqué** | Nouveau taux commençant avant la dernière pièce validée au taux en vigueur. | « Une pièce validée du … applique déjà le taux de … : la nouvelle version commence au plus tôt le lendemain. » | ☐ (intégration : ✔) | |
| 16 | **Désactiver puis réactiver** | Détail d'un code, « Désactiver le code », confirmer ; puis « Réactiver le code ». | Fenêtre de confirmation qui explique l'effet ; « Code … désactivé. » puis « réactivé. » ; état mis à jour dans le détail et la liste | ✔ (2026-12-20, `r1e3-06`) | |
| 17 | **Tolérance** (D122) | `finance@`, carte « Tolérance de la taxe » : 12, puis 2 ; `comptable@` relit ; remettre 1. | 12 refusé à l'écran ; « Tolérance réglée à 2 F. » ; `comptable@` lit « 2 F d'écart au plus », sans formulaire ; la saisie d'une pièce suit la valeur du dossier | ✔ (2026-12-20, `r1e3-07`, `08`) | |

## Accessibilité de la tenue (R1e-3)
- ✅ axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA, pile jetable, 2026-12-20) : liste et tolérance, fenêtre « Nouveau code de taxe », refus, détail avec « Nouveau taux daté », confirmation de désactivation, consultation seule : **aucune violation**.
- Champs étiquetés, taux daté dans un `fieldset` avec sa légende, refus annoncés (`role="alert"`), actions annoncées (`role="status"`), confirmation par la fenêtre commune `ConfirmDialog`. ☐ Lecteur d'écran à jouer.

## Tests automatisés
- `apps/finance-web/test/finance-web.test.ts` : bloc des codes de taxe (filtre, dates, refus), tenue (aucune méthode dans la page, deux POST et deux PUT dans la bibliothèque, jamais DELETE, boutons derrière `finance.taxes.manage`), corps envoyés et refus à l'écran, tolérance saisie.
- `apps/finance-api/src/modules/taxes/domain/tenue-taxes.spec.ts` : contrôles d'un nouveau code, d'un nouveau taux daté (veille, 29 février, RG-TVA-06), de l'état et de la tolérance.
- `apps/finance-api/test/taxes-tenue.integration.spec.ts` : droits (403 pour les sept autres rôles Finance et l'administrateur des comptes), création, refus, nouveau taux, taux déjà appliqué, état, anti-IDOR, tolérance (audit, bornes en base, T7 à 0 et 3 F).

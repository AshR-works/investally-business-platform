# Fiche de test — Éditions de l'application Finance

| | |
|---|---|
| **Route** | `/editions` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id/editions/{balance, grand-livre, journal}` et `…/csv` |
| **Livrée par** | R1d (FIN-EDI-01, FIN-EDI-03 en partie, format D111) ; exports PDF et Excel : R1d-2 (D112) |
| **Accès** | Session **Finance** avec second facteur ; consultation `finance.report.read` (huit rôles), export `finance.report.export` (comptable, responsable financier, contrôleur) : valeurs par défaut à confirmer |
| **Rôles de test** | `comptable@` (consulte et exporte), `demandeur@` (consulte), `saisie@` (saisit le jeu d'essai), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve avec le plan déposé. Les 20 pièces du jeu d'essai corrigé sont saisies et validées ([fiche 75](75-ecritures-finance.md), scénarios 9 et 15).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `demandeur@`. | Entrée « Éditions » ; l'exercice en cours et la période du début de l'exercice à aujourd'hui sont proposés | ☐ | |
| 2 | **Balance de l'exercice** | « Balance générale », du 1er janvier au 31 décembre, « Afficher ». | 18 comptes ; badge « Balance équilibré(e) » ; 521000 débiteur de 8 175 000 ; 571000 débiteur de 680 000 ; totaux des soldes 14 517 708 et 14 517 708 ; solde net 0 | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 3 | **Classe** | Balance, classe 6. | Seuls les comptes 6… | ☐ (intégration : ✔) | |
| 4 | **Grand livre** | « Grand livre », comptes 52 à 52. | Compte 521000 : report, 13 lignes, solde progressif, dernier solde 8 175 000 D | ☐ (API : ✔) | |
| 5 | **Journal** | « Journal », tous journaux, puis BQ1. | 20 pièces numérotées, totaux par journal et total général 20 082 708 au débit et au crédit ; puis 13 pièces BQ1 | ☐ (API : ✔) | |
| 6 | **Brouillons exclus** | Saisir un brouillon sans le valider, réafficher la balance. | Balance inchangée | ☐ (intégration : ✔) | |
| 7 | **Période invalide** | Du 1er décembre au 1er novembre. | Message « La date de début suit la date de fin. » annoncé | ☐ (intégration : ✔ 400) | |
| 8 | **Export CSV** | Avec `comptable@`, « Exporter en CSV », ouvrir le fichier dans Excel ou LibreOffice. | Accents lisibles, colonnes séparées, lignes de total ; message « Export enregistré … tracé dans le journal d'audit » | ☐ (API : ✔ 200) | |
| 9 | **Pas d'export sans droit** | Avec `demandeur@`. | Pas de bouton « Exporter en CSV » | ☐ (API : ✔ 403) | |
| 10 | **Impression** | « Imprimer », aperçu, puis « Enregistrer en PDF ». | Seule l'édition est imprimée, en noir sur blanc, en-têtes de colonnes répétés sur chaque page ; menu et filtres absents | ☐ | |
| 12 | **Export PDF** (R1d-2) | Avec `comptable@`, balance de l'exercice, « Exporter en PDF », ouvrir le fichier. | A4 paysage ; titre, dossier, période, « pièces validées seulement », devise, date d'édition ; titres de colonnes sur chaque page ; « À reporter » en pied et « Report » en tête de la page suivante, du même montant ; « Page n / N » ; totaux et solde net groupés sur la dernière page | ☐ (unitaires et intégration : ✔ ; aperçu rendu et relu : ✔) | 2026-12-14, équipe technique (aperçu) |
| 13 | **Export Excel** (R1d-2) | « Exporter en Excel », ouvrir dans Excel ou LibreOffice. | En-tête du dossier ; titres de colonnes figés ; montants en nombres (somme possible), zéros masqués dans le détail ; totaux en gras ; un intitulé commençant par « = » reste du texte | ☐ (intégration : ✔) | |
| 11 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance | ☐ | |
| 15 | **Brouillons signalés** (RAF-2, D128) | Saisir un brouillon dans la période, réafficher la balance sans cocher la case. | Balance inchangée ; phrase « 1 brouillon de la période n'est pas compris : cochez « Inclure les brouillons » … » | ☐ (intégration : ✔) | |
| 16 | **Édition provisoire** (RAF-2) | Cocher « Inclure les brouillons (édition provisoire) », « Afficher » la balance, le grand livre, le journal. | Titre « … provisoire » ; mention en rouge « Édition provisoire : pièces validées et N brouillons … ne vaut pas édition comptable » ; le brouillon compte dans les totaux ; au grand livre et au journal, pastille « Brouillon » à la place du numéro, après les pièces validées de son journal | ☐ (intégration : ✔) | |
| 17 | **Brouillon déséquilibré** (RAF-2) | Un brouillon à une seule ligne, édition provisoire. | « Balance déséquilibré(e) : un brouillon au moins n'est pas équilibré ; il ne pourra pas être validé en l'état. » ; l'édition normale reste équilibrée | ☐ (intégration : ✔) | |
| 18 | **Exports provisoires** (RAF-2) | Avec `comptable@`, édition provisoire, exporter en CSV, PDF et Excel. | Fichiers `finance-…-provisoire-….csv/pdf/xlsx` ; PDF : titre « … provisoire » et mention rouge « PROVISOIRE : comprend des brouillons non validés … » sur **chaque** page ; Excel : mention en ligne 4 et « PROVISOIRE » en en-tête d'impression ; audit avec « provisoire » | ☐ (intégration et unitaires : ✔) | |
| 19 | **Case décochée par défaut** (RAF-2) | Ouvrir l'écran, recharger. | Case décochée ; décocher après l'affichage ne change pas ce qui est montré tant qu'on n'a pas réaffiché | ☐ (Vitest : ✔) | |
| 20 | **Comptes sans mouvement** (R1g, D133) | Balance, cocher « Comptes sans mouvement (comptes actifs du plan, à zéro) », « Afficher ». | Les comptes actifs du plan sans écriture apparaissent à zéro ; un compte désactivé n'apparaît pas ; totaux inchangés ; avec une classe, seulement ceux de la classe | ☐ (intégration : ✔) | |
| 21 | **Sous-totaux** (R1g) | Balance, niveau « Comptes avec sous-totaux ». | Sous chaque racine à deux chiffres, une ligne en gras « Total 52 : … » (intitulé du compte 520000 s'il existe au plan, sinon « Comptes 52 ») ; sous chaque classe, « Total classe 5 : Comptes de trésorerie » ; total général inchangé | ☐ (intégration : ✔) | |
| 22 | **Balance regroupée** (R1g) | Niveau « Regroupée par racine », racine de 3 chiffres. | Une ligne par racine (521, 571…), sans le détail des comptes ; badge « Balance équilibré(e) » ; total général identique à la balance par comptes | ☐ (intégration : ✔) | |
| 23 | **Grand livre par racine** (R1g) | Grand livre, racine 52. | Les champs « Du compte » et « Au compte » se grisent ; seuls les comptes 52… ; en bas, « Total de la racine 52 : report …, période …, solde … » | ☐ (intégration : ✔) | |
| 24 | **Exports des compléments** (R1g) | Avec `comptable@`, exporter la balance avec sous-totaux en CSV, la balance regroupée en Excel, le grand livre par racine en PDF. | Sous-totaux en gras (PDF, Excel) et hors du report de page ; « Regroupée par racine de 3 chiffres » ou « Racine 52 » dans l'en-tête ; dernière ligne « Total de la racine 52 » ; audit avec le niveau ou la racine | ☐ (intégration : ✔) | |
| 14 | **Marges du cadre** (défaut du 2026-12-15) | Afficher le grand livre (cinq filtres). | Filtres, boutons et tableau à distance du bord du cadre ; la date de l'exercice n'est pas coupée | ✅ capture `04-comptable-10` du 2026-12-15 (pile jetable) | |

## Accessibilité
- ☐ Clavier : choix de l'édition, champs de filtre, « Afficher », « Exporter en CSV », « Imprimer » ; chaque tableau défilant reçoit le focus et défile aux flèches.
- ☐ Lecteur d'écran : tableaux nommés (légende) ; en-têtes de colonnes et de lignes ; calcul en cours annoncé ; erreurs annoncées (`role="alert"`) ; équilibre écrit, pas seulement coloré.
- ☐ Audit automatisé : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, bloc « éditions » : période par défaut, adresse et filtres, solde signé, droit d'export, impression, édition provisoire (RAF-2), compléments (R1g : niveau, racine, comptes sans mouvement).
- `apps/finance-api/src/modules/editions/infrastructure/documents/generateur-bureautique.spec.ts` : mention « PROVISOIRE » sur chaque page du PDF et en tête du classeur.
- `apps/finance-api/test/editions.integration.spec.ts` : calculs sur base réelle, CSV, audit, droits, erreurs.
- `apps/finance-api/src/modules/editions/domain/editions.spec.ts`.

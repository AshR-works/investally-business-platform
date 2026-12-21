# Fiche de test — Tableau de bord de l'application Finance

| | |
|---|---|
| **Route** | `/tableau-de-bord` de l'application Finance (`apps/finance-web`) ; API `GET /api/v1/dossiers/:id/editions/tableau-de-bord?exercice=&au=` |
| **Livrée par** | R1h, tableau de bord (valeurs par défaut D134) |
| **Accès** | Session **Finance** avec second facteur ; `finance.report.read` (huit rôles Finance) ; société dans le périmètre de la personne (D124) |
| **Rôles de test** | `finance@` (RAF), `comptable@`, `controle@`, `saisie@` : tous lisent |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`, avec le plan du RAF déposé dans le dossier de la pile (`plan-de-comptes.csv`) pour avoir des écritures de démonstration.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu et accès** | Se connecter avec `controle@`. | « Tableau de bord » dans la rubrique Consultation, avant « Éditions » ; en vue « Groupe Investally », l'écran demande de choisir une société | ☐ | |
| 2 | **Affichage par défaut** | Ouvrir l'écran. | Exercice en cours, date du jour ; trois indicateurs (trésorerie, résultat du mois avec le cumul, TVA du mois) ; tableau produits, charges, résultat ; trésorerie par compte ; points d'attention ; phrase « Pièces validées seulement » et nombre de brouillons non compris | ☐ (intégration : ✔) | |
| 3 | **Autre date** | Choisir le dernier jour du mois précédent, « Afficher ». | Chiffres du mois précédent ; cumul jusqu'à cette date ; une pièce postérieure n'est pas comptée | ☐ (intégration : ✔) | |
| 4 | **Points d'attention** | Valider une pièce qui rend une caisse créditrice, puis une qui laisse un montant au compte 471. | « Caisse créditrice… » et « Compte d'attente non soldé… », avec le compte et son solde ; une banque à découvert n'apparaît pas | ☐ (intégration : ✔) | |
| 5 | **TVA** | Valider une vente avec TVA et un achat avec TVA du mois. | « N F à payer » = collectée moins déductible ; un mois où la déductible l'emporte : « Crédit de TVA de N F » | ☐ (intégration : ✔) | |
| 6 | **Erreurs** | Saisir une date hors de l'exercice. | Message du serveur : la période doit rester dans l'exercice | ☐ (intégration : ✔) | |

## Accessibilité
- ☐ Clavier : exercice, date et bouton atteignables ; chiffres annoncés à la mise à jour (`aria-live`) ; tableaux avec en-têtes de colonnes et de lignes.
- ☐ Audit automatisé (axe-core) : à rejouer.

## Tests automatisés qui couvrent cet écran
- `apps/finance-api/src/modules/editions/domain/tableau-de-bord.spec.ts` (calcul) ; `apps/finance-api/test/editions.integration.spec.ts` (deux tests « tableau de bord ») ; `apps/finance-api/test/groupe-habilitations.integration.spec.ts` (route dans le balayage du périmètre).
- `apps/finance-web/test/finance-web.test.ts` (menu, adresse, phrases de la TVA et des alertes, mentions de l'écran).
- Mutants : `scripts/mutants/fin-r1h-tableau-de-bord.py`.

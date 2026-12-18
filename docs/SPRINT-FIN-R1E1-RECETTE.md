# R1e-1 — Codes de taxe et versions datées (base, import, API) : recette

*Branche `sprint/fin-r1e1-taxes` (partie de `docs/finance-arbitrage-taxes-d118`) · 2026-12-18 · FIN-FIS-01, FIN-SOC-07, RG-TVA-01, 02, 07 · décisions D118 (option B) et D119 (valeurs par défaut) · dette D231 · lot précédent : [R1d-2](SPRINT-FIN-R1D2-RECETTE.md)*

Premier lot des taxes, décidé par D118 (« B puis C ») : les codes de taxe et leurs **taux datés** entrent en base, avec leurs garanties, et se chargent par une commande du serveur à partir d'un **classeur validé par le RAF**. Aucun taux n'est codé en dur (FIN-SOC-07). Pas d'écran dans ce lot (R1e-1b), et la taxe n'est pas encore portée par les lignes d'écriture (R1e-2, dette D231).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Migration** `20261217000000_r1e1_codes_taxe` | Tables `comptabilite.code_taxe` et `comptabilite.code_taxe_version`. Garanties en base, quel que soit le code qui écrit : **T1** les comptes d'un code (taxe, miroir, attente) appartiennent à son dossier (clés composées), compte d'attente distinct du compte de taxe, compte miroir obligatoire pour une taxe « pour compte » ; **T2** un code ne se supprime pas (il se désactive), dossier et code figés ; **T3** taux de 0 à 100 %, et produit du taux principal et des centimes additionnels s'il est décomposé ; **T4** jamais deux versions d'un même code valables le même jour (sous verrou du code, pour deux imports simultanés), fin jamais avant le début ; **T5** une version ne se supprime pas et reste rattachée à son code. |
| **Droit** `finance.taxes.read` | Catalogue des droits (`packages/acces`) ; attribué aux huit rôles Finance, pas à l'administrateur des comptes ni au compte de secours (D119, à confirmer). Libellés dans l'application Finance et l'Administration. |
| **Module `taxes`** de l'API Finance | Domaine pur : taux en entiers (dix-millièmes de point, 19,25 % = 192 500), taux composé et montant de taxe arrondis à la moitié supérieure sans virgule flottante (1 000 F à 19,25 % → 193 F) ; lecture du classeur ; différence avec la base. Service tout ou rien, audité ; dépôt Prisma ; route en lecture. |
| **Classeur** | Une ligne par **version datée**. Colonnes reconnues par leur titre, à n'importe quelle place (accents, majuscules et apostrophes ignorés) : obligatoires « Code », « Libellé », « Sens », « Compte de taxe », « Valable du » et un taux (« Taux », ou « Taux principal » et « Centimes additionnels ») ; facultatives « Compte miroir », « Compte d'attente », « Exigibilité », « Prix TTC », « Rubrique », « Valable au », « Actif ». Au plus 2 000 lignes. Chaque erreur cite sa ligne. |
| **Import** | Crée et met à jour, **ne supprime jamais** : un code absent du fichier reste tel quel ; une version enregistrée absente du fichier aussi, sauf si elle recouvre une version du fichier (refus). Une version est repérée par sa date de début. La moindre erreur ou un refus : rien n'est écrit. Une ligne d'audit (`CodesTaxe`) avec les compteurs, le nom et l'empreinte SHA-256 du fichier, **jamais son contenu**. |
| **Commande** `importer-taxes` | `node dist/src/cli/importer-taxes.js --fichier=<codes-de-taxe.csv> [--dossier=<id>]` ; sortie 1 si les arguments manquent, 2 si l'import est refusé. |
| **Route** | `GET /api/v1/dossiers/:id/taxes[?date=AAAA-MM-JJ]` : les codes du dossier, leurs comptes (numéro et libellé), leurs versions et le **taux en vigueur à la date** (aujourd'hui par défaut). Date invalide : 400 ; dossier inconnu : 404. |
| **Pile locale** | `scripts/plateformes-local.mjs --seed=demo` importe `<dossier de la pile>/codes-de-taxe.csv` (ou `FINANCE_TAXES_FICHIER`), **jamais un fichier placé dans le dépôt**. |
| **Noyau** | `decouperCsv` passe du plan de comptes au noyau commun (`@investally/noyau`), partagé par les deux imports. |

## Preuves (dossier de travail, 2026-12-18)
| Contrôle | Résultat |
|---|---|
| Unitaires du module `taxes` | **21** : taux (5 : lecture, refus, écriture, composition, montant aux bornes), classeur (9), différence (5), bilan de la commande (2). |
| Intégration (base jetable, toute la suite Finance) | **95 / 95**, dont **11** nouveaux : T1 à T5 en SQL direct, import complet audité sans contenu puis réimport « inchangé », tout ou rien (lecture fausse et compte inconnu : aucune ligne écrite, aucun audit), mise à jour avec la loi suivante sans suppression et refus d'un recouvrement, 404, consultation par les huit rôles avec le taux à deux dates, 403 pour l'administrateur des comptes et la RH, 400 sur une date invalide. |
| Commande compilée (base jetable `--keep`) | Dossier de démonstration, plan fictif, puis `importer-taxes` : 3 codes et 3 versions créés (code 0) ; réimport : 3 inchangés (code 0) ; compte inexistant : refus, rien écrit (code 2) ; sans argument : code 1. |
| Mutant manuel | Contrôle de recouvrement de la lecture du classeur retiré : **1 test échoue** ; remis en place. |
| Qualité | Types, architecture (aucune violation, 1 074 modules), Prettier et ESLint propres. Unitaires : finance-api 135, accès 57, comptes 496, RH 249, CRM web 864, finance-web 35, hr-web 47, admin-web 26. |

## Limites
- **Pas d'écran** : la consultation passe par la route ; l'écran en lecture seule vient avec R1e-1b.
- **La taxe n'est pas encore portée par les écritures** (dette D231) : pas de code ni de base sur la ligne, pas de gel en base d'une version utilisée (RG-TVA-06), pas de taxe dans l'empreinte. Tant que R1e-2 n'est pas livré, un import peut encore corriger le taux d'une version.
- **Le vrai classeur du RAF n'a pas été essayé** : il reste hors du dépôt et ses 25 codes sont provisoires (D111). Les tests utilisent un plan et un classeur fictifs.
- **CRM API** (`apps/api`) : `pnpm test` n'y trouve aucun test depuis un dossier de travail rangé sous `.claude/` (motif de recherche des tests), problème antérieur au lot. Relancés avec un motif adapté : **1 343 réussis** (74 suites) ; ce motif ne retrouve pas forcément toutes les suites (1 533 tests comptés en R1d-2) : à rejouer en CI.
- **Mutants** : un seul mutant manuel, pas de script versionné dans `scripts/mutants/`.
- **Valeurs par défaut** à confirmer (D119).

## Reconstruction
Nouvelle migration : `pnpm --filter @investally/finance-api prisma:generate`, recompiler `@investally/noyau` et `@investally/acces`, puis relancer la pile (`node scripts/plateformes-local.mjs --seed=demo`), qui applique la migration et importe le classeur s'il est déposé hors du dépôt.

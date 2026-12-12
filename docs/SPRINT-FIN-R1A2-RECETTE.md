# R1a-2 — Schéma comptable et garanties en base : recette

*Branche `sprint/fin-r1a2-schema-comptable` · 2026-12-12 · décisions [D100, D101, D102](QUESTIONS-ET-DECISIONS.md) · [modèle de données (FINANCE-09)](cadrages/finance/FINANCE-09-MODELE-DE-DONNEES.md) · [architecture (ADR-0024)](adr/0024-plateforme-finance.md) · [fiche de session](tests/sessions/fin-r1a2.md).*

Second sous-lot de l'étape R1a (D100). Il pose les tables du noyau comptable et **toutes les garanties que la base doit tenir seule**, quel que soit le code qui écrit. Aucune route, aucun écran : les cas d'usage viendront avec le paramétrage du RAF (pièces P1 à P4). Lot à risque réel (argent, intégrité des écritures).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Migration** `apps/finance-api/prisma/migrations/20261212000000_r1a2_schema_comptable` | Schéma unique `comptabilite` (D102) : `dossier`, `exercice`, `periode`, `compte`, `journal`, `compteur_piece`, `piece`, `ligne`. Contraintes, déclencheurs et deux fonctions : `empreinte_piece` et `verifier_chaine` |
| **G1 Montants** | `bigint` en francs entiers ; une ligne porte un débit **ou** un crédit, strictement positif |
| **G2 Pièce validée intangible** | Ni modification ni suppression de la pièce ni de ses lignes (y compris une ligne déplacée vers ou depuis elle) ; `TRUNCATE` refusé ; une pièce naît en brouillon |
| **G3 Équilibre** | Validation refusée sans deux lignes au moins ou si le débit diffère du crédit ; valideur obligatoire ; compte ou journal inactif refusé ; on ne contrepasse qu'une pièce validée du même dossier |
| **G4 Numérotation sans trou** | Numéro attribué **par la base** à la validation, par journal et par exercice, sous verrou ; un brouillon supprimé ou une validation refusée ne consomment rien ; le compteur n'avance que d'un pas et ne se supprime pas |
| **G5 Périodes** | Douze périodes (ou autant que de mois) créées avec l'exercice ; aucune validation dans une période close ou un exercice clos ; ni réouverture ni suppression (D101) ; un exercice ne se clôt que toutes ses périodes closes |
| **G6 Chaînage** | Empreinte SHA-256 du contenu canonique de la pièce suivie de l'empreinte précédente du dossier (D101) ; `comptabilite.verifier_chaine(dossier)` désigne la première pièce falsifiée, un rang manquant ou un trou de numérotation |
| **G7 Exercices** | Contigus, sans chevauchement, deux ouverts au plus, dates figées, durée libre ; une pièce se date dans son exercice |
| **G8 Plan et journaux** | Numéro de compte unique, à la longueur du dossier (6 à 10), figé dès le premier mouvement ; tiers obligatoire sur un compte collectif ; compte, journal et exercice du dossier de la pièce ; journal de trésorerie avec contrepartie ; journal des à-nouveaux réservé à la clôture et à la reprise ; devise liée à la zone et figée dès la première écriture |
| **Prisma** | Modèles du noyau comptable, identiques à la base migrée (`prisma migrate diff` vide) |

## Preuves (dossier de travail, 2026-12-12)
| Contrôle | Résultat |
|---|---|
| Types | `tsc --noEmit` de l'API Finance propre |
| Unitaires de l'API Finance | **30** réussis (inchangés) |
| Intégration de l'API Finance (base jetable neuve) | **35** réussis : 14 de R1a-1 et **21** nouveaux (`comptabilite-garanties`) |
| Concurrence | Quarante validations simultanées sur deux journaux : numéros 1 à 20 dans chacun, une seule chaîne de 1 à 40, contrôle d'intégrité intact. Le premier essai (vingt validations sur **un seul** journal) laissait survivre le mutant N2 (verrou du dossier retiré) : le verrou du compteur suffisait alors ; le test a été renforcé |
| Empreinte | Recalculée indépendamment en Node.js (SHA-256) et égale à celle de la base, y compris quand le libellé change dans la requête de validation |
| Falsifications (base modifiée en contournant les déclencheurs) | Montant, compte, ligne supprimée, date, libellé, numéro, empreinte précédente, pièce supprimée, compteur : toutes signalées par `verifier_chaine` |
| D70 | Aucune clé étrangère d'un schéma vers un autre ; plus de schéma `parametrage` |
| Prisma et base | `prisma migrate diff` : migration vide |
| **Mutants** | `scripts/mutants/r1a2-schema-comptable.py` : **44 sur 44 tués** (montants 1, équilibre 3, intangibilité 5, numérotation 4, périodes et exercices clos 5, chaînage et contrôle 8, exercices 5, plan, journaux et dossier 13), migration intacte ensuite. Premier passage : 43 sur 44, N2 survivant (voir « Concurrence »), tué trois fois sur trois après renforcement du test |

## Limites et écarts
- **Pas de route ni d'écran** : aucun cas d'usage ne lit ni n'écrit encore ces tables (D100).
- **Valeurs par défaut D101 à confirmer par le RAF** : période et exercice clos sans réouverture, deux exercices ouverts, numérotation sans préfixe, contenu de l'empreinte.
- **Rôle d'exécution** (dette D220) : les garanties tiennent tant que l'API ne se connecte pas avec le propriétaire des tables ; les gabarits de déploiement le font encore. À corriger avant la préproduction.
- **Contrôle d'intégrité sans trace ni planification** (dette D221).
- Hors lot : codes de taxe, rubriques, analytique, lettrage, tiers, verrouillage par date, préfixes de numérotation (attendent les pièces P1 à P4).

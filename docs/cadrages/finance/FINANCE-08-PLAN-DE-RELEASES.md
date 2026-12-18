# Finance — 08. Plan de releases de la V1 et de la V2 (proposition)

*2026-12-11 · Plan retenu (D97) ; les tailles restent des estimations. Périmètre : **D96** ([ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md), [registre des exigences](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md)), précisé par le [cahier de paramétrage et les cas de test du RAF](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md). Il applique les options retenues dans l'[arbitrage](ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md) : **noyau comptable d'abord (F-1 = B)** et **placement ciblé des indispensables du RAF (F-2 = C)**, décidées le 2026-12-11 (D97).*

## 1. Principes
- **Une release = un ensemble que le RAF peut essayer** sur ses jeux de test. Elle se termine quand ses cas passent au franc près, que le RAF (et le RCCI pour le contrôle interne) a signé la fiche de recette et que la Direction produit a dit « Je valide ».
- **Aucune release ne démarre avant la validation de la précédente** (règle du RAF).
- **Chaque règle RG du RAF devient un test** portant son code ; chaque cas S ou CT, un test automatisé et une ligne de fiche de recette. Les règles critiques (intangibilité, numérotation, clôture, droits, séparation des tâches) sont éprouvées par des mutants.
- **Une seule mise en production**, à la fin de la V1 (ADR-0023), de préférence en début d'exercice (FIN-REP-04).
- **Emplacement** : la plateforme Finance est une application séparée derrière l'identité commune (D82, ADR-0021), sur le modèle de la RH. Le domaine sépare un module **comptabilité** (écritures, journaux, comptes) d'un module **dépenses**, qui lui envoie ses écritures par son point d'entrée public (ADR-0023).
- **Données de démonstration** fictives jusqu'à la production ; les pièces réelles du RAF, anonymisées, servent à la recette.

## 2. Vue d'ensemble

| Release | Contenu | Recette | Pièces du RAF | Taille estimée |
|---|---|---|---|---|
| **R0 — Cadrage technique** | Décisions F-1 et F-2, harmonisations H1 à H7, rôles Finance, modèle de données, réponses du RCCI | Relecture par le RAF et le RCCI | P11, P9 | 1 à 2 semaines |
| **R1 — Noyau comptable** | Dossier, exercices, plan de comptes, taxes, journaux, saisie et validation, contrepassation, chaînage, journal, grand livre, balance, exports | S1-A, S2-A, S4-A, CT-07, CT-08, jeu de test n° 1 | P1 à P4 | 4 à 6 semaines |
| **R2 — Tiers, factures et taxes** | Tiers, conditions et modes de paiement, régimes fiscaux, catégories, factures et avoirs avec leurs écritures, lettrage manuel, **ventilation analytique simple (X1)** | S3-A à S3-C, S5-A, S6-A (hors balance âgée), S7-A, S8-A, CT-01 à CT-05, CT-12 | P5 à P7 | 5 à 7 semaines |
| **R3 — Budgets, dépenses et contrôle interne** | Budgets et révisions, circuit des dépenses F-B1 à F-B11, petite caisse, séparation des tâches, signatures, alertes, délégations | Cas du cadrage, cas du RCCI | Matrice des rôles et des seuils (note au RAF § 6) | 5 à 6 semaines |
| **R4 — Trésorerie et clôture de période** | Banques, caisses et mobile money, paiements, rapprochement **manuel** et état à date, virements internes, clôture de période, **état préparatoire de TVA (X2)** | CT-06 (partie manuelle), CT-09, RG-TVA-08 | P8, P9 | 3 à 4 semaines |
| **R5 — Mise en service (fin de la V1)** | Reprise de l'exercice en cours au franc près avec procès-verbal, fonctionnement en parallèle pendant au moins une clôture de période, recette finale | Critères FIN-REC-01 à 04 ; « opérationnelle » prononcé par le RAF et le RCCI (D81) | Données de reprise | 3 à 4 semaines, plus la période en parallèle |
| **R6 — Clôture annuelle et états (V2)** | Clôture d'exercice, à-nouveaux, clôture définitive, états financiers du système normal (bilan et compte de résultat à une date avancés en V1, D115), données de la DSF (**X3**) | S10-A, CT-10, CT-11 | P10 | 4 à 6 semaines ; **à livrer avant la clôture du premier exercice tenu dans l'application** |
| **R7 — Automatismes de trésorerie (V2)** | Import des relevés, règles d'imputation, lettrage automatique, échéancier, balance âgée (**X4**) | S9-A, CT-06 complet | P8 | 3 à 5 semaines |
| **R8 — Pilotage (V2)** | Comparaison réel, budget et N-1 ; tableaux de bord de la direction ; dépenses récurrentes ; commissions des facilitateurs | À écrire avec la Direction | — | 3 à 4 semaines |
| **Plus tard** | Analytique multi-axes, immobilisations (avec Assets), trésorerie prévisionnelle, relances, fichiers de virement, lecture des factures, télédéclaration, facturation électronique camerounaise si elle s'applique | — | — | — |

Les tailles supposent un seul développeur, le rythme des lots précédents et des pièces remises à temps. Ce sont des **estimations**, revues à la fin de R0. Ordre de grandeur de la V1 : 21 à 29 semaines, hors période en parallèle. Rappel : l'identité commune et la RH passent avant Finance (D81, D82).

## 3. Détail des releases de la V1
Chaque release de R1 à R5 est illustrée par un schéma de l'architecture cible ([ADR-0024](../../adr/0024-plateforme-finance.md)) : en bleu foncé ce qui est construit dans la release, en bleu clair ce qui existe déjà, en pointillés ce qui vient ensuite, en orange un module enrichi. Seul le module Comptabilité écrit les écritures ; les autres lui envoient des demandes de comptabilisation.

### R0 — Cadrage technique (aucun code de production)
- Décisions F-1 et F-2 ; réponses du RAF aux harmonisations H1 à H7 ; réponses du RCCI (C1 à C10).
- **Rôles Finance** dans le catalogue commun, à partir des profils du RAF (consultation, saisie, comptable, responsable) et du registre (RCCI et auditeur en lecture seule, expert-comptable), avec la matrice des actions incompatibles.
- **Modèle de données** : dossier, exercice, période, compte, code de taxe, journal, pièce, ligne, tiers, budget, demande, commande, facture, paiement. L'intangibilité est portée par la base (contraintes et déclencheurs), comme dans le lot des comptes.
- **Fin** : documents relus par le RAF et le RCCI ; plan confirmé ou corrigé.

### R1 — Noyau comptable (sections S1 à S4 du RAF)

![Schéma d'architecture de la plateforme Finance à la release R1](schemas/architecture-r1.png)

- **Dossier et exercices** : Cameroun, XAF, NIU, régime, système normal ; exercices contigus (RG-DOS-01 à 08, H6).
- **Plan de comptes** importé depuis l'Excel du RAF, avec rubrique des états financiers ; désactivation au lieu de la suppression (RG-PC-01 à 08).
- **Taxes** : table pays × codes, datée, sans taux codé en dur ; calcul ligne par ligne arrondi au franc ; tolérance de ± 1 FCFA (RG-TVA-01, 02, 06, 07). **Reportées par D117** : la R1 est livrée sans codes de taxe, tant que le RAF n'a pas désigné les comptes des taxes absents de son plan.
- **Journaux** : brouillon, validation avec numéro continu, contrepassation, date de verrouillage, piste d'audit (RG-JNL-01 à 09).
- **Inaltérabilité** : chaînage des écritures validées et contrôle d'intégrité (RG-SEC-01, 02).
- **Éditions et exports** : journal, grand livre, balance générale ; export complet des écritures validées et de toute liste en PDF, Excel et CSV (FIN-EDI-01 à 03).
- **Fin** : jeu de test n° 1 au franc près ; S1-A, S2-A, S4-A, CT-07, CT-08.

### R2 — Tiers, factures et taxes (sections S5 à S8)

![Schéma d'architecture de la plateforme Finance à la release R2](schemas/architecture-r2.png)

- **Tiers** en compte collectif et auxiliaire, balance auxiliaire égale au collectif ; changement de coordonnées de paiement validé par une autre personne (RG-TIE-01 à 06, FIN-TIE-04).
- **Conditions et modes de paiement**, échéancier fractionné, mobile money et ses frais, plafond des espèces (RG-PAI-01 à 05).
- **Régimes fiscaux** : local, retenue à la source, exonéré, export, non résident, avec pièce exigée et datée (RG-FIS-01 à 04) ; TVA à l'encaissement par compte d'attente (RG-TVA-03 à 05).
- **Catégories** proposant compte et TVA, une seule nomenclature avec les budgets (H7) ; alerte « immobilisation ? » (RG-ART-01 à 03).
- **Factures et avoirs** clients et fournisseurs générant leurs écritures ; règlements et **lettrage manuel**, y compris partiel (FIN-CPT-05, 07).
- **Ventilation analytique simple** (X1) : un axe, des sections, une répartition en pourcentage par ligne et une balance analytique (CT-12). Le multi-axes reste « plus tard ».
- **Fin** : S3-A à S8-A, CT-01 à CT-05 et CT-12.

### R3 — Budgets, dépenses et contrôle interne

![Schéma d'architecture de la plateforme Finance à la release R3](schemas/architecture-r3.png)

- **Budgets** par exercice, service et catégorie, révisions datées ; suivi réservé, engagé, réalisé, disponible (FIN-BUD).
- **Circuit des dépenses** : demande, approbation à seuils, commande, réception, facture rapprochée, paiement avec justificatif ; la facture fournisseur est celle de R2 et génère son écriture (F-B1 à F-B11, FIN-DEP).
- **Petite caisse** avec plafond et arrêté de caisse.
- **Contrôle interne** : séparation des tâches appliquée par le serveur, contrôle compensatoire tracé, signatures des paiements, profils RCCI et auditeur, alertes, délégations (FIN-CTL-01 à 09, selon les réponses du RCCI).
- **Fin** : auto-approbation impossible, testée ; engagé exact après annulation et réception partielle ; doublon de facture refusé ; mutants tués.

### R4 — Trésorerie et clôture de période

![Schéma d'architecture de la plateforme Finance à la release R4](schemas/architecture-r4.png)

- **Comptes de trésorerie** (banques, caisses, mobile money), chacun avec son journal ; paiements ; virements internes par le compte 585 (RG-BQ-06) ; opérations en devises si besoin (FIN-TRE-07).
- **Rapprochement manuel** et état de rapprochement à date (FIN-TRE-03, RG-BQ-04, 05).
- **Clôture de période** interdisant toute saisie, avec date proposée dans la première période ouverte (FIN-CLO-01, CT-09).
- **État préparatoire de la déclaration de TVA** mensuelle par rubrique (RG-TVA-08, X2) ; la déclaration elle-même reste faite hors de l'application.
- **Fin** : un mois réel rapproché à la main sans écart inexpliqué ; CT-09 ; état de TVA d'un mois réel égal à la déclaration déposée.

### R5 — Mise en service

![Schéma d'architecture de la plateforme Finance à la release R5](schemas/architecture-r5.png)

- **Reprise** de l'exercice en cours : soldes d'ouverture, tiers non lettrés, budgets, engagements et factures en attente, rejouable, contrôlée au franc près, avec procès-verbal (FIN-REP-01, 02).
- **Fonctionnement en parallèle** avec l'outil actuel pendant au moins une clôture de période (FIN-REP-03).
- **Recette finale** : toutes les exigences V1 validées, aucune anomalie bloquante ou majeure ; le RAF et le RCCI prononcent l'application opérationnelle (FIN-REC-01 à 04, D81).
- **Condition technique** : un défaut d'intégrité de la chaîne des écritures prévient par e-mail ceux qui consultent les contrôles, par la boîte d'envoi entre plateformes (dette D224, [D105](../../QUESTIONS-ET-DECISIONS.md)) ; le bandeau de l'application (D104) ne suffit pas.
- **Mise en production** de la V1.

## 3 bis. Évolutions décidées le 2026-12-15 (D114)
Inspirées de l'application comptable transmise par le RAF ([arbitrage](ARBITRAGE-FINANCE-APPLICATION-RAF.md)) :
- **dans R1** : ergonomie de saisie (recherche de compte, calculs dans les montants, raccourcis, modèles d'écritures, duplication), compléments de balance et de grand livre, tableau de bord ;
- **lot « Société de bourse »**, après R1 : comptes des clients, contrôle prudentiel, calendrier des rapports COSUMAF ; place exacte dans R2 à R5 fixée avec le RAF ;
- **plan de comptes** : enrichi des 58 comptes de société de bourse (hors du dépôt, D109).
- **bilan et compte de résultat à une date** (D115) : avancés de R6 en V1, après le lot d'ergonomie de saisie ; correspondance des postes validée par le RAF et l'expert-comptable. La clôture, les à-nouveaux, les notes annexes et la DSF restent en R6.

## 4. Échéance de la V2
La release **R6** doit être en production **avant la clôture du premier exercice tenu dans l'application**. Avec une bascule en début d'exercice, cela laisse une année ; avec une bascule en cours d'exercice, beaucoup moins. R7 et R8 n'ont pas d'échéance imposée.

## 5. Ce qui ne change pas
- **Identité** : connexion, second facteur et sessions passent par le service des comptes ; l'Administration attribue les rôles Finance.
- **Sécurité** : droits vérifiés à chaque requête côté serveur, anti-IDOR, audit transactionnel ; aucune donnée réelle dans le dépôt.
- **Méthode** : branche par release, tests, intégration sur base jetable, mutants, audit d'accessibilité, fiche de recette, « Je valide ».

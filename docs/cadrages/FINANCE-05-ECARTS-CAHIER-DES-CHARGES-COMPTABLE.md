# Finance — 05. Écarts entre le cahier des charges comptable reçu et le cadrage Finance

*2026-12-08 · Note d'analyse, **rien n'est décidé**. Objet : situer le cahier des charges « logiciel de comptabilité, référentiel fonctionnel Sage 100 » (version 1.0, projet, daté du 2026-12-08), transmis par le responsable des affaires financières, par rapport aux décisions D80, D82 et à l'[ADR-0019](../adr/0019-finance-solution-propre.md). Le document lui-même reste **hors du dépôt** ; seule cette analyse synthétique y figure. Les équivalences réglementaires marquées « à vérifier » ne certifient aucune conformité.*

## 1. En bref
1. Le document est un **modèle rédigé pour le droit français**, encore à remplir (nom de l'entreprise, rédacteur, effectifs et volumes à « [x] ») : plan comptable général, FEC, TVA CA3 et CA12, facturation électronique française, SEPA, RGPD.
2. Il vise le **remplacement complet d'un logiciel comptable dès le premier lot** (saisie, lettrage, banque, TVA, clôtures, éditions légales, reprise de l'historique). D80 et l'ADR-0019 fixent au contraire une **première tranche budgets et dépenses**, puis le grand livre.
3. Il suppose que l'entreprise **utilise Sage 100**, alors que l'ADR-0019 indique qu'elle **ne l'utilise pas** : la reprise de données Sage (§ 5 du document) est sans objet, sauf fait nouveau.
4. Il est écrit comme un **appel d'offres à un prestataire** (réponse point par point, proposition financière), alors que D80 retient une **solution construite en interne**.
5. Il apporte des exigences utiles et compatibles (écriture validée irréversible, justificatif par écriture, piste d'audit, conservation dix ans, MFA, API documentée, contrôles de reprise, fonctionnement en parallèle), mais **ignore le contrôle interne** attendu dans le contexte COSUMAF (pas de RCCI, pas de séparation des tâches ni de circuit d'approbation).

## 2. Écarts avec les décisions prises
| Point | Cahier des charges | Ce qui est décidé ou cadré | Source | Suite proposée |
|---|---|---|---|---|
| Premier lot | Comptabilité générale complète, moyens de paiement, rapprochement bancaire, TVA, clôtures, FEC | Budgets et dépenses d'abord, grand livre ensuite | D80, ADR-0019, [cadrage](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) | Demander si c'est la priorité réelle (P2) ; si oui, **arbitrage de périmètre** selon la [méthode](../METHODE-D-ARBITRAGE.md) |
| Budgets | BUD-01, priorité S : saisie de budgets et comparaison réel / budget, sans circuit | Cœur de la tranche : réservation, engagement, réalisation, approbation par seuils (F-B1 à F-B11) | Cadrage § 3, § 4 | Garder le circuit ; BUD-01 en est un sous-ensemble |
| Logiciel existant | Sage 100 en place, reprise de l'historique, coexistence | L'entreprise n'utilise pas Sage | ADR-0019 (contexte) | Faire confirmer l'outil actuel (P3) ; § 5 du document sans objet sauf fait nouveau |
| Mode de réalisation | Prestataire, proposition financière, dépôt du code chez un tiers | Solution propre, développée en interne | D80 | Faire confirmer que le document sert de liste d'exigences, non d'appel d'offres |
| Sociétés | Multi-sociétés (PAR-01) ; consolidation hors périmètre | Comptes séparés et consolidation : question ouverte | Dossier de séance, O3 ; AUDCIF (comptes consolidés) | Trancher O3 avant le grand livre |
| Exercice | Durée libre jusqu'à 24 mois (PAR-03) | Exercice de douze mois, année civile (F-B1) | AUDCIF ; cadrage | Retenir douze mois, sauf cas prévus par l'AUDCIF |
| Profils | Administrateur, responsable comptable, comptable, expert-comptable, direction | Demandeur, responsable de service, responsable financier, DG, **RCCI en lecture seule** | Cadrage § 5 | Ajouter le RCCI et les profils du circuit de dépense |
| Contrôle interne | Absent (hors journalisation) | Séparation des tâches, contrôle compensatoire, signatures (C1 à C3) ; travailler comme si l'agrément COSUMAF était acquis | Réponse à O2 (2026-12-07) ; [référentiel](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md) | Compléter le document avec les réponses du RCCI |

## 3. Transposition au contexte camerounais (à vérifier)
| Cahier des charges (France) | Équivalent pour Investally | État |
|---|---|---|
| Plan comptable général (règlement ANC 2014-03) | Plan de comptes **SYSCOHADA révisé** ; états financiers aux modèles SYSCOHADA | Cadré ([référentiel](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md)) |
| Code de commerce, conservation dix ans | AUDCIF : livres et pièces conservés dix ans | Cadré (F-B10) |
| FEC et outil Test Compta Demat | Pas de FEC : exports et déclarations attendus par l'administration fiscale camerounaise | À vérifier avec l'expert-comptable |
| TVA : CA3, CA12, EDI-TVA, DES | Déclarations fiscales camerounaises ; aucun taux ni échéance codé en dur (date d'effet, source, valideur) | Séance fiscale suivante |
| Facturation électronique française (plateforme agréée, Factur-X, UBL, CII) | Dispositif camerounais éventuel | À vérifier |
| SEPA (pain.001, pain.008), LCR, CAMT.053, CFONB | Virements et relevés des banques de la zone CEMAC | À vérifier avec le responsable financier |
| SIREN, SIRET, TVA intracommunautaire | Numéro d'identifiant unique (NIU) et régime fiscal | À vérifier |
| Indemnité forfaitaire de recouvrement de 40 € | Sans objet | — |
| Devises (PAR-09) | Réglementation des changes CEMAC (justificatifs) | Cadré (cadrage § 4 bis) |
| RGPD | Loi camerounaise sur la protection des données personnelles | Référence à vérifier (avis juridique, D11) |
| Hébergement en France ou dans l'UE | Hébergement à décider (PP-Q5) | Ouvert |
| Aucune mention | Lutte contre le blanchiment (CEMAC), obligations COSUMAF | Cadré, à compléter (C9) |

## 4. Exigences du document et où elles se placent
Légende : **T1** = tranche budgets et dépenses · **GL** = grand livre · **Plus tard** = lot ultérieur · **SO** = sans objet.

| Exigences | Résumé | Placement | Remarque |
|---|---|---|---|
| PAR-04, PAR-05, PAR-06 | Plan de comptes, comptes collectifs, journaux | GL ; T1 pour le rattachement catégorie → compte de charges | SYSCOHADA |
| PAR-07, TVA-01 à TVA-05 | Codes taxes, déclarations | Plus tard (fiscalité) | Paramétré, jamais codé en dur |
| PAR-08 | Modèles de règlement, échéances | GL | |
| SAI-05, CLO-03 | Brouillard puis validation irréversible | T1 (F-B2, F-B9) et GL | Converge avec l'AUDCIF |
| SAI-07 | Justificatif rattaché | T1 | Une pièce par dépense |
| SAI-08 | Lecture automatique des factures | Plus tard | |
| SAI-10, EDI-03 | Import et export d'écritures, exports PDF, Excel, CSV | T1 pour l'export comptable (R3) | Format à fixer avec le responsable financier |
| TIE-01 à TIE-04 | Fiches tiers | T1 pour les fournisseurs | Identifiant fiscal local ; vigilance des tiers (CEMAC) |
| LET, BAN, REG, REL | Lettrage, banque, règlements, relances | GL ou trésorerie | T1 se limite au paiement constaté avec justificatif |
| ANA-01 à ANA-03 | Axes analytiques | T1 partiel (services, catégories), GL pour le reste | R1 |
| BUD-01 | Budgets, réel / budget / N-1 | T1 | Étendu par le circuit d'engagement |
| EFA-01 à EFA-05 | Facturation électronique | À vérifier | Dispositif français sans objet tel quel |
| EDI-01, EDI-02, EDI-05, CLO-01, CLO-02, CLO-04 | Éditions légales, clôtures | GL | Clôture au moins trimestrielle (AUDCIF) |
| IMM-01 à IMM-03 | Immobilisations | Plus tard | Formulaires 2054, 2055 sans objet |
| § 5 | Reprise Sage 100 | SO, sauf fait nouveau | Reprendre l'exercice en cours reste à préciser (R4) |
| § 6.3 | MFA, SSO, journalisation, sauvegardes, tests d'intrusion | Socle commun | MFA et journal d'audit déjà en place (`iam`, `audit`) ; identité commune (D82) |
| § 6.2 | Performances, disponibilité | À mesurer | Volumes à obtenir (P5) |
| § 8.3 | Critères de recette | S2 | Remplacer le test FEC par les exports attendus localement |

## 5. Ce qui manque au document
- Le **circuit de dépense** : demande, approbation par seuils, bon de commande, réception, rapprochement facture et commande, bonne à payer.
- La **séparation des tâches** et le contrôle compensatoire quand l'effectif ne permet pas de séparer (C1, C2).
- Les **signatures des paiements** et leurs seuils (C3).
- Un **profil RCCI** et un accès d'auditeur en lecture seule avec export (C7).
- Les **anomalies signalées** automatiquement : dépassement, doublon de facture, paiement sans justificatif (C10, F-B8).

## 6. Questions à renvoyer au responsable des affaires financières
1. Ce document est-il un **modèle** à adapter, ou l'expression de votre besoin tel quel ?
2. Quel est l'**outil comptable actuel** (logiciel, tableurs, cabinet) ? Sage 100 est-il utilisé, contrairement à ce que retient l'ADR-0019 ?
3. La priorité est-elle le **remplacement complet** de la comptabilité, ou les **budgets et dépenses** d'abord, comme le prévoit D80 ?
4. Les équivalences du § 3 sont-elles justes ? Quels exports et déclarations l'administration fiscale attend-elle ?
5. Pouvez-vous compléter le document avec les effectifs, les volumes et le contrôle interne (§ 5 de cette note) ?

## 7. Décision qui attend
Si le responsable des affaires financières confirme que le remplacement complet de la comptabilité doit précéder les budgets et dépenses, le périmètre de la première tranche (D80, ADR-0019) est à **réarbitrer** : options (statu quo compris), grille pondérée, risques et recommandation, puis décision de la Direction produit et, au besoin, de la Direction générale. Tant que ce n'est pas fait, le cadrage budgets et dépenses reste la référence.

# Réunion Finance : règles de gestion de l'application Finance

**Date** : lundi 2026-12-07, vers 15 h · **Durée proposée** : 1 h 30 · **Participants** : responsable des affaires financières, RCCI, Direction produit (Henri Bebey, qui anime et note)
**Objet** : recueillir les règles de gestion de la future application Finance et ce qui doit y entrer, avant d'écrire la moindre ligne de code.

> **Confidentialité** : ce dossier est publié dans un dépôt public. Les réponses brutes (volumes, montants, noms, procédures internes) restent **hors du dépôt**, sur le support de la réunion ; seules les **décisions** sont ensuite reportées au [registre des décisions](../../QUESTIONS-ET-DECISIONS.md). Aucun mot de passe, numéro de compte bancaire ni salaire individuel, ni ici ni dans les réponses.

---

## 1. Où en est-on (5 minutes, à dire en ouverture)
- **Décision de la Direction générale** (D80, 2026-11-26) : une **application Finance propre à l'entreprise** plutôt qu'un logiciel du marché, pour sa modularité, payer moins et maîtriser les dépenses.
- **Architecture validée** (D82, 2026-12-03) : Finances est une **plateforme séparée**, isolée dès la conception, avec le même compte de connexion que les autres applications. Les **écritures comptables ne se modifient ni ne se suppriment** (réponse 4 de la fiche validée par le DG). L'ancien arbitrage sur l'emplacement de la première tranche est donc dépassé.
- **Ordre de mise en production** (D81, D82) : identité commune, puis RH, puis **Finance, quand le responsable des affaires financières et le RCCI la jugent opérationnelle**. C'est vous qui direz quand elle est prête.
- **Première tranche proposée** : **budgets et dépenses** (qui engage quoi, sur quel budget, avec quelle pièce). Le grand livre et la fiscalité viennent ensuite.
- **Rien n'est construit** : tout ce qui suit est une proposition à valider, corriger ou rejeter.

## 1 bis. Contraintes réglementaires de l'application (à rappeler, non négociables)
Résumé du [référentiel réglementaire](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md) (2026-11-26). Il ne certifie aucune conformité : à confirmer avec l'expert-comptable et le RCCI.

| Cadre | Ce que l'application devra respecter | À confirmer en séance |
|---|---|---|
| **OHADA** (Acte uniforme relatif au droit comptable, AUDCIF 2017) | Exercice de douze mois ; enregistrement exhaustif en partie double, en XAF, chaque écriture avec sa pièce ; **écriture validée irréversible** (correction par écriture en négatif, jamais de modification ni de suppression) ; clôture informatique au moins trimestrielle ; états financiers arrêtés au plus tard quatre mois après la clôture ; **livres et pièces conservés dix ans** ; comptes consolidés pour une entité qui en contrôle d'autres | Système **normal** ou **minimal de trésorerie** pour chaque société (O1) ; consolidation (O3) |
| **SYSCOHADA révisé** (plan comptable) | Plan de comptes normalisé, extensible par subdivisions ; journaux, grand livre, balance, livre d'inventaire ; états financiers aux modèles SYSCOHADA. Pour la tranche budgets et dépenses : chaque catégorie de budget est rattachée à un compte de charges, et l'export comptable suit le plan de comptes | Plan de comptes et journaux actuels (documents § 7) |
| **CEMAC** | Réglementation des changes (règlement n°02/18) : justificatifs pour toute opération en devises ; lutte contre le blanchiment (règlement n°02/24) : vigilance sur les tiers et les paiements | Opérations en devises ? Qui est responsable de la vigilance (C9) ? |
| **COSUMAF** (Règlement général du 2023-05-23) | **Selon le statut d'Investally** : s'il est agréé, RCCI indépendant, rapport annuel de contrôle interne et cartographie des risques, conservation dix ans, procédures comptables donnant rapidement une image fidèle ; un conseiller en investissements ne reçoit **ni fonds ni titres** de clients | Statut exact auprès de la COSUMAF (O2) : **question à trancher en premier** |
| **Fiscalité** (Cameroun) | Aucun taux, seuil ou échéance codé en dur : chaque règle porte une date d'effet, une source et un valideur | Déclarations et facturation électronique : séance suivante |

## 2. Ordre du jour
| Heure | Durée | Sujet | Section |
|---|---|---|---|
| 15 h 00 | 5 min | Contexte, objectif et contraintes réglementaires | § 1, § 1 bis |
| 15 h 05 | 15 min | Vos priorités et votre organisation | § 3 |
| 15 h 20 | 25 min | Règles de gestion des budgets et dépenses | § 4 |
| 15 h 45 | 20 min | Contrôle interne (questions au RCCI) | § 5 |
| 16 h 05 | 10 min | Obligations et cadre comptable | § 6 |
| 16 h 15 | 10 min | Documents à remettre, suite, critère de fin | § 7, § 8 |
| 16 h 25 | 5 min | Relecture du relevé de décisions | § 9 |

## 3. Vos priorités et votre organisation (responsable des affaires financières)
| N° | Question | Réponse |
|---|---|---|
| P1 | Quelles sont les trois tâches qui vous coûtent le plus de temps ou causent le plus d'erreurs ? | |
| P2 | Que doit résoudre la première version pour vous être utile, et pour quand ? La tranche « budgets et dépenses » est-elle la bonne priorité ? | |
| P3 | Qui tient la comptabilité (l'équipe, un cabinet, les deux) et avec quel logiciel ou quels tableurs ? | |
| P4 | Combien de personnes en finance, avec quels rôles ? Qui remplace qui ? | |
| P5 | Volumes par mois : factures reçues, demandes d'achat, paiements ? | |
| P6 | Comment une dépense est-elle décidée et payée aujourd'hui, de bout en bout ? Quelles dépenses échappent au circuit (urgences, petite caisse, abonnements) ? | |

## 4. Règles de gestion proposées pour les budgets et dépenses
Source : [CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md). **Décision** : V = validé · R = à revoir (noter la règle voulue) · SO = sans objet.

**Circuit proposé** : demande → approbation (ou refus) → bon de commande → réception → facture rapprochée → bonne à payer → paiement constaté avec justificatif. Une demande soumise **réserve** le montant sur le budget, le bon de commande l'**engage**, la facture le **réalise**.

| N° | Règle proposée | Qui tranche | Décision | Règle voulue si R |
|---|---|---|---|---|
| F-B1 | Un budget par exercice (année civile), par service et par catégorie, en XAF | Responsable financier | | |
| F-B2 | Un budget publié ne se modifie pas : une **révision** datée et motivée s'ajoute | Responsable financier | | |
| F-B3 | Dépassement de budget : alerte et approbation de niveau supérieur, sans blocage absolu | DG (à lui soumettre) | | |
| F-B4 | Seuils d'approbation paramétrables : **quels montants, et qui approuve à chaque niveau ?** | DG, responsable financier | | |
| F-B5 | Nul n'approuve sa propre demande | RCCI | | |
| F-B6 | La réception est faite par une autre personne que le valideur | RCCI | | |
| F-B7 | Écart entre facture et commande : bloquant au-delà d'une tolérance (nulle par défaut) | Responsable financier | | |
| F-B8 | Un même couple fournisseur et numéro de facture ne peut être saisi deux fois | Responsable financier | | |
| F-B9 | Rien n'est supprimé : annulation motivée, tout est tracé | RCCI | | |
| F-B10 | Pièces conservées dix ans | Responsable financier | | |
| F-B11 | Absence d'un valideur : délégation datée | DG (à lui soumettre) | | |

**Questions complémentaires**
| N° | Question | Réponse |
|---|---|---|
| R1 | Quels **services** et quelles **catégories de budget** utilisez-vous ? | |
| R2 | Comment les budgets sont-ils établis, approuvés et révisés aujourd'hui ? Qui les publie ? | |
| R3 | Que doit contenir l'**export pour la comptabilité**, et vers quel outil ? | |
| R4 | Que faut-il **reprendre de l'exercice en cours** (budgets, engagements, factures en attente) ? | |
| R5 | Commissions des facilitateurs : comment sont-elles débloquées et payées aujourd'hui ? Le déblocage par une seule personne est-il acceptable ? | |

**Rôles proposés** (à corriger en séance)
| Action | Demandeur | Responsable de service | Responsable financier | DG | RCCI |
|---|---|---|---|---|---|
| Créer une demande | Oui | Oui | Oui | Oui | Non |
| Approuver | Non | Sous le seuil | Sous le seuil | Au-delà | Non |
| Préparer et publier un budget | Non | Propose | Prépare | Publie | Non |
| Bon de commande, facture, constat du paiement | Non | Non | Oui | Non | Non |
| Consulter | Ses demandes | Son service | Tout | Tout | Tout, sans écrire |

**Point de fragilité à discuter** : si une seule personne tient la finance, commander, saisir la facture et constater le paiement lui reviennent. Contrôle compensatoire proposé : une revue mensuelle des paiements par le DG ou le RCCI.

## 5. Contrôle interne : questions au RCCI
| N° | Question | Réponse |
|---|---|---|
| C1 | Quelles actions ne doivent **jamais** revenir à la même personne (demander, approuver, commander, réceptionner, enregistrer, payer, clôturer) ? | |
| C2 | Quand la séparation est impossible faute d'effectif, quel **contrôle compensatoire** acceptez-vous (revue mensuelle, double signature, autre) ? Par qui, à quel rythme ? | |
| C3 | Qui **signe les paiements** ? Combien de signatures, et à partir de quel montant ? | |
| C4 | Que doit contenir la **piste d'audit** pour vous : qui, quoi, quand, ancienne et nouvelle valeur, motif ? Combien de temps la garder ? | |
| C5 | Comment doit se faire une **correction** : contre-passation, annulation motivée, validation par un tiers ? | |
| C6 | Quels **contrôles périodiques** faites-vous ou voulez-vous (rapprochements bancaires, revue des accès, revue des engagements ouverts) ? L'application doit-elle les préparer ? | |
| C7 | Que doivent pouvoir **consulter** le DG, la DGA, un auditeur externe et vous-même ? En lecture seule ? Avec export ? | |
| C8 | Quelle **revue des droits d'accès** attendez-vous (qui a quel rôle), et à quel rythme ? | |
| C9 | Y a-t-il des exigences de la **COSUMAF** ou de lutte contre le blanchiment qui touchent les paiements ou les clients ? | |
| C10 | Quels **incidents ou anomalies** doivent vous être signalés automatiquement (dépassement, doublon, paiement sans justificatif) ? | |

## 6. Obligations et cadre comptable (à confirmer, sinon à renvoyer à une séance suivante)
| N° | Question | Réponse |
|---|---|---|
| O1 | Quel régime comptable (système normal ou minimal de trésorerie) et quel régime fiscal pour chaque société ? | |
| O2 | Quel est le statut auprès de la COSUMAF, et quels rapports lui sont dus ? | |
| O3 | Investudy et les autres sociétés ont-elles des comptes séparés ? Faut-il consolider ? | |
| O4 | Quels états et indicateurs remettez-vous à la direction, à quel rythme ? | |
| O5 | Paie : des écritures globales, sans salaire individuel, vous suffisent-elles ? | |

Le questionnaire complet (42 questions) est à laisser au responsable des affaires financières : [QUESTIONS-RESPONSABLE-FINANCIER-APPLICATION-FINANCE.md](QUESTIONS-RESPONSABLE-FINANCIER-APPLICATION-FINANCE.md). La liste des documents exigés par OHADA, CEMAC et COSUMAF est à valider avec l'expert-comptable : [FINANCE-03-DOCUMENTS-A-VALIDER.md](FINANCE-03-DOCUMENTS-A-VALIDER.md) (commencer par la partie A : statut, régime, matrice des rôles et des signatures).

## 7. Documents à obtenir (anonymisés)
| Document | Qui le fournit | Pour quand | Reçu |
|---|---|---|---|
| Liste des services et des catégories de budget | Responsable financier | | |
| Budget de l'exercice en cours (structure, sans détail sensible) | Responsable financier | | |
| Matrice des rôles, des signatures, des seuils et des délégations | Responsable financier, RCCI | | |
| Procédures écrites existantes (achats, paiements, contrôle interne) | RCCI | | |
| Modèles de bon de commande, d'ordre de paiement, de facture fournisseur | Responsable financier | | |
| Plan comptable, journaux et axes analytiques | Responsable financier | | |
| Format attendu de l'export comptable (exemple d'un mois) | Responsable financier | | |

## 8. Suite et critère de fin
| N° | Question | Réponse |
|---|---|---|
| S1 | **Qui valide** les règles de l'application et **teste** les résultats (recette) ? | |
| S2 | À quoi reconnaîtrez-vous que l'application est **opérationnelle** (le critère de mise en production de D81) ? Proposition : comptabilité des dépenses opérationnelle, exports fonctionnels, archives consultables. | |
| S3 | Quels **indicateurs « avant »** relever dès maintenant (part des dépenses approuvées avant l'achat, délai entre demande et décision, factures retrouvées avec leur demande) ? | |
| S4 | Date de la **prochaine séance** et sujets à y traiter | |

## 9. Relevé de décisions (à remplir en séance)
| N° | Décision | Qui | Échéance |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |

**Après la réunion** : reporter les décisions au registre (`docs/QUESTIONS-ET-DECISIONS.md`) et les règles validées dans le cadrage des budgets et dépenses ; garder les réponses brutes hors du dépôt public.

**Présents** : ______________________ · ______________________ · ______________________

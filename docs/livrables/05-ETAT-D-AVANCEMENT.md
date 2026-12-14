# Livrable 5 — État d'avancement et tableau de bord

**Projet** : Investally Business Platform · **Date** : 2026-12-14 (remplace la version du 2026-12-11 ; la photographie initiale du 2026-10-21 reste lisible dans l'historique Git de ce fichier) · **Statut global** : 🟢 CRM, Investudy et RH livrés · 🟢 identité commune, Administration et RH séparées dans le code (lot des comptes validé) · 🟠 Finance : squelette et schéma comptable, aucun écran comptable, CRM et Assets pas encore migrés · 🔴 aucun serveur : rien n'est déployé

> Ce tableau répond à trois questions : **où en est-on, qu'est-ce qui nous freine, et qu'est-ce que la direction doit décider.** Sources : historique Git (fusions et étiquettes), recettes, registre des décisions (`QUESTIONS-ET-DECISIONS.md`, jusqu'à D99), dette technique (`TECH-DEBT.md`, jusqu'à D216) et cadrages de `docs/cadrages/`.

---

## 1. Synthèse en dix lignes

1. **78 étiquettes `…-validated`** dans le dépôt, auxquelles s'ajoutent des lots fusionnés par pull request sans étiquette (S5.3a à S5.3c, V1, environnement local : voir le livrable 4, § 1bis).
2. Le **socle d'accès** est complet : comptes, connexion, second facteur, rôles et portées, invitations, mot de passe oublié, sessions, audit, exports d'administration (D66).
3. Le **module commercial** est terminé depuis le 2026-11-05 (S4.0 à S4.4c), la navigation par domaines depuis le 2026-11-09 (N1 à N6).
4. **Investudy** est terminé depuis le 2026-11-24 : catalogue, sessions, apprenants et inscriptions, clôture et présences, évaluations et seuils, certificats et attestations (S5.1 à S5.3c).
5. La **RH** est livrée dans le CRM (RH-1 à RH-4), puis reprise par la **plateforme RH séparée** (`apps/rh-api`, `apps/hr-web`) avec le manager d'équipe, les présences et les congés à 30 jours ouvrés (RH-5, 2026-12-07) ; le module RH du CRM est gelé (D88).
6. La **V1** (accès et RH, `RELEASED_DOMAINS = iam,hr`) est prête à déployer depuis le 2026-11-10 (images, composition de production, sauvegardes), mais **aucun serveur** n'existe (PP-Q5).
7. **Restructuration** : identité commune et plateformes séparées validées oralement par la Direction générale le 2026-12-03 (D81, D82, ADR-0020, ADR-0021), décisions de la préprod et des interfaces tranchées le 2026-12-08 (D85, D86). Le **lot des comptes** est livré et validé du 2026-12-08 au 2026-12-11 (CPT-0 à CPT-4b, D88 à D94) : code commun extrait (`packages/acces`, `packages/audit`), **service des comptes** (`apps/comptes-api`, une session par plateforme), **API RH séparée** (`apps/rh-api`), application RH branchée sur ces API, **Administration** séparée (`apps/admin-web` : comptes d'administration sans accès métier, validation à deux, superviseur, compte de secours). Le CRM et Investudy restent dans l'application d'origine jusqu'au lot CRM (D88, LC-6 A). L'essai d'ensemble sous Docker (CPT-5) est reporté au serveur de préproduction (D95).
8. **Finance** : solution propre décidée (D80, ADR-0019). Réunion avec le responsable des affaires financières et le RCCI le 2026-12-07 (Investally travaille comme si l'agrément COSUMAF était acquis) ; cahier des charges du responsable des affaires financières reçu le 2026-12-08. **La V1 réunit le socle comptable OHADA et les dépenses** (D96, ADR-0023, 2026-12-08) ; [registre des exigences](../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) ouvert. Construction dans l'ordre du RAF, étapes R1 à R5 (D97) ; plateforme séparée `finance-api` et `finance-web`, huit rôles et socle de séparation des tâches (D98, ADR-0024). **Lot R0 fait ; R1a-1 (squelette : connexion, accueil, audit, huit rôles, D100) et R1a-2 (schéma comptable et garanties en base, D101, D102) validés le 2026-12-12**, puis le contrôle d'intégrité de la chaîne chaque nuit (D103) avec un bandeau d'alerte dans l'application (D104) ; l'e-mail d'alerte est une condition de la mise en production (D105). Aucun écran comptable : la suite de R1 attend les pièces P1 à P4 du RAF (le plan de comptes reçu le 2026-12-11 ne convient pas, [FINANCE-11](../cadrages/finance/FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md)) et les réponses du RCCI.
9. **Qualité** : CI verte sur `main` (contrôles `verify` et `images`, dernière exécution le 2026-12-12). Recettes des lots CPT : types et architecture sans erreur à chaque lot ; service des comptes **488** tests unitaires et **179** d'intégration (CPT-4b) ; API RH **246** et **52** (CPT-2) ; application d'origine **1 533** unitaires et **549** d'intégration (CPT-0) ; API Finance **37** unitaires et **51** d'intégration (D223) ; applications web : CRM **857**, RH **33**, Administration **26**, Finance **12** (D219) ; chaque correction du 2026-12-12 a ses mutants, tous tués. Chiffres tirés des fiches de recette, non relancés pour cette mise à jour.
10. **Prochaine étape** : le code de l'identité commune, de l'Administration et de la RH est prêt ; la préproduction attend **le serveur (PP-Q5) et les sous-domaines (PP-Q2)**. En parallèle, Finance : confirmer D101, D103 et D104, puis retour du RAF (questionnaire, plan de comptes rapproché, pièces P1 à P4) avant l'étape R1. Aucune date n'est annoncée (risque de charge, § 6).

---

## 2. Avancement par ligne du plan

Légende : ✅ validé · 🟦 livré, validation attendue · 🟡 en cours ou partiel · ⏳ à faire · ⤳ remplacé

| # | Ligne du plan | Produit | Statut |
|---|---|---|---|
| 1 | S0 Cadrage | — | ✅ |
| 2 | S1 Squelette CRM | CRM | ✅ |
| 3 | S2 Sécurité et données Core | CRM | ✅ |
| 4 | S3.1 à S3.8 Authentification, second facteur, autorisation, interface, mot de passe oublié, documents, UX de l'authentification, rôles | CRM | ✅ |
| 5 | Habillage H1, H2, accessibilité, contrat anti-IDOR | CRM | ✅ |
| 6 | Cadrage UX | CRM | ✅ |
| 7 | S4.0 à S4.4c Module commercial | CRM | ✅ |
| 8 | N1 à N6 Navigation par domaines et fiches | CRM | ✅ |
| 9 | S5.1 à S5.3c Investudy | CRM | ✅ |
| 10 | RH-1 à RH-4 Ressources humaines (dans le CRM) | CRM | ✅ |
| 11 | V1 déployable (accès et RH) | CRM | 🟡 prête, non déployée (pas de serveur) |
| 12 | Jet RH (application RH séparée, données fictives) | RH | ✅ validé par la Direction produit (2026-12-03) et par la DGA pour la RH (2026-12-04, D83) |
| 12 bis | Profil « Manager d'équipe », présences reprises, congés à 30 jours (D83, D84) | RH | ✅ RH-5a à RH-5c (2026-12-07) ; MGR-2, MGR-4 à MGR-6 à confirmer |
| 12 ter | Lot des comptes : code commun, service des comptes, API RH, applications web, Administration séparée (CPT-0 à CPT-4b) | Identité, Administration, RH | ✅ validé (2026-12-08 au 2026-12-11) ; valeurs par défaut D89 à D92, D94 à confirmer |
| 13 | Préproduction : identité commune, Administration, RH, dont l'essai d'ensemble (CPT-5) | Identité, RH | ⏳ code prêt ; attend le serveur (PP-Q5) et les sous-domaines (PP-Q2) |
| 14 | Finance V1 : socle comptable SYSCOHADA et dépenses (D96 à D98) | Finance | 🟡 cadrage R0 fusionné ; squelette R1a-1 (D100) et schéma comptable R1a-2 (D101, D102) validés ; contrôle d'intégrité chaque nuit et bandeau d'alerte (D103, D104) ; rôle d'exécution des API (D220, D222) ; R1b-1 plan de comptes provisoire, import et consultation (D109, D110, validé) ; R1b-2 dossier et exercices, ouverture de l'exercice suivant (validé) ; R1c-1 journaux et brouillons d'écriture (validé) ; R1c-2 validation, séparation saisie et validation, contrepassation (validé) ; R1d éditions : balance, grand livre, journal, export CSV (en recette) ; R1d-2 exports PDF et Excel (en recette, D112, D113) |
| 15 | S6 Tableaux de bord et indicateurs | CRM | ⏳ |
| 16 | Stocks / Assets | Assets | ⏳ |
| 17 | S7 Durcissement et mise en production | — | ⤳ repris par le cadrage de la préprod et l'ordre de D82 |
| 18 | Final (stratégie .NET, dette, recommandation) | — | ⏳ |

> **Commentaire** — Le plan initial (une seule application, puis S6 et S7) ne décrit plus la suite : depuis D81 et D82, la suite se lit dans [CADRAGE-PREPROD-IDENTITE-ET-RH](../cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md) et le [plan du lot des comptes](../cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md). `GANTT-PROJET.md` et `RESTE-A-FAIRE-DEVELOPPEMENT.md` datent d'avant la restructuration et doivent être revus.

## 3. Avancement par bloc

| Bloc | Contenu | État |
|---|---|---|
| **A. Fondations** | Cadrage, squelette, données, audit | 🟢 terminé |
| **B. Identité et accès** | Authentification, MFA, droits, administration, mot de passe oublié, exports | 🟢 terminé dans l'application d'origine ; 🟢 identité commune et Administration séparées livrées (CPT-1 à CPT-4b), non déployées |
| **C. Services transverses** | Documents, envoi des e-mails | 🟢 livrés ; antivirus absent (D42, bloquant pour la production) |
| **D. CRM commercial** | Entreprises, contacts, offres, rendez-vous, opportunités, agréments, ambassadeurs, commissions | 🟢 terminé |
| **E. Investudy** | Catalogue, sessions, inscriptions, suivi pédagogique, certifications | 🟢 terminé |
| **F. RH** | Annuaire, organigramme, absences, contrats, parcours, présences | 🟢 plateforme séparée (`apps/rh-api`, `apps/hr-web`) livrée avec le manager d'équipe (RH-5, CPT-2, CPT-3a), non déployée ; module du CRM gelé |
| **G. Finance** | V1 : budgets, dépenses et socle comptable SYSCOHADA (D96) ; V2 : automatismes, fiscalité, états financiers | 🟠 cadrage technique R0 fusionné (ADR-0024, D98, D99) ; squelette R1a-1 (D100) : connexion, accueil, audit, huit rôles ; schéma comptable et garanties en base R1a-2 (D102) ; contrôle d'intégrité chaque nuit et bandeau d'alerte (D103, D104) ; aucun écran comptable |
| **H. Pilotage** | Tableaux de bord et indicateurs | ⏳ |
| **I. Mise en production** | Serveur, DNS, certificats, sauvegardes éprouvées, supervision | 🔴 bloquée par des dépendances externes |

## 4. Ce que le système fait aujourd'hui (capacités)

| Capacité | Statut | Preuve |
|---|---|---|
| Inviter un collègue, activer un compte, second facteur obligatoire, mot de passe oublié | ✅ | recettes S3.1 à S3.7 |
| Droits par rôle et par portée (propre, équipe, tous) ; sélecteur de rôles | ✅ | `docs/RBAC.md`, recette S3.8 |
| Administration des comptes et des sessions ; exports CSV pour les audits | ✅ | recettes S3.3, H2b, lot C |
| Journal d'audit inaltérable | ✅ | déclencheurs et tests |
| Documents versionnés (empreinte SHA-256) | ✅ | recette S3.6 |
| Module commercial complet (entreprises, contacts, offres, décharges, relances, agenda, opportunités, agréments, ambassadeurs, commissions) | ✅ | recettes S4.0 à S4.4c |
| Investudy complet (catalogue, sessions, apprenants, inscriptions, présences aux séances, évaluations, certificats) | ✅ | recettes S5.1 à S5.3c, lot B |
| RH : annuaire, organigramme, absences et congés, contrats, parcours, présences déclaratives | ✅ | recettes RH-1 à RH-4 |
| Application RH séparée sur sa propre API, connexion par le service des comptes (une session par plateforme) | ✅ en local | recettes CPT-2 et CPT-3a, RH-5 |
| Administration séparée : comptes d'administration sans accès métier, validation à deux, supervision, compte de secours | ✅ en local | recettes CPT-3b, CPT-4a, CPT-4b |
| Déploiement par plateformes (compositions de `deploy/plateformes/`) | ❌ **non essayé** | CPT-5 reporté au serveur de préproduction (D95) |
| Envoyer de vrais e-mails | ❌ **non testé** | relais Google décidé (D62), prérequis DNS et serveur absents |
| Tableaux de bord et indicateurs | ⏳ | S6 |
| Finance | 🟡 | squelette R1a-1 (D100) ; schéma comptable R1a-2 (D102) ; contrôle d'intégrité et bandeau d'alerte (D103, D104) ; plan de comptes provisoire R1b-1 (D109, D110) ; dossier et exercices R1b-2 ; journaux et brouillons d'écriture R1c-1 ; validation et contrepassation R1c-2 ; éditions R1d (en recette) |

## 5. Indicateurs de santé

| Indicateur | Valeur | Seuil visé | État |
|---|---|---|---|
| CI sur `main` | verte (dernière exécution le 2026-12-12) | verte | 🟢 |
| Tests unitaires API | application d'origine 1 533, service des comptes 488, API RH 246, API Finance 37 (fiches de recette, non relancés ici) | tous verts | 🟢 |
| Tests d'intégration API (base jetable) | application d'origine 549, service des comptes 179, API RH 52, API Finance 51 (fiches de recette, non relancés ici) | tous verts | 🟢 |
| Tests d'interface | CRM 857, RH 33, Administration 26, Finance 12 (recette D219, 2026-12-12) | tous verts | 🟢 |
| Violations d'architecture | 0 (recette D219, 2026-12-12) | 0 | 🟢 |
| Vulnérabilités hautes (dépendances) | 0 au retriage du 2026-11-24 (D78) | 0 | 🟢 (moyennes acceptées : D6, D190) |
| Dette technique | 224 entrées numérotées ; ouvertes récentes : D191 à D218, D224 (restructuration, lot des comptes, Finance) ; D219 à D223 soldées le 2026-12-12 ; trois bloquantes pour la production | suivie, avec propriétaire | 🟠 |
| Décisions architecture | 24 ADR (dernière : ADR-0024, plateforme Finance) | — | 🟠 trace écrite attendue |
| Rapports journaliers | aucun entre le 2026-10-23 et le 2026-12-06 | un par jour travaillé | 🔴 rattrapage partiel ; rapports des 2026-12-07, 08, 10, 11 et 12 (les deux derniers reconstitués le 2026-12-14) |
| Déploiement, sauvegardes éprouvées, supervision | non | oui avant production | 🔴 |

## 6. Risques et points d'attention

| # | Risque | Probabilité | Impact | Réponse |
|---|---|---|---|---|
| 1 | **Charge** : service des comptes à extraire, trois applications, au moins deux bases, sauvegardes et supervision, pour un développeur seul (R9) | Élevée | **Élevé** | Préprod limitée à identité, Administration et RH (CAD-PP-1 B), dont le code est livré ; aucune date annoncée |
| 2 | **Validation orale seulement** de l'architecture (D82) : un désaccord découvert après le début du chantier coûterait cher et n'aurait pas de trace | Moyenne | **Élevé** | **Risque assumé** par la Direction produit (D83, 2026-12-07) : le DG est tenu informé des avancées |
| 3 | **Périmètre RH** décidé avant de consulter la RH (D81, D191) | Faible | Moyen | Jet présenté à la DGA le 2026-12-04, trois spécifications consignées (D83, D84) ; la RH n'est représentée que par la DGA pour le moment |
| 4 | **Dépendances externes** : DNS (question 10), serveur, Microsoft 365 | Certaine | **Élevé** | Chacune bloque la préprod sans que le code soit en cause ; à suivre au livrable 4, § 6 |
| 5 | **Écrans RH en double** dans `apps/web` et `apps/hr-web` (D193) | Certaine | Moyen | Retirer les écrans RH du CRM à la mise en production de la plateforme RH ; de même, deux gestions des comptes coexistent (application d'origine et service des comptes) jusqu'au lot CRM (D88) |
| 6 | Validation juridique (audit 10 ans, données personnelles) | Moyenne | Élevé (conformité) | D11, avant la production |
| 7 | Antivirus absent (D42) | Certaine | Élevé | Bloquant pour la production, à solder ou requalifier en fin de préprod |
| 8 | Suivi documentaire en retard (rapports journaliers, livrables, Gantt) | Constatée | Moyen | Rattrapage du 2026-12-07 ; `pnpm report:close` en fin de journée |

## 7. Décisions attendues de la direction

| Décision | À prendre avant | Recommandation |
|---|---|---|
| **Question 10** : sous-domaines et certificats (PP-Q2) | installation de la préprod | Désigner qui et quand |
| Confirmer MGR-2, MGR-4 à MGR-6 (valeurs par défaut de D84 ; les 30 jours **ouvrés** sont décidés depuis le 2026-12-07) | mise en production de la RH | Voir l'[arbitrage](../cadrages/rh/ARBITRAGE-PROFIL-MANAGER-RH.md) |
| ~~CAD-PP-1 à 5, IW-1 à IW-7~~ | — | Tranchées le 2026-12-08 (D85, D86) |
| Confirmer les valeurs par défaut du lot des comptes (D89 à D92, D94) | mise en production de la préprod | Voir le registre |
| Confirmer les valeurs par défaut de la Finance : garanties comptables (D101), droits du contrôle d'intégrité (D103), bandeau d'alerte (D104) | suite de R1 | Voir le registre |
| Serveur (PP-Q5) | installation de la préprod | Choix et achat par la direction |
| Retour du responsable des affaires financières (questionnaire, plan de comptes rapproché, pièces P1 à P4) et du RCCI | étape R1 de Finance | Remettre la note, le questionnaire et le plan rapproché (D99) |
| Validation juridique (D11), revue de `SECURITY.md` (D12) | production | En parallèle |
| Défauts « à confirmer » du registre (D29 à D50, D59, D64, D67 à D69…) | au fil des lots | Les confirmer par lot |

## 8. Prochains pas proposés

| Ordre | Étape | Objet | Pré-requis |
|---|---|---|---|
| 1 | ~~Présentation du jet RH~~ | Faite le 2026-12-04 (D83) | — |
| 1 bis | ~~Lot RH du manager d'équipe~~ | Fait (RH-5, 2026-12-07) | — |
| 2 | ~~Décisions de la préprod~~ | Tranchées (D85, D86) | — |
| 3 | ~~Lot des comptes~~ | Fait (CPT-0 à CPT-4b, 2026-12-08 au 2026-12-11) | — |
| 4 | **Préproduction** : essai d'ensemble (CPT-5), Administration et plateforme RH sur données fictives | Installation sur le serveur | **Serveur (PP-Q5), sous-domaines (PP-Q2)** |
| 5 | **Finance V1** : socle comptable et dépenses | Étapes R1 à R5 (D97), lot R0 fait | Retour du responsable des affaires financières (P1 à P4) et du RCCI |
| 6 | CRM et Assets sur l'identité commune | Suite de l'ordre de D82 | Lots 3 à 5 |

---

## 9. Où trouver quoi

| Besoin | Document |
|---|---|
| Récapitulatif détaillé des réalisations | [01-RECAPITULATIF-REALISATIONS.md](01-RECAPITULATIF-REALISATIONS.md) |
| Comprendre l'organisation du code | [02-GUIDE-DU-CODE.md](02-GUIDE-DU-CODE.md) |
| Rôle de chaque fonction | [03-INDEX-DES-FONCTIONS.md](03-INDEX-DES-FONCTIONS.md) |
| Historique session par session, actions en attente | [04-SUIVI-DES-SESSIONS.md](04-SUIVI-DES-SESSIONS.md) |
| Décisions, dette, risques | `QUESTIONS-ET-DECISIONS.md`, `TECH-DEBT.md`, `RISKS.md` |
| Restructuration et préprod | `docs/cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md`, `docs/adr/0020-…`, `docs/adr/0021-…` |

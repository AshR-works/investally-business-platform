# Livrable 5 — État d'avancement et tableau de bord

**Projet** : Investally Business Platform · **Date** : 2026-12-07 (remplace la version du 2026-11-02 ; la photographie initiale du 2026-10-21 reste lisible dans l'historique Git de ce fichier) · **Statut global** : 🟢 CRM, Investudy et RH livrés dans le monolithe · 🟠 restructuration en plateformes séparées décidée, pas commencée · 🔴 décisions et dépendances externes à débloquer

> Ce tableau répond à trois questions : **où en est-on, qu'est-ce qui nous freine, et qu'est-ce que la direction doit décider.** Sources : historique Git (fusions et étiquettes), recettes, registre des décisions (`QUESTIONS-ET-DECISIONS.md`, jusqu'à D82), dette technique (`TECH-DEBT.md`, jusqu'à D199) et cadrages de `docs/cadrages/`.

---

## 1. Synthèse en dix lignes

1. **59 étiquettes `…-validated`** dans le dépôt, auxquelles s'ajoutent des lots fusionnés par pull request sans étiquette (S5.3a à S5.3c, V1, environnement local : voir le livrable 4, § 1bis).
2. Le **socle d'accès** est complet : comptes, connexion, second facteur, rôles et portées, invitations, mot de passe oublié, sessions, audit, exports d'administration (D66).
3. Le **module commercial** est terminé depuis le 2026-11-05 (S4.0 à S4.4c), la navigation par domaines depuis le 2026-11-09 (N1 à N6).
4. **Investudy** est terminé depuis le 2026-11-24 : catalogue, sessions, apprenants et inscriptions, clôture et présences, évaluations et seuils, certificats et attestations (S5.1 à S5.3c).
5. La **RH** est livrée dans le CRM (RH-1 à RH-4 : annuaire, organigramme, absences et congés, contrats, parcours, présences déclaratives).
6. La **V1** (accès et RH, `RELEASED_DOMAINS = iam,hr`) est prête à déployer depuis le 2026-11-10 (images, composition de production, sauvegardes), mais **aucun serveur** n'existe (PP-Q5).
7. **Restructuration** : la Direction générale a validé **oralement** le 2026-12-03 une identité commune et quatre plateformes séparées (RH, Finances, CRM avec Investudy, Assets) plus une application Administration (D81, D82, ADR-0020, ADR-0021). Le **jet RH** (`apps/hr-web`, `packages/ui`) a été présenté le 2026-12-04 à la DGA, qui représente la RH : jet validé avec trois spécifications (congés de 30 jours par an, profil « Manager d'équipe » décidé en option C par D84, contrats et parcours retirés ; les présences reviennent) ; la trace écrite de la validation du DG n'est plus exigée (D83).
8. **Finance** : solution propre décidée (D80, ADR-0019). Réunion avec le responsable des affaires financières et le RCCI le 2026-12-07 (Investally travaille comme si l'agrément COSUMAF était acquis) ; cahier des charges du responsable des affaires financières reçu le 2026-12-08. **La V1 réunit le socle comptable OHADA et les dépenses** (D96, ADR-0023, 2026-12-08) ; [registre des exigences](../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) ouvert. Construction dans l'ordre du RAF, étapes R1 à R5 (D97) ; plateforme séparée `finance-api` et `finance-web`, huit rôles et socle de séparation des tâches (D98, ADR-0024). **Lot R0 (cadrage technique) en cours, aucun code** : la première étape attend les pièces P1 à P4 du RAF (le plan de comptes reçu le 2026-12-11 ne convient pas, [FINANCE-11](../cadrages/finance/FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md)) et les réponses du RCCI.
9. **Qualité** : CI verte sur `main` (contrôles `verify` et `images`, dernière exécution le 2026-12-03). Relevé du 2026-12-07 lors de la préparation de la nouvelle machine : types et architecture sans erreur, **1 561 tests unitaires** et **547 tests d'intégration** verts (chiffres non relancés pour cette mise à jour).
10. **Prochaine étape** : le lot RH du manager d'équipe (D84) et, de votre côté, CAD-PP-1 à 5 et IW-1 à IW-7, puis démarrer la préproduction (identité commune, Administration, RH). Aucune date n'est annoncée (risque de charge, § 6).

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
| 12 bis | Profil « Manager d'équipe », présences reprises, congés à 30 jours (D83, D84) | RH | ⏳ décidé, à construire |
| 13 | Préproduction : identité commune, Administration, RH | Identité, RH | ⏳ (décisions CAD-PP et IW attendues) |
| 14 | Finance V1 : socle comptable SYSCOHADA et dépenses (D96 à D98) | Finance | ⏳ (lot R0, cadrage technique, en cours) |
| 15 | S6 Tableaux de bord et indicateurs | CRM | ⏳ |
| 16 | Stocks / Assets | Assets | ⏳ |
| 17 | S7 Durcissement et mise en production | — | ⤳ repris par le cadrage de la préprod et l'ordre de D82 |
| 18 | Final (stratégie .NET, dette, recommandation) | — | ⏳ |

> **Commentaire** — Le plan initial (une seule application, puis S6 et S7) ne décrit plus la suite : depuis D81 et D82, la suite se lit dans [CADRAGE-PREPROD-IDENTITE-ET-RH](../cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md). `GANTT-PROJET.md` et `RESTE-A-FAIRE-DEVELOPPEMENT.md` datent d'avant la restructuration et doivent être revus.

## 3. Avancement par bloc

| Bloc | Contenu | État |
|---|---|---|
| **A. Fondations** | Cadrage, squelette, données, audit | 🟢 terminé |
| **B. Identité et accès** | Authentification, MFA, droits, administration, mot de passe oublié, exports | 🟢 terminé dans le monolithe ; 🟠 identité commune à construire (D82) |
| **C. Services transverses** | Documents, envoi des e-mails | 🟢 livrés ; antivirus absent (D42, bloquant pour la production) |
| **D. CRM commercial** | Entreprises, contacts, offres, rendez-vous, opportunités, agréments, ambassadeurs, commissions | 🟢 terminé |
| **E. Investudy** | Catalogue, sessions, inscriptions, suivi pédagogique, certifications | 🟢 terminé |
| **F. RH** | Annuaire, organigramme, absences, contrats, parcours, présences | 🟢 dans le CRM ; 🟡 plateforme séparée en jet, validé par la DGA (D83) |
| **G. Finance** | V1 : budgets, dépenses et socle comptable SYSCOHADA (D96) ; V2 : automatismes, fiscalité, états financiers | 🟠 cadrage seulement |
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
| Application RH séparée avec la même connexion (jet, organigramme et absences) | ✅ jet | fiche de test `jet-rh`, présentation du 2026-12-04 (D83) ; une session commune aux deux applications en local (D196) |
| Envoyer de vrais e-mails | ❌ **non testé** | relais Google décidé (D62), prérequis DNS et serveur absents |
| Tableaux de bord et indicateurs | ⏳ | S6 |
| Finance | ⏳ | cadrage |

## 5. Indicateurs de santé

| Indicateur | Valeur | Seuil visé | État |
|---|---|---|---|
| CI sur `main` | verte (5 dernières exécutions, la dernière le 2026-12-03) | verte | 🟢 |
| Tests unitaires API | 1 561 verts (relevé du 2026-12-07, non relancé ici) | tous verts | 🟢 |
| Tests d'intégration API (base jetable) | 547 verts (relevé du 2026-12-07, non relancé ici) | tous verts | 🟢 |
| Tests d'interface | non recomptés pour cette mise à jour | tous verts | — |
| Violations d'architecture | 0 (relevé du 2026-12-07) | 0 | 🟢 |
| Vulnérabilités hautes (dépendances) | 0 au retriage du 2026-11-24 (D78) | 0 | 🟢 (moyennes acceptées : D6, D190) |
| Dette technique | 199 entrées numérotées ; ouvertes récentes : D191 à D198 (jet RH et restructuration) | suivie, avec propriétaire | 🟠 |
| Décisions architecture | 21 ADR (dernière : ADR-0021, validation orale) | — | 🟠 trace écrite attendue |
| Rapports journaliers | aucun entre le 2026-10-23 et le 2026-12-06 | un par jour travaillé | 🔴 rattrapage partiel le 2026-12-07 |
| Déploiement, sauvegardes éprouvées, supervision | non | oui avant production | 🔴 |

## 6. Risques et points d'attention

| # | Risque | Probabilité | Impact | Réponse |
|---|---|---|---|---|
| 1 | **Charge** : service des comptes à extraire, trois applications, au moins deux bases, sauvegardes et supervision, pour un développeur seul (R9) | Élevée | **Élevé** | Préprod limitée à identité, Administration et RH (CAD-PP-1 B) ; aucune date annoncée |
| 2 | **Validation orale seulement** de l'architecture (D82) : un désaccord découvert après le début du chantier coûterait cher et n'aurait pas de trace | Moyenne | **Élevé** | **Risque assumé** par la Direction produit (D83, 2026-12-07) : le DG est tenu informé des avancées |
| 3 | **Périmètre RH** décidé avant de consulter la RH (D81, D191) | Faible | Moyen | Jet présenté à la DGA le 2026-12-04, trois spécifications consignées (D83, D84) ; la RH n'est représentée que par la DGA pour le moment |
| 4 | **Dépendances externes** : DNS (question 10), serveur, Microsoft 365 | Certaine | **Élevé** | Chacune bloque la préprod sans que le code soit en cause ; à suivre au livrable 4, § 6 |
| 5 | **Écrans RH en double** dans `apps/web` et `apps/hr-web` (D193) | Certaine | Moyen | Retirer les écrans RH du CRM à la mise en production de la plateforme RH |
| 6 | Validation juridique (audit 10 ans, données personnelles) | Moyenne | Élevé (conformité) | D11, avant la production |
| 7 | Antivirus absent (D42) | Certaine | Élevé | Bloquant pour la production, à solder ou requalifier en fin de préprod |
| 8 | Suivi documentaire en retard (rapports journaliers, livrables, Gantt) | Constatée | Moyen | Rattrapage du 2026-12-07 ; `pnpm report:close` en fin de journée |

## 7. Décisions attendues de la direction

| Décision | À prendre avant | Recommandation |
|---|---|---|
| **Question 10** : sous-domaines et certificats (PP-Q2) | installation de la préprod | Désigner qui et quand |
| Confirmer MGR-2, MGR-4 à MGR-6 (valeurs par défaut de D84 ; les 30 jours **ouvrés** sont décidés depuis le 2026-12-07) | recette du lot manager | Voir l'[arbitrage](../cadrages/rh/ARBITRAGE-PROFIL-MANAGER-RH.md) |
| **CAD-PP-1 à CAD-PP-5** (contenu de la préprod, isolation des bases, e-mails, critère de fin, données) | lot des comptes | B, C, B, C, A ([cadrage](../cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md)) |
| **IW-1 à IW-7** (interfaces web, dont comptes d'administration et compte de secours) | lot des comptes | Recommandations de l'[arbitrage](../cadrages/plateformes-et-identite/ARBITRAGE-INTERFACES-WEB.md) |
| Serveur (PP-Q5) | installation de la préprod | Choix et achat par la direction |
| Consultation Finance (responsable des affaires financières, RCCI) | lot Finance | Remettre les documents à valider |
| Validation juridique (D11), revue de `SECURITY.md` (D12) | production | En parallèle |
| Défauts « à confirmer » du registre (D29 à D50, D59, D64, D67 à D69…) | au fil des lots | Les confirmer par lot |

## 8. Prochains pas proposés

| Ordre | Étape | Objet | Pré-requis |
|---|---|---|---|
| 1 | ~~Présentation du jet RH~~ | Faite le 2026-12-04 (D83) | — |
| 1 bis | **Lot RH du manager d'équipe** | Onzième rôle, portée par l'organigramme, présences dans `apps/hr-web`, congés à 30 jours (D84) | Aucun : peut démarrer |
| 2 | Décisions de la préprod | CAD-PP-1 à 5, IW-1 à IW-7 | Votre arbitrage |
| 3 | **Lot des comptes** | Identité commune : un compte, une session par plateforme | Étape 2 |
| 4 | Application Administration et plateforme RH | Préprod sur données fictives | Lot 3, serveur, DNS |
| 5 | Finance V1 : socle comptable et dépenses | Étapes R1 à R5 (D97) | Consultation du responsable des affaires financières et du RCCI |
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

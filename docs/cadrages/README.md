# Cadrages des prochaines sessions

**Date** : 2026-10-21 · **Statut des documents** : **décidés le 2026-10-21** (les 11 recommandations ont été retenues par la direction produit) · **Méthode** : [METHODE-D-ARBITRAGE.md](../METHODE-D-ARBITRAGE.md) (options comparées, recommandation, décision laissée à la direction produit).

Chaque cadrage dit **ce que la session fait et ne fait pas**, **l'état de départ vérifié**, **les décisions à prendre** (avec options, grille calculée, risques, dette, recommandation) et **les critères de réussite**. Les décisions sont prises ; la réalisation démarre par H1.

## Sommaire par thème

Les documents sont rangés dans un dossier par thème (sections ci-dessous, dans le même ordre). Un nouveau cadrage va dans le dossier de son thème et reçoit une ligne ici.

| Dossier | Contenu | Documents |
|---|---|---|
| `plateformes-et-identite/` | Restructuration en plateformes, identité commune, Administration, préproduction | 11 |
| `rh/` | Module RH, jet de l'application RH, manager d'équipe, badge | 8 |
| `finance/` | Application Finance : cadre réglementaire, réunion et retours du RAF, périmètre de la V1, arbitrages | 23 |
| `crm-et-investudy/` | Module commercial, Investudy (sessions, inscriptions, suivi pédagogique), productions des analystes | 7 |
| `socle-et-ux/` | Premières sessions (H1, H2, S3.6, cadrage UX : ordre DEC-005, « Alternatif 1 »), recettes UX, jeu de données, environnements de test | 10 |
| `mise-en-production/` | Plan de mise en production de la V1, accès et DNS | 2 |

## Plateformes et identité commune (`plateformes-et-identite/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| — | **Arbitrage** architecture de la restructuration (intranet, quatre applications) | [ARBITRAGE-ARCHITECTURE-RESTRUCTURATION.md](plateformes-et-identite/ARBITRAGE-ARCHITECTURE-RESTRUCTURATION.md) | Options A à D, 5 sous-décisions : **A et B écartées de fait (D82, 2026-12-03)** ; organisation du code à trancher |
| — | **Arbitrage** adressage et isolation des applications (une adresse ou plusieurs) | [ARBITRAGE-ADRESSAGE-ET-ISOLATION-DES-APPLICATIONS.md](plateformes-et-identite/ARBITRAGE-ADRESSAGE-ET-ISOLATION-DES-APPLICATIONS.md) | **Option 3 retenue par la Direction générale (D82, 2026-12-03)** ; sous-décisions ouvertes (DNS, hébergement) |
| — | **Arbitrage** parcours d'entrée aux applications (connexion commune, liens propres) | [ARBITRAGE-PARCOURS-D-ENTREE-AUX-APPLICATIONS.md](plateformes-et-identite/ARBITRAGE-PARCOURS-D-ENTREE-AUX-APPLICATIONS.md) | **Option C retenue par la Direction générale (D82, 2026-12-03)**, une session par plateforme ; sous-décisions dans l'arbitrage des interfaces web |
| — | **Arbitrage** administration et supervision transverses des plateformes (Super administrateur unique ou fonctions séparées) | [ARBITRAGE-ADMINISTRATION-ET-SUPERVISION-DES-PLATEFORMES.md](plateformes-et-identite/ARBITRAGE-ADMINISTRATION-ET-SUPERVISION-DES-PLATEFORMES.md) | **Option C retenue par la Direction générale (D82, 2026-12-03)** ; comptes d'administration en arbitrage (IW-6) |
| — | **Arbitrage** échanges et événements entre les plateformes (informations transversales, audit, indicateurs, notifications) | [ARBITRAGE-ECHANGES-ET-EVENEMENTS-ENTRE-PLATEFORMES.md](plateformes-et-identite/ARBITRAGE-ECHANGES-ET-EVENEMENTS-ENTRE-PLATEFORMES.md) | **Échanges sur liste fermée retenus par la Direction générale (D82, 2026-12-03)** ; mécanisme (B ou C) à trancher |
| — | **Arbitrage** interfaces web de la restructuration (un seul Next.js ou plusieurs) et sens de la connexion commune | [ARBITRAGE-INTERFACES-WEB.md](plateformes-et-identite/ARBITRAGE-INTERFACES-WEB.md) | Options A à D ; **D retenue** par la Direction produit le 2026-12-03 ; sous-décisions IW-1 à IW-7 **à trancher** ; à consigner au registre |
| — | **Rapport** pour l'entretien avec la Direction générale : état, retours, propositions et huit décisions à prendre | [RAPPORT-DG-ETAT-ET-DECISIONS.md](plateformes-et-identite/RAPPORT-DG-ETAT-ET-DECISIONS.md) | Document de travail (2026-11-25) |
| — | **Schéma annoté** de l'architecture : actuelle et cible proposée, avec ce qui change | [SCHEMA-ARCHITECTURE-RESTRUCTURATION.md](plateformes-et-identite/SCHEMA-ARCHITECTURE-RESTRUCTURATION.md) | Synthèse, rien de décidé (2026-11-25) |
| — | **Cadrage** préproduction : identité commune et plateforme RH | [CADRAGE-PREPROD-IDENTITE-ET-RH.md](plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md) | CAD-PP-1 à 5 (**à trancher**, 2026-12-03) |
| — | Arbitrage — CPT-4 : administration séparée (comptes d'administration, validation à deux, superviseur, compte de secours) | [ARBITRAGE-CPT-4-ADMINISTRATION-SEPAREE.md](plateformes-et-identite/ARBITRAGE-CPT-4-ADMINISTRATION-SEPAREE.md) | Voir le document (2026-12-10) |
| — | Lot des comptes : identité commune, Administration et plateforme RH séparée | [LOT-COMPTES-IDENTITE-COMMUNE.md](plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) | Voir le document (2026-12-08) |

## RH (`rh/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| — | **Analyse** des dépendances du module RH avant la séparation | [ANALYSE-DEPENDANCES-RH.md](rh/ANALYSE-DEPENDANCES-RH.md) | Manière de ne pas reprendre à décider (2026-11-27) |
| — | **Arbitrage** jet de l'application RH à présenter aux Ressources humaines (application séparée ou statu quo en mode V1) | [ARBITRAGE-JET-RH.md](rh/ARBITRAGE-JET-RH.md) | **Décidé : A et D** (2026-12-03) |
| — | **Arbitrage** profil « Manager d'équipe » de l'application RH (droits par la seule relation d'organigramme, nouveau rôle sur la hiérarchie des comptes, ou nouveau rôle sur l'organigramme RH) | [ARBITRAGE-PROFIL-MANAGER-RH.md](rh/ARBITRAGE-PROFIL-MANAGER-RH.md) | **Décidé : C** (2026-12-07, D84) |
| — | **Plan du lot RH-5** : manager d'équipe (rôle et droits, présences dans l'application RH, congés à 30 jours ouvrés) | [LOT-RH-5-MANAGER-EQUIPE.md](rh/LOT-RH-5-MANAGER-EQUIPE.md) | Ouvert (2026-12-07) |
| — | **Présentation** du jet RH aux Ressources humaines : lancement, comptes fictifs, déroulé, questions | [JET-RH-PRESENTATION.md](rh/JET-RH-PRESENTATION.md) | Fiche de questions à remplir avec la RH (2026-12-03) |
| — | **Arbitrage** badge de traçage des entrées et sorties des locaux | [ARBITRAGE-BADGE-ACCES-LOCAUX.md](rh/ARBITRAGE-BADGE-ACCES-LOCAUX.md) | BAD-1 décidé (option B, D45) ; BAD-2 à BAD-7 : valeurs par défaut à confirmer (2026-11-05) |
| — | Cadrage — section Ressources humaines (RH) | [CADRAGE-RH.md](rh/CADRAGE-RH.md) | Voir le document (2026-11-09) |
| — | Cadrage — la section RH « complète » | [CADRAGE-RH-COMPLETE.md](rh/CADRAGE-RH-COMPLETE.md) | Voir le document (2026-11-10) |

## Finance (`finance/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| — | **Arbitrage** Finance : construire ou acheter le cœur comptable | [ARBITRAGE-FINANCE-CONSTRUIRE-OU-ACHETER.md](finance/ARBITRAGE-FINANCE-CONSTRUIRE-OU-ACHETER.md) | **Décidé : C** (D80, 2026-11-26) |
| — | **Finance** : référentiel réglementaire et architecture cible, version 0 | [Référentiel](finance/FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md) · [Architecture](finance/FINANCE-02-ARCHITECTURE-CIBLE.md) | Proposition à valider (2026-11-26) |
| — | **Questions** à la Direction générale sur l'application Finance (une page à remplir) | [QUESTIONS-DG-APPLICATION-FINANCE.md](finance/QUESTIONS-DG-APPLICATION-FINANCE.md) | En attente de réponses (2026-11-26) |
| — | **Questions** au responsable des affaires financières sur l'application Finance | [QUESTIONS-RESPONSABLE-FINANCIER-APPLICATION-FINANCE.md](finance/QUESTIONS-RESPONSABLE-FINANCIER-APPLICATION-FINANCE.md) | En attente de réponses (2026-11-26) |
| — | **Finance** : documents à faire valider par le responsable des affaires financières | [FINANCE-03-DOCUMENTS-A-VALIDER.md](finance/FINANCE-03-DOCUMENTS-A-VALIDER.md) | Liste de travail à valider (2026-11-26) |
| — | **Finance** : inventaire documentaire de la gestion comptable et fiscale | [FINANCE-04-INVENTAIRE-DOCUMENTAIRE.md](finance/FINANCE-04-INVENTAIRE-DOCUMENTAIRE.md) | Propositions à corriger (2026-11-26) |
| — | **Finance** : note d'écart et d'orientation sur le cahier des charges du responsable des affaires financières (transposition OHADA, CEMAC, Cameroun ; points propres au contexte africain ; **arbitrage du périmètre de la V1**, options A à C) | [FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md](finance/FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md) · [registre des exigences](../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) | **Décidé : option C** (D96, ADR-0023, 2026-12-08) ; en attente du RCCI |
| — | **Note au responsable des affaires financières** : contenu de la V1 sur la base de l'option C, adaptations OHADA, V2 et suite, réponses, documents et validations attendus | [FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md](finance/FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md) | À transmettre ; en attente de son retour (2026-12-08) |
| — | **Fiches de séance** de la réunion Finance du 2026-12-07 (une page chacune) | [RCCI](finance/FICHE-RCCI-REUNION-FINANCE-2026-12-07.md) · [responsable des affaires financières](finance/FICHE-RESPONSABLE-FINANCIER-REUNION-FINANCE-2026-12-07.md) | À remplir en séance |
| — | **Cadrage** Finance, première tranche : budgets et dépenses | [CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md](finance/CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) | Valeurs par défaut à confirmer (2026-11-26) |
| — | **Réunion** Finance avec le responsable des affaires financières et le RCCI : ordre du jour, règles de gestion à valider, questions de contrôle interne, relevé de décisions | [REUNION-FINANCE-2026-12-07.md](finance/REUNION-FINANCE-2026-12-07.md) | Dossier pour la séance du 2026-12-07 |
| — | **Arbitrage** emplacement et calendrier de la tranche budgets et dépenses | [ARBITRAGE-FINANCE-EMPLACEMENT-PREMIERE-TRANCHE.md](finance/ARBITRAGE-FINANCE-EMPLACEMENT-PREMIERE-TRANCHE.md) | Options A à C (2026-11-26) ; **dépassé** par D82 (plateforme séparée) et D96 (contenu de la V1) |
| — | **Finance** : cahier de paramétrage et cas de test du RAF (11 décembre), confrontés à la V1 de D96 : correspondance avec le registre des exigences, quatre écarts, harmonisations | [FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md](finance/FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) | À relire par le RAF (2026-12-11) |
| — | **Finance** : plan de releases R0 à R8 (V1 en six releases, V2 en trois) | [FINANCE-08-PLAN-DE-RELEASES.md](finance/FINANCE-08-PLAN-DE-RELEASES.md) | Retenu (D97, 2026-12-11) |
| — | **Arbitrage** Finance : ordre de construction de la V1 (F-1) et placement des indispensables du RAF (F-2) | [ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md](finance/ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md) | **Décidé : F-1 B, F-2 C** (D97, 2026-12-11) |
| — | **Plan du lot Finance R0** : cadrage technique de la plateforme Finance (architecture, modèle de données, rôles, note au RAF) | [LOT-FINANCE-R0-CADRAGE-TECHNIQUE.md](finance/LOT-FINANCE-R0-CADRAGE-TECHNIQUE.md) | Ouvert (2026-12-11) ; FR0-1 à FR0-3 décidées (D98) |
| — | **Finance** : modèle de données de la V1 (tables par module, invariants, chaînage) | [FINANCE-09-MODELE-DE-DONNEES.md](finance/FINANCE-09-MODELE-DE-DONNEES.md) | Validé (FR0-1, D98, 2026-12-11) |
| — | **Arbitrage** Finance : rôles (FR0-2) et séparation des tâches (FR0-3) | [ARBITRAGE-FINANCE-ROLES-ET-SEPARATION-DES-TACHES.md](finance/ARBITRAGE-FINANCE-ROLES-ET-SEPARATION-DES-TACHES.md) | **Décidé : FR0-2 B, FR0-3 C** (D98, 2026-12-11) |
| — | **Note au responsable des affaires financières** : décisions prises sur ses documents, harmonisations H1 à H7, pièces P1 à P11, profils proposés | [FINANCE-10-NOTE-AU-RAF-HARMONISATIONS-ET-PIECES.md](finance/FINANCE-10-NOTE-AU-RAF-HARMONISATIONS-ET-PIECES.md) | À envoyer par la Direction produit (2026-12-11) |
| — | **Finance** : contrôle du plan de comptes reçu le 2026-12-11 (candidat à la pièce P1) : 16 écarts sur 38 comptes indispensables, pas de rubriques | [FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md](finance/FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md) | Constat (2026-12-11) ; P1 à redemander |
| — | **Finance** : état des contradictions entre les documents du RAF, nos décisions et nos propres documents (5 + 7 + 6 points) | [FINANCE-12-ETAT-DES-CONTRADICTIONS.md](finance/FINANCE-12-ETAT-DES-CONTRADICTIONS.md) | Constat (2026-12-11) ; B1 et B2 à soumettre au RAF |
| — | **Finance** : fiche au RAF, six règles déjà en place à confirmer (périodes et exercices, numérotation, protection des écritures validées, contrôle de nuit, bandeau d'alerte ; D101, D103, D104) | [FINANCE-13-FICHE-RAF-VALEURS-A-CONFIRMER.md](finance/FINANCE-13-FICHE-RAF-VALEURS-A-CONFIRMER.md) | À remettre au RAF (2026-12-14) ; points 4 à 6 aussi au RCCI |

## CRM et Investudy (`crm-et-investudy/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| — | **Arbitrage** données de l'API des entreprises | [ARBITRAGE-API-DONNEES-ENTREPRISES.md](crm-et-investudy/ARBITRAGE-API-DONNEES-ENTREPRISES.md) | ARB-API-1 à 4 (**décidés le 2026-10-21**, C, A, A, A) |
| — | **Feuille de décision** : décisions en attente (commission, payeur, constat du paiement, opportunités, réattribution, confirmations, dossiers externes, contrôle interne, formateurs) | [ARBITRAGE-DECISIONS-EN-ATTENTE.md](crm-et-investudy/ARBITRAGE-DECISIONS-EN-ATTENTE.md) | FD-1 à FD-11 (**à trancher**, 2026-11-02) |
| — | **Arbitrage** productions des analystes (Streamlit) : lien avec la plateforme | [ARBITRAGE-PRODUCTIONS-ANALYSTES.md](crm-et-investudy/ARBITRAGE-PRODUCTIONS-ANALYSTES.md) | ARB-ANA-1 à 5 (**à trancher**, 2026-11-25) |
| — | Arbitrage — S5.2b : apprenants et inscriptions | [ARBITRAGE-INSCRIPTIONS-S5-2B.md](crm-et-investudy/ARBITRAGE-INSCRIPTIONS-S5-2B.md) | Voir le document (2026-11-07) |
| — | Arbitrage — S5.2 : sessions de formation, apprenants et inscriptions | [ARBITRAGE-SESSIONS-ET-INSCRIPTIONS-S5-2.md](crm-et-investudy/ARBITRAGE-SESSIONS-ET-INSCRIPTIONS-S5-2.md) | Voir le document (2026-11-06) |
| — | Arbitrage — S5.3, suivi pédagogique d'Investudy | [ARBITRAGE-S5-3-SUIVI-PEDAGOGIQUE.md](crm-et-investudy/ARBITRAGE-S5-3-SUIVI-PEDAGOGIQUE.md) | Voir le document (2026-11-12) |
| — | Cadrage — Observations de validation, cohérence UX et administration du module Formation | [CADRAGE-FORMATION-ADMINISTRATION-ET-OBSERVATIONS.md](crm-et-investudy/CADRAGE-FORMATION-ADMINISTRATION-ET-OBSERVATIONS.md) | Voir le document (2026-11-05) |

## Socle et expérience utilisateur (`socle-et-ux/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| 1 | **H1** Habillage minimal et hub | [CADRAGE-H1-HABILLAGE-ET-HUB.md](socle-et-ux/CADRAGE-H1-HABILLAGE-ET-HUB.md) | CAD-H1-1 à 4 |
| 2 | **H2** Authentification complète et sessions | [CADRAGE-H2-AUTHENTIFICATION-ET-SESSIONS.md](socle-et-ux/CADRAGE-H2-AUTHENTIFICATION-ET-SESSIONS.md) | CAD-H2-1 à 3 |
| 3 | **S3.6** Documents | [CADRAGE-S3-6-DOCUMENTS.md](socle-et-ux/CADRAGE-S3-6-DOCUMENTS.md) | CAD-S36-1 à 3 (+ 3 questions) |
| 4 | **Cadrage UX** (5 écrans clés) | [CADRAGE-UX-5-ECRANS-CLES.md](socle-et-ux/CADRAGE-UX-5-ECRANS-CLES.md) | CAD-UX-1 (+ choix des 5 écrans) |
| 5+ | S4.1 à S4.4, S5, S6, Stocks, S7 | *Cadrages à produire au fil de l'eau* | — |
| — | **Observations de recette** : téléphones, fenêtres qui débordent, cohérence visuelle, jeu de données de démonstration | [OBSERVATIONS-VALIDATION-UX-ET-DONNEES-DE-TEST.md](socle-et-ux/OBSERVATIONS-VALIDATION-UX-ET-DONNEES-DE-TEST.md) | Analyse et plan (2026-11-03) ; tâches T1 à T4, points Q1 à Q9 à confirmer |
| — | Cadrage — navigation, cohérence entre modules et complétude des écrans (MVP) | [CADRAGE-NAVIGATION-ET-COMPLETUDE-MVP.md](socle-et-ux/CADRAGE-NAVIGATION-ET-COMPLETUDE-MVP.md) | Voir le document (2026-11-09) |
| — | Cadrage : retours de tests locaux UX-01 à UX-04 | [CADRAGE-RETOURS-TESTS-UX-01-A-04.md](socle-et-ux/CADRAGE-RETOURS-TESTS-UX-01-A-04.md) | Voir le document (2026-10-22) |
| — | Écart entre le mockup et l'application réelle | [ECART-MOCKUP-VS-REEL.md](socle-et-ux/ECART-MOCKUP-VS-REEL.md) | Voir le document (2026-10-21) |
| — | Cadrage — Jeu de données de démonstration complet | [CADRAGE-JEU-DE-DONNEES-DEMONSTRATION.md](socle-et-ux/CADRAGE-JEU-DE-DONNEES-DEMONSTRATION.md) | Voir le document (2026-11-05) |
| — | Arbitrage — Les environnements locaux de test : cinq dossiers séparés, ou un seul à seeds nommés ? | [ARBITRAGE-ENVIRONNEMENTS-DE-TEST.md](socle-et-ux/ARBITRAGE-ENVIRONNEMENTS-DE-TEST.md) | Voir le document (2026-11-14) |

## Mise en production (`mise-en-production/`)

| Ordre | Document | Fichier | Statut |
|---|---|---|---|
| — | Plan de mise en production — Investally Business Platform | [PLAN-DE-MISE-EN-PRODUCTION.md](mise-en-production/PLAN-DE-MISE-EN-PRODUCTION.md) | Voir le document (2026-11-05) |
| — | Fiche de rencontre avec la Direction générale — accès Google, DNS et exploitation de la V1 | [FICHE-RENCONTRE-DG-ACCES-ET-DNS.md](mise-en-production/FICHE-RENCONTRE-DG-ACCES-ET-DNS.md) | Voir le document (2026-11-10) |

## Recommandations en un coup d'œil
| Décision | Recommandation | Note |
|---|---|---|
| CAD-H1-1 Technique de style | A Tailwind v4 (essai isolé d'abord) | grille quasi à égalité avec B (3,62 / 3,67) |
| CAD-H1-2 Périmètre | A coque + hub | |
| CAD-H1-3 Contenu du hub | A actifs + « à venir » | pas de donnée fictive |
| CAD-H1-4 Recherche globale | A côté interface | |
| CAD-H2-1 Historique | A journal d'audit | vérifier les échecs rattachables |
| CAD-H2-2 Visibilité | A le sien uniquement | |
| CAD-H2-3 Découpage | B deux lots | |
| CAD-S36-1 Stockage | B port + disque local, S3 en S7.1 | dette à inscrire |
| CAD-S36-2 Antivirus | A base, antivirus en S7 (bloquant production) | |
| CAD-S36-3 Droits | A portée de l'objet propriétaire | |
| CAD-UX-1 Format | A atelier de 90 minutes | |

Ces recommandations ont été **retenues** le 2026-10-21. Les notes de chaque grille sont mon jugement avec les poids standard de la méthode (5, 5, 4, 4, 3) ; vous pouvez les modifier et je recalcule.

## Points hors cadrage qui restent ouverts (Étape 0 et suivants)
| Sujet | Bloque | Statut |
|---|---|---|
| Accès Microsoft 365 | Mise en production (S7.2) | Ajourné le 2026-10-21 (abonnement non réglé) |
| Deux SuperAdmins nommés | Mise en production | À fournir |
| Avis juridique : audit 10 ans, données personnelles (IP, appareils), suivi des performances (DEC-006) | S6.3 et H2b | À obtenir |
| Écoute avec un vrai lecteur d'écran (D31) | Recommandée avant H2 | Protocole prêt : `docs/accessibilite/PROTOCOLE-LECTEUR-D-ECRAN.md` |
| Précisions sur l'agrément | S4.4 | À préciser |
| D16 (MFA récent pour changement de responsable), périmètre de l'agenda, rôle Logistique, catégories d'incidents, durée d'historique | S4 à S6 | Ouverts |
| Logos SVG officiels, variante sombre | Mise en ligne | À fournir |

## Décision
Le 2026-10-21, la direction produit a retenu **toutes les recommandations** (réponse au lot de 11 décisions). Elles sont enregistrées dans `docs/QUESTIONS-ET-DECISIONS.md` (D19) et dans le plan.

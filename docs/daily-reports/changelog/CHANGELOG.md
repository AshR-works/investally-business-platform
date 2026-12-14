# Changelog

*Généré par `scripts/daily-report.mjs changelog` à partir de la section « Changelog du jour » de chaque rapport. Ne pas modifier ici : corrigez le rapport du jour puis régénérez.*

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; les dates sont celles du fuseau du projet (Africa/Douala).

## 2026-12-12

### Ajouts

- feat(finance): squelette de la plateforme Finance (R1a-1, D100) (`115abf0`)
- feat(finance): schéma comptable et garanties en base (R1a-2, D100) (`68db7e2`)
- feat(finance): contrôle d'intégrité de la chaîne tracé et planifié (D221) (`2b9c278`)

### Modifications

- docs: tenir CLAUDE.md à jour après D220 et D221 (`06d9853`)
- docs: CLAUDE.md, la V1 d'un bloc a aussi son rôle d'exécution (D222) (`f339fe0`)
- docs: CLAUDE.md, bandeau d'alerte d'intégrité de la Finance (D104) (`f8951db`)
- docs(finance): e-mail d'intégrité bloquant pour la production (D105) (`c05378b`)
- docs: CLAUDE.md, e-mail d'intégrité bloquant pour la production (D105) (`9a7aa54`)

### Corrections

- fix(deploy): rôle d'exécution des API distinct du propriétaire (D220) (`ab1e7a4`)
- fix(finance-web): exclure ses tests de l'image Docker (`4841a9b`)
- fix(deploy): rôle d'exécution pour l'API de la V1 d'un bloc (D222) (`0ffaa00`)
- fix(finance): bandeau d'alerte d'intégrité dans la Finance (D223) (`5f3ff7d`)

### Sécurité

- refactor(ui): styles et en-têtes de sécurité communs (D219) (`8d1a310`)

## 2026-12-11

### Ajouts

- feat(admin): supervision et compte de secours (CPT-4b) (`40cae06`)
- feat(comptes): champ info des comptes de démonstration (`f67081c`)

### Modifications

- docs: règle des captures de référence entre les grandes releases (`87b8967`)
- docs(finance): renuméroter la décision Finance en D95 (`de719ad`)
- docs: l'index des captures signale la supervision de CPT-4b (`87c4cae`)
- docs: aide-mémoire pour tester en local (`bdc0a54`)
- docs: reporter l'essai Docker (CPT-5) au serveur de préprod (D95) (`fba5714`)
- docs(finance): renuméroter la décision Finance en D96 (`1c7e3fa`)
- docs: générer les trois clients Prisma dans l'aide-mémoire local (`1014a34`)
- docs(cadrages): ranger les cadrages en dossiers par thème (`f5da129`)
- docs(finance): paramétrage et cas de test du RAF confrontés à D96 (`6999d05`)
- docs(finance): consigner D97, noyau comptable d'abord et placement ciblé (`342b512`)
- docs: pointer CLAUDE.md vers les cadrages rangés par thème (`33660b4`)
- docs(finance): cadrage technique R0 de la plateforme Finance (`129bb8e`)
- docs(finance): consigner D98, ADR-0024 accepté et rôles Finance (`6e6d5a1`)
- docs(finance): répartir les profils Finance pour l'effectif actuel (`b6eae7f`)
- docs(finance): schémas d'architecture des releases R1 à R5 (`9b2dd99`)
- docs(finance): contrôler le plan de comptes reçu pour la pièce P1 (`a7d3dba`)
- docs(finance): dresser l'état des contradictions entre les documents (`2719d6d`)
- docs(finance): aligner les documents antérieurs sur D82 et D96 à D98 (`092a931`)
- docs(finance): consigner D99, plan de comptes rapproché (option C) (`f9a4196`)
- docs: mettre à jour la partie Finance de CLAUDE.md (D96 à D99) (`235e897`)
- docs: décrire l'architecture par plateformes réellement en place (`5c6f9f7`)

## 2026-12-10

### Ajouts

- feat(comptes): socle du service des comptes, repris de l'API (CPT-1) (`0d7ced8`)
- feat(comptes): session par plateforme et interface interne (CPT-1) (`a167719`)
- feat(rh): API RH séparée, jetons vérifiés par clé publique (CPT-2) (`59fa102`)

### Modifications

- docs: rapport journalier du 2026-12-10 (CPT-1) (`81a0b4a`)

### Corrections

- fix(ci): nom d'étape du service des comptes entre guillemets (`755105e`)

## 2026-12-08

### Ajouts

- chore(deploy): gabarit Docker des plateformes séparées (D87) (`d1d9cb3`)

### Modifications

- docs: décisions de la préprod (D85) et des interfaces web (D86) (`9acc74a`)
- docs: rapport journalier du 2026-12-08 (décisions D85, D86) (`a983b43`)
- docs: captures des écrans livrés depuis S5.1, index et fiches d'écran (`29c0c51`)
- docs(tests): fiches d'écran 41 à 64 pour les écrans qui n'en avaient pas (`a14a9fd`)
- docs: décisions D87 (code, échanges, audit, hébergement) (`1138131`)
- docs: rapport journalier du 2026-12-08 (D87, gabarit Docker) (`63cf338`)
- docs(deploy): suivi des tâches Docker des plateformes séparées (`8089d59`)
- docs: plan du lot des comptes (identité commune et RH séparée) (`b2764e9`)
- docs: décisions LC-1 à LC-6 du lot des comptes (D88) (`e14ec06`)
- docs(cadrages): arbitrage du registre d'images des plateformes (`558897f`)
- docs: décision D88, images publiées par la CI (ADR-0023) (`3c966d1`)
- ci: essai des compositions des plateformes séparées (`362f027`)
- docs(finance): analyser les écarts du cahier des charges comptable (`4a9cd11`)
- refactor: paquets communs noyau, acces et audit (CPT-0) (`9d6bd84`)

### Sécurité

- feat(deploy): générateur de secrets des plateformes séparées (`ad780b8`)

## 2026-12-07

### Ajouts

- feat(hr): rôle Manager d'équipe pour les absences et présences (RH-5a) (`4cdd2a3`)
- feat(hr-web): écran Présences avec saisie du manager d'équipe (RH-5b) (`47009a4`)
- feat(hr): congés de 30 jours ouvrés par an et parcours Postman RH-5 (RH-5c) (`4295179`)
- Arbitrage du profil « Manager d'équipe » de l'application RH et décision D84 (option C)

### Modifications

- docs: remettre à jour le suivi au 2026-12-07 (`c02d052`)
- docs: rapport journalier du 2026-12-07 (reprise et rattrapage) (`89088ef`)
- docs: consigner D83 (jet RH validé, trace écrite de D82 levée) (`a4b5ab8`)
- docs: rapport journalier du 2026-12-07 (D83) (`ab734ae`)
- docs: consigner les spécifications de la DGA et D84 (manager d'équipe) (`9f3fb37`)
- docs: rapport journalier du 2026-12-07 (D84) (`4763aea`)
- docs: préciser D83 et D84 (rôle du manager, parcours écartés) (`01c4be2`)
- docs: rapport journalier du 2026-12-07 (précisions D84) (`c7d28bc`)
- docs: dossier de la réunion Finance du 2026-12-07 (`f4c7f55`)
- docs: consigner le décompte des congés en jours ouvrés (D83, D84) (`0e24842`)
- docs(finance): rappeler les contraintes OHADA, SYSCOHADA, CEMAC, COSUMAF (`bb9de47`)
- docs: rapport journalier du 2026-12-07 (jours ouvrés, contraintes Finance) (`b8d2d4b`)
- docs: plan du lot RH-5 (manager d'équipe) (`75a3047`)
- docs(hr): droits, recette et dettes de RH-5a (`673a11e`)
- docs: rapport journalier du 2026-12-07 (RH-5a) (`310a36b`)
- docs(hr): recette et fiche de test de RH-5b (`f987dd5`)
- docs: rapport journalier du 2026-12-07 (RH-5b) (`0a00852`)
- docs(hr): recette du lot RH-5, fiche de session et guide du jet (`88a847e`)
- Documents de suivi remis à jour au 2026-12-07 : `CLAUDE.md`, état d'avancement, suivi des sessions, en-tête du registre des décisions
- D83 consignée : jet RH validé par la DGA avec trois spécifications, trace écrite de D82 levée (registre, ADR-0021, cadrage de la préprod, présentation du jet, dette D191)

## 2026-10-22

### Ajouts

- H2a : écrans d'accès au nouveau style (A01 à A15) (`75ffde8`)
- H2b : page Sessions et connexions, recette et documentation (`a873d85`)
- S3.6 (API) : module Documents (versions immuables, SHA-256, stockage derrière un port, droits hérités de l'objet propriétaire) (`03fb1b6`)
- S3.6 : fiche entreprise minimale, panneau Documents, recette et documentation (`40452a5`)
- feat: pile locale persistante sans Docker et stratégie d'exécution (`ba035fc`)
- feat: un compte de démonstration par rôle (local, idempotent, interdit en production) (`dfe17d2`)

### Modifications

- docs: suivi mis à jour après validation de S3.6 (`72ed935`)
- docs: guide pratique d'exécution locale (`321c1b2`)
- docs: pages HTML de toute la documentation et index (`699d0c6`)
- docs: cadrage des retours de tests UX-01 à UX-04 (analyse avant implémentation) (`93fd498`)

### Corrections

- fix(ci): autoriser les scripts d'installation de PostgreSQL embarqué sous Linux et macOS (ERR_PNPM_IGNORED_BUILDS) (`ee4da53`)

### Sécurité

- H2a : test manquant sur les règles du mot de passe (mutant survivant tué) (`d29b053`)
- H2a : correction du test sur les règles du mot de passe (51/51, mutant tué) (`6264544`)
- H2a : code du second facteur en six cases (DDR-0009, remplace DDR-0008) (`1a59b96`)
- H2b (API) : historique des connexions et révocation des autres sessions (`c75044e`)
- test: contrat anti-IDOR (registre des routes, sondes d'intégration) et sortie en erreur de test-db (`f651f0e`)
- chore: dépôt public : e-mail fictif dans les tests, politique de signalement des vulnérabilités (`424e829`)
- feat(ui): S3.7 UX de l'authentification : mot de passe affichable, confirmation des actions irréversibles, codes de secours à affichage unique (`d6a2507`)

## 2026-10-21

### Ajouts

- a11y: titres de page, fenêtres modales inertes, audit axe-core rejouable, protocole lecteur d'écran (`d5ad244`)
- H1 : habillage minimal et hub (Tailwind v4, jetons, coque centrée, hub réel, recherche globale, thème) (`42da53f`)
- H1b : composants de données (tableau, sélection persistante, badges, barre d'outils, pagination, menu de ligne) (`89acec7`)
- Arbitrage D21 appliqué : décisions consignées, S4.1 élargie, Pays et Créée le affichés (`f99ce7c`)

### Modifications

- docs(livrables): suivi des sessions et etat d'avancement (`0fba621`)
- docs(livrables): besoins pour adopter le style graphique (captures, marque, decisions) (`fb2ad8d`)
- design: direction artistique, design system, prototype HTML (clair/sombre), specifications frontend (`0f867a9`)
- design: logo Investudy haute resolution dans le prototype (`43b6018`)
- design: logos Investally (rectangle, carre) et Investudy (rectangle) fournis, utilises dans le prototype (`35d4abf`)
- design: espace agenda (semaine, mois, filtres, nouvel evenement) et captures de tous les ecrans en clair et en sombre (`1687304`)
- design: exigences EXD-01 a 09 (profondeur, selection persistante, Opportunites en cartes), analyse d'impact (`bc0e851`)
- design: grille d'opportunites a 6 colonnes des 1360 px (`0b72ce4`)
- docs: methode d'arbitrage decisionnel et aide a la decision (navigation, opportunites, stocks, ordre, versionnement design) (`0d8d2e9`)
- design v0.4.0: decisions DEC-001 a 006 appliquees (navigation B+, Opportunites hybrides, versionnement, ADR-0007 Stocks, ordre de realisation) (`862785c`)
- design v0.4.0: manifestes des versions et etiquettes de reconstitution (`05885a5`)
- design v0.4.1: panneau principal centré (DEC-007 option B), bouton de dépliage en pictogramme (`9908a58`)
- design v0.4.1 validé par la direction produit (`716200a`)
- docs: cadrages de H1, H2, S3.6 et du cadrage UX (options, grilles calculées, recommandations) (`75b411c`)
- docs: décisions des cadrages H1, H2, S3.6 et UX enregistrées (recommandations retenues, D19) (`3b8f45a`)
- docs: arbitrage préparé sur les données manquantes de l'API des entreprises (ARB-API-1 à 4) (`5079f10`)
- docs: capture du tableau Entreprises avec Pays et Créée le; résultats d'audit mis à jour (`3ad8540`)

### Sécurité

- S3.5: mot de passe oublie (libre-service et administrateur), commentaires sur toutes les fonctions, livrables (`6692541`)

## 2026-10-20

### Ajouts

- feat(crm): S1 squelette CRM - monorepo, garde-fous d'architecture, tranche Company + audit (`5261fbe`)
- feat(crm): S1 frontend minimal, builds de production, plan de recette (`11ff3b6`)
- wip(S3.3): autorisation par portee, API d'administration, invitations (backend, tests a venir) (`f988eb3`)
- S3.3: autorisation (@Protected), API d'administration, invitations, propriétaire des entreprises (`f9319e8`)

### Modifications

- docs: Sprint 0 - vision, architecture, ADR, risques, fiabilite, tests (`a4b208a`)
- docs: registre des questions sensibles et des decisions (`a335c0d`)

### Corrections

- docs(s1): recette A7/E4, dette D6 (js-yaml), correctif chemin .env (`84da5a8`)
- test(s1): base PostgreSQL jetable, correctif UTC des timestamptz, recette C/D/E (`f6c6ce9`)

### Sécurité

- feat(crm): S2 securite et donnees Core - RBAC, schema iam/docs, audit partitionne (`9b972e0`)
- feat(crm): S2 decisions de la direction - SuperAdmin complet, MFA pour tous, agrement = promesse de paiement (`efa5a18`)
- feat(crm): S3.1 authentification - argon2id, JWT ES256, sessions, rotation du refresh token (`a78d9ca`)
- feat(crm): S3.2 MFA TOTP, e-mail Microsoft 365, creation du premier SuperAdmin (`d53c85a`)
- wip(S3.4): front de base (connexion, MFA, invitation, administration, compte), /auth/me/profile, invalid_token (`27ad200`)
- S3.4: front de base (connexion, MFA, invitation, administration, mon compte), en-tetes de securite, recette (`f7770d6`)

# Synthèse hebdomadaire 2026-W50

*Du 2026-12-07 au 2026-12-13 · généré par `scripts/daily-report.mjs summary`.*

## Réalisations majeures

- `remise-a-jour-suivi-validated` (2026-12-07) : Remise à jour des documents de suivi au 2026-12-07 validée par la Direction produit (PR #107)
- `validation-jet-rh-validated` (2026-12-07) : D83 et D84 (jet RH validé par la DGA, profil manager d'équipe) validées par la Direction produit (PR #108)
- `reunion-finance-validated` (2026-12-07) : Dossier de la réunion Finance du 2026-12-07 validé par la Direction produit (PR #109)
- `jours-ouvres-et-contraintes-finance-validated` (2026-12-07) : Congés en jours ouvrés et contraintes réglementaires Finance validés (PR #110)
- `rh-5a-validated` (2026-12-07) : RH-5a validé : rôle Manager d'équipe (absences et présences, API)
- `rh-5b-validated` (2026-12-07) : RH-5b validé : écran Présences de l'application RH avec saisie du manager d'équipe
- `rh-5c-validated` (2026-12-07) : RH-5c validé : congés de 30 jours ouvrés par an, recette du lot RH-5
- `decisions-preprod-iw-validated` (2026-12-08) : Décisions D85 et D86 validées (PR #114)
- `captures-interfaces-validated` (2026-12-08) : Captures des écrans livrés depuis S5.1 et fiches d'écran 41 à 64 (PR #115)
- `d87-docker-validated` (2026-12-08) : D87 et gabarit Docker validés (PR #116)
- `plan-lot-comptes-validated` (2026-12-08) : Plan du lot des comptes et D88 validés (PR #117)
- `cpt-0-validated` (2026-12-08) : CPT-0 validé : socle commun du lot des comptes
- `cpt-1-validated` (2026-12-10) : Merge pull request #120 from AshR-works/sprint/cpt-1-service-comptes
- `cpt-2-validated` (2026-12-10) : CPT-2 validé : API RH séparée
- `cpt-3a-validated` (2026-12-10) : Merge pull request #122 from AshR-works/sprint/cpt-3-applications-web
- `cpt-3b-validated` (2026-12-10) : Merge pull request #123 from AshR-works/sprint/cpt-3b-administration
- `cpt-4a-validated` (2026-12-10) : CPT-4a validé (administration séparée et validation à deux)
- `cpt-4b-validated` (2026-12-11) : CPT-4b validé : supervision et compte de secours (PR 125)
- `charte-regle-captures-validated` (2026-12-11) : Règle des captures de référence entre les grandes releases (charte de tests 1.2, PR #126)
- `fin-r1a1-validated` (2026-12-12) : R1a-1 validé : squelette de la plateforme Finance (D100), PR 136
- `fin-r1a2-validated` (2026-12-12) : R1a-2 validé : schéma comptable et garanties en base (D100 à D102), PR 137
- `d220-validated` (2026-12-12) : D220 validée : rôle d'exécution des API
- `d221-validated` (2026-12-12) : D221 validée : contrôle d'intégrité tracé et planifié
- `claude-md-d220-d221-validated` (2026-12-12) : CLAUDE.md à jour après D220 et D221
- `d222-validated` (2026-12-12) : D222 validée : rôle d'exécution de l'API V1
- `claude-md-d222-validated` (2026-12-12) : CLAUDE.md à jour après D222
- `d223-validated` (2026-12-12) : D223 validé : bandeau d'alerte d'intégrité dans la Finance (D104)
- `claude-md-d223-validated` (2026-12-12) : CLAUDE.md validé : bandeau d'alerte d'intégrité (D104)
- `d105-validated` (2026-12-12) : D105 validé : e-mail d'intégrité bloquant pour la production de la Finance
- `claude-md-d105-validated` (2026-12-12) : CLAUDE.md validé : e-mail d'intégrité bloquant pour la production (D105)
- `d219-validated` (2026-12-12) : D219 validé : styles et en-têtes de sécurité communs dans @investally/ui

**Résumés quotidiens**

- 2026-12-07 : Reprise du développement sur une nouvelle machine, et **rattrapage du suivi** : c'est le premier rapport depuis le 2026-10-22. Le dépôt a été recloné dans `C:\dev\investally\investally-platform` (`main` à `d5a92bf`, PR #106 du 2026-12-03). L'environnement est installé : Node 22, pnpm 12 via corepack, Python 3.12, GitHub CLI. D'après la session de préparation, types, architecture, 1 561 tests unitaires et 547 tests d'intégration sont verts ; ces tests n'ont pas été relancés pour ce rapport. Aucun code n'a changé aujourd'hui : seuls les documents de suivi ont été remis à jour. **Ce qui s'est passé entre le 2026-10-23 et le 2026-12-06** (reconstitué depuis Git, détail au livrable 4, § 1bis) : - **octobre et novembre** : module commercial terminé (S4.0 à S4.4c), navigation par domaines (N1 à N6), Investudy terminé (S5.1 à S5.3c), RH dans le CRM (RH-1 à RH-4), V1 prête à déployer (2026-11-10) ; - **25 au 27 novembre** : arbitrages de restructuration, cadrage Finance, D80 (Finance en solution propre) et D81 (RH en plateforme séparée) ; - **3 décembre** : architecture validée oralement par la Direction générale (D82, ADR-0021), cadrage de la préprod, jet RH (`apps/hr-web`, `packages/ui`).
- 2026-12-08 : Journée de décisions : la Direction produit a tranché les cinq décisions de la préprod (**D85**, CAD-PP-1 à 5) et les sept décisions des interfaces web (**D86**, IW-1 à IW-7). Le service des comptes devient un service séparé (**ADR-0022**). Puis **D87** (code, échanges, audit, hébergement) et le gabarit de déploiement par plateforme.
- 2026-12-10 : CPT-1 (service des comptes) validé et fusionné (PR 120, étiquette `cpt-1-validated`) : une session et un cookie par plateforme, jetons ciblés portant les droits de la plateforme, interface interne. CPT-2 (API RH séparée) livré sur `sprint/cpt-2-api-rh`, à valider : `apps/rh-api` et sa base, jetons vérifiés par la clé publique, état de session mémorisé 60 s, équipe = organigramme, comptes lus par l'interface interne. Preuves CPT-2 : 246 tests unitaires, 52 d'intégration (rôle × route, service des comptes arrêté), mutants 26 sur 26.
- 2026-12-11 : CPT-4b (supervision et compte de secours) validé et fusionné (PR 125, `cpt-4b-validated`) : le lot des comptes CPT-0 à CPT-4b est complet. L'essai d'ensemble sous Docker (CPT-5) est reporté au serveur de préproduction (D95). Finance : écarts du cahier des charges comptable et paramétrage du RAF confrontés à D96, ordre de la V1 retenu (D97 : noyau comptable d'abord), références du paramétrage (D99), cadrage technique R0 et ADR-0024 acceptés (D98, huit rôles), puis décision de démarrer le squelette avant les pièces du RAF (D100). Documentation : cadrages rangés par thème, aide-mémoire pour tester en local, règle des captures de référence (charte de tests 1.2).
- 2026-12-12 : Douze PR fusionnées et validées. Finance : squelette de la plateforme (R1a-1, PR 136 : connexion, accueil, audit, huit rôles) et schéma comptable avec ses garanties en base (R1a-2, PR 137 : pièce validée intangible, équilibre, numérotation sans trou, périodes, chaînage ; D101, D102). Sécurité du déploiement : chaque API se connecte avec un rôle d'exécution qui ne possède pas ses tables, pour les plateformes (D220) et pour la V1 d'un bloc (D222), vérifié par la CI. Intégrité : contrôle de la chaîne lancé chaque nuit et tracé par la base (D221, D103), bandeau rouge dans la Finance en cas de défaut ou de retard (D223, D104), e-mail rendu bloquant pour la mise en production (D224, D105). Dette D219 soldée : styles et en-têtes de sécurité communs dans `packages/ui`. CLAUDE.md tenu à jour (trois PR).

## Indicateurs de développement

| Indicateur | Valeur |
|---|---|
| Jours actifs | 5 |
| Commits | 143 (dont 48 fusion(s)) |
| Fichiers distincts touchés | 1521 |
| Lignes | +71653 / −20058 |
| Sessions validées | 31 |
| Rapports journaliers | 5 |

## Fonctionnalités terminées

- Remise à jour des documents de suivi au 2026-12-07 validée par la Direction produit (PR #107) (`remise-a-jour-suivi-validated`)
- D83 et D84 (jet RH validé par la DGA, profil manager d'équipe) validées par la Direction produit (PR #108) (`validation-jet-rh-validated`)
- Dossier de la réunion Finance du 2026-12-07 validé par la Direction produit (PR #109) (`reunion-finance-validated`)
- Congés en jours ouvrés et contraintes réglementaires Finance validés (PR #110) (`jours-ouvres-et-contraintes-finance-validated`)
- RH-5a validé : rôle Manager d'équipe (absences et présences, API) (`rh-5a-validated`)
- RH-5b validé : écran Présences de l'application RH avec saisie du manager d'équipe (`rh-5b-validated`)
- RH-5c validé : congés de 30 jours ouvrés par an, recette du lot RH-5 (`rh-5c-validated`)
- Décisions D85 et D86 validées (PR #114) (`decisions-preprod-iw-validated`)
- Captures des écrans livrés depuis S5.1 et fiches d'écran 41 à 64 (PR #115) (`captures-interfaces-validated`)
- D87 et gabarit Docker validés (PR #116) (`d87-docker-validated`)
- Plan du lot des comptes et D88 validés (PR #117) (`plan-lot-comptes-validated`)
- CPT-0 validé : socle commun du lot des comptes (`cpt-0-validated`)
- Merge pull request #120 from AshR-works/sprint/cpt-1-service-comptes (`cpt-1-validated`)
- CPT-2 validé : API RH séparée (`cpt-2-validated`)
- Merge pull request #122 from AshR-works/sprint/cpt-3-applications-web (`cpt-3a-validated`)
- Merge pull request #123 from AshR-works/sprint/cpt-3b-administration (`cpt-3b-validated`)
- CPT-4a validé (administration séparée et validation à deux) (`cpt-4a-validated`)
- CPT-4b validé : supervision et compte de secours (PR 125) (`cpt-4b-validated`)
- Règle des captures de référence entre les grandes releases (charte de tests 1.2, PR #126) (`charte-regle-captures-validated`)
- R1a-1 validé : squelette de la plateforme Finance (D100), PR 136 (`fin-r1a1-validated`)
- R1a-2 validé : schéma comptable et garanties en base (D100 à D102), PR 137 (`fin-r1a2-validated`)
- D220 validée : rôle d'exécution des API (`d220-validated`)
- D221 validée : contrôle d'intégrité tracé et planifié (`d221-validated`)
- CLAUDE.md à jour après D220 et D221 (`claude-md-d220-d221-validated`)
- D222 validée : rôle d'exécution de l'API V1 (`d222-validated`)
- CLAUDE.md à jour après D222 (`claude-md-d222-validated`)
- D223 validé : bandeau d'alerte d'intégrité dans la Finance (D104) (`d223-validated`)
- CLAUDE.md validé : bandeau d'alerte d'intégrité (D104) (`claude-md-d223-validated`)
- D105 validé : e-mail d'intégrité bloquant pour la production de la Finance (`d105-validated`)
- CLAUDE.md validé : e-mail d'intégrité bloquant pour la production (D105) (`claude-md-d105-validated`)
- D219 validé : styles et en-têtes de sécurité communs dans @investally/ui (`d219-validated`)

## En cours

- `claude/captures-derniere-build-437296` (dernière activité 2026-12-11)
- `claude/optimistic-bohr-3c194b` (dernière activité 2026-12-08)
- `docs/claude-md-d105` (dernière activité 2026-12-12)
- `docs/claude-md-d220-d221` (dernière activité 2026-12-12)
- `docs/claude-md-d222` (dernière activité 2026-12-12)
- `docs/claude-md-d223` (dernière activité 2026-12-12)
- `docs/d224-report` (dernière activité 2026-12-12)
- `docs/etat-architecture-plateformes` (dernière activité 2026-12-11)
- `docs/finance-ecarts-cahier-des-charges` (dernière activité 2026-12-11)
- `docs/finance-parametrage-raf` (dernière activité 2026-12-11)
- `docs/journal-2026-12-14` (dernière activité 2026-12-12)
- `fix/d219-styles-communs` (dernière activité 2026-12-12)
- `fix/d220-role-execution` (dernière activité 2026-12-12)
- `fix/d221` (dernière activité 2026-12-12)
- `fix/d222-role-execution-v1` (dernière activité 2026-12-12)
- `fix/d223-alerte-integrite` (dernière activité 2026-12-12)
- `sprint/fin-r0-cadrage-technique` (dernière activité 2026-12-11)
- `sprint/fin-r1a-squelette` (dernière activité 2026-12-12)
- `sprint/fin-r1a2-schema-comptable` (dernière activité 2026-12-12)

## Risques

**2026-12-07**

- **Préprod** : question 10 (sous-domaines et certificats, PP-Q2) attendue ; aucun serveur (PP-Q5).
- **Décisions ouvertes** : CAD-PP-1 à CAD-PP-5, IW-1 à IW-7 ; elles conditionnent le lot des comptes.
- **Validation orale** de l'architecture sans trace écrite (D83) : risque assumé.
- **Suivi documentaire** : aucun rapport journalier entre le 2026-10-23 et le 2026-12-06 (non reconstitués) ; `GANTT-PROJET.md` et `RESTE-A-FAIRE-DEVELOPPEMENT.md` datent d'avant la restructuration ; lots fusionnés sans étiquette `…-validated` depuis le 2026-11-14.
- **Nouvelle machine** : identité Git non configurée (aucun commit possible avant la décision du responsable produit).

**2026-12-10**

- Deux implémentations des comptes (D202) et du module RH (D206) jusqu'aux bascules.
- Postman non produit pour le service des comptes ni l'API RH (D203) ; Newman à installer sur accord.
- `apps/hr-web` parle encore à `apps/api` : l'API RH n'est pas exercée par une interface avant CPT-3.
- Pas de registre anti-IDOR propre à l'API RH (D207).

**2026-12-11**

- Aucun serveur de préproduction (PP-Q5) : CPT-5 et la préproduction de l'identité, de l'Administration et de la RH sont bloqués.
- Pièces P1 à P4 du RAF absentes : le code comptable de R1 ne peut pas commencer.
- Valeurs par défaut de D94 à confirmer.

**2026-12-12**

- Toujours aucun serveur : rôles d'exécution et tâche de nuit vérifiés en CI seulement, jamais sur un serveur réel.
- Aucun e-mail en cas de défaut d'intégrité avant la boîte d'envoi (D224, bloquante pour la production).
- Valeurs par défaut D101, D103 et D104 à confirmer.


## Prochaines actions

- Confirmer D101, D103 et D104.
- Obtenir les pièces P1 à P4 du RAF pour la suite de R1.
- Tenir le journal des modifications et les rapports journaliers (rattrapage fait le 2026-12-14).

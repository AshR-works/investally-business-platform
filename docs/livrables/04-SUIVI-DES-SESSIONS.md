# Livrable 4 — Suivi des sessions de travail

**Projet** : Investally Business Platform · **Période** : du 2026-10-20 (16 h 30) au 2026-12-12 · **Mis à jour** : 2026-12-14 (fiches détaillées S0 à S3.5 ; sessions suivantes au § 1bis)
**Source** : historique Git (dates réelles des commits, des fusions et des étiquettes), plans de recette, registre des décisions et échanges avec la direction produit.

> **Comment lire ce document** — une *session* est un sprint mené par l'ingénieur logiciel d'Investally. Chaque fiche dit **ce qui était demandé, ce qui a été livré, ce qui a été validé (et par qui), ce qui a mal tourné et ce qui est reporté**. Rien n'y est arrondi : un suivi flatteur ne permet pas de décider.

---

## 1. Vue d'ensemble

| Session | Branche | Premier → dernier commit (UTC+1) | Fusion dans `main` | Étiquette | Validation |
|---|---|---|---|---|---|
| **S0** Cadrage | `master`/`main` | 10-20 16 h 30 | — (directement, avant la règle des branches) | — | ✅ « Commit et passons au S1 » |
| **S1** Squelette CRM | `sprint/s1-skeleton` | 10-20 17 h 37 → 19 h 03 | 10-20 19 h 05 (`9f53643`) | `s1-validated` | ✅ « Je valide S1, passe à S2 » — **avec réserves** (Docker et CI non exécutés) |
| **S2** Sécurité et données Core | `sprint/s2-security-core` | 10-20 19 h 15 → 20 h 26 | 10-20 20 h 28 (`b49a152`) | `s2-validated` | ✅ « Je valide S2, passe à S3.1 » |
| **S3.1** Authentification | `sprint/s3-1-authentication` | 10-20 20 h 50 | 10-20 20 h 54 (`dd21841`) | `s3-1-validated` | ✅ « Je valide S3.1, passe à S3.2 » |
| **S3.2** Second facteur | `sprint/s3-2-mfa` | 10-20 21 h 24 | 10-20 21 h 31 (`43f35ea`) | `s3-2-validated` | ✅ « Je valide S3.2, passe à S3.3 » |
| **S3.3** Autorisation et administration | `sprint/s3-3-authorization` | 10-20 21 h 43 → 22 h 05 | 10-20 22 h 15 (`420456b`) | `s3-3-validated` | ✅ « Je valide S3.3, passe à S3.4 » |
| **S3.4** Interface de base | `sprint/s3-4-front` | 10-20 22 h 40 → 22 h 58 | **fusionnée** (`s3-4-validated`) | — | ✅ **validée 2026-10-21** |
| **S3.5** Mot de passe oublié, commentaires, livrables | `sprint/s3-5-password-reset` | 10-21 05 h 39 | **fusionnée** (`s3-5-validated`) | — | ✅ **validée 2026-10-21** |
| **A11Y-1** Accessibilité (lecteurs d'écran) | `sprint/a11y-1-lecteurs-d-ecran` | 10-21 | **fusionnée** (`a11y-1-validated`) | — | ✅ **validée 2026-10-21** |
| **Cadrages** H1, H2, S3.6, UX | `sprint/h1-cadrage` | 10-21 | **fusionnée** (`cadrages-validated`) | — | ✅ **validée 2026-10-21** (11 décisions, D19) |
| **H1** Habillage minimal et hub | `sprint/h1-habillage-hub` | 10-21 | **fusionnée** | tests web 35/35, axe 21 états à 0 violation, CSP 0 violation | ✅ **validée 2026-10-21** (`h1-validated`) |
| **H1b** Composants de données | `sprint/h1b-composants-de-donnees` | 10-21 | **fusionnée** | tests web 42/42, axe 24 états à 0 violation, CSP 0 violation | ✅ **validée 2026-10-21** (`h1b-validated`) |
| **Arbitrage D21** données de l'API des entreprises | `sprint/arbitrage-api-donnees` | 10-22 | **fusionnée** (`d21-validated`) | tests web 43/43 | ✅ **validée 2026-10-22** |
| **H2a** Écrans d'accès | `sprint/h2a-ecrans-d-acces` | 10-22 | **fusionnée** | tests web 56/56, axe 29 états à 0 violation, CSP 0 violation | ✅ **validée 2026-10-22** (`h2a-validated`) |
| **H2b** Sessions et historique des connexions | `sprint/h2b-sessions-et-historique` | 10-22 | **fusionnée** | API 391 + 149 tests, 4 mutants tués, interface 62/62, axe 33 états à 0 violation | ✅ **validée 2026-10-22** (`h2b-validated`) |
| **S3.6** Documents | `sprint/s3-6-documents` | 10-22 | **fusionnée** | API 434 + 160 tests, 12 mutants tués, interface 65/65, axe 39 états à 0 violation | ✅ **validée 2026-10-22** (`s3-6-validated`) |

> **Commentaire** — Les dates de commits ne mesurent pas l'effort : chaque session regroupe de longs échanges, des recettes et des corrections avant le commit final. Elles prouvent en revanche l'**ordre** et la **traçabilité** : aucune fusion sans validation écrite, aucune branche sautée. Le plan annonçait « 1 semaine maximum par sprint » ; l'ensemble tient ici en **moins de deux jours calendaires** parce que le rythme réel a été celui des validations successives de l'ingénieur.

**Règles de conduite tenues depuis S0**
1. Jamais de commit direct sur `main` (décidé après la question « Est-ce judicieux de commit sur master ? »).
2. Recette exécutée **avant** toute demande de validation.
3. Validation **explicite** (« Je valide Sx ») avant fusion `--no-ff` et étiquette `sN-validated`.
4. Registre des décisions tenu à jour à chaque sprint.
5. Dépôt hors OneDrive (`C:\dev\investally-platform`), ancienne copie **non supprimée** sans votre accord.

---

## 1bis. Sessions validées après S3.5 (mise à jour du 2026-12-14)

*Les fiches détaillées ci-dessous (§ 2) décrivent les premières sessions (S0 à S3.5) telles qu'elles ont été vécues. Les sessions suivantes sont consignées dans leur **recette**, leur **fiche de test** et le **journal des tests** (`docs/TESTING.md`) ; le calendrier est dans `docs/GANTT-PROJET.md`. Date de validation = date de l'étiquette Git.*

| Session | Validée le | Objet | Recette | Fiche de test |
|---|---|---|---|---|
| `a11y-1` | 2026-10-21 18:58 | Accessibilité 1 — vérification « lecteurs d'écran » | [SPRINT-A11Y-1-RECETTE.md](../SPRINT-A11Y-1-RECETTE.md) | [a11y-1](../tests/sessions/a11y-1.md) |
| `h1` | 2026-10-21 23:11 | H1 et H1b — Habillage, hub et composants de données | [SPRINT-H1-RECETTE.md](../SPRINT-H1-RECETTE.md) | [h1](../tests/sessions/h1.md) |
| `h1b` | 2026-10-21 23:11 | H1 et H1b — Habillage, hub et composants de données | [SPRINT-H1-RECETTE.md](../SPRINT-H1-RECETTE.md) | [h1](../tests/sessions/h1.md) |
| `h2a` | 2026-10-22 00:28 | H2a — Écrans d'accès au nouveau style | [SPRINT-H2A-RECETTE.md](../SPRINT-H2A-RECETTE.md) | [h2a](../tests/sessions/h2a.md) |
| `h2b` | 2026-10-22 06:53 | H2b — Sessions et historique des connexions | [SPRINT-H2B-RECETTE.md](../SPRINT-H2B-RECETTE.md) | [h2b](../tests/sessions/h2b.md) |
| `s3-6` | 2026-10-22 08:48 | S3.6 — Documents | [SPRINT-S3-6-RECETTE.md](../SPRINT-S3-6-RECETTE.md) | [s3-6](../tests/sessions/s3-6.md) |
| `idor` | 2026-10-22 13:44 | Contrat anti-IDOR | [SPRINT-IDOR-RECETTE.md](../SPRINT-IDOR-RECETTE.md) | [idor](../tests/sessions/idor.md) |
| `s3-7` | 2026-10-27 17:20 | S3.7 — UX de l'authentification | [SPRINT-S3-7-RECETTE.md](../SPRINT-S3-7-RECETTE.md) | [s3-7](../tests/sessions/s3-7.md) |
| `s3-8` | 2026-10-28 10:40 | S3.8 — Rôles et permissions (UX-02) | [SPRINT-S3-8-RECETTE.md](../SPRINT-S3-8-RECETTE.md) | [s3-8](../tests/sessions/s3-8.md) |
| `s4-0` | 2026-10-29 10:53 | S4.0 — Fiche d'entreprise : facilitateur et commission | [SPRINT-S4-0-RECETTE.md](../SPRINT-S4-0-RECETTE.md) | [s4-0](../tests/sessions/s4-0.md) |
| `s4-0b` | 2026-10-30 09:24 | S4.0 (retours de tests) — fenêtres, champs en surbrillance, pays | [SPRINT-S4-0B-RECETTE.md](../SPRINT-S4-0B-RECETTE.md) | [s4-0b](../tests/sessions/s4-0b.md) |
| `s4-0c` | 2026-10-30 09:25 | S4.0 (suite) — modifier et exporter une fiche d'entreprise | [SPRINT-S4-0C-RECETTE.md](../SPRINT-S4-0C-RECETTE.md) | [s4-0c](../tests/sessions/s4-0c.md) |
| `s4-1a` | 2026-10-30 11:25 | S4.1a — contacts des entreprises | [SPRINT-S4-1A-RECETTE.md](../SPRINT-S4-1A-RECETTE.md) | [s4-1a](../tests/sessions/s4-1a.md) |
| `s4-1b` | 2026-10-30 12:35 | S4.1b — tableau des entreprises (filtres, tri, effectifs, colonnes) | [SPRINT-S4-1B-RECETTE.md](../SPRINT-S4-1B-RECETTE.md) | [s4-1b](../tests/sessions/s4-1b.md) |
| `s4-2a` | 2026-11-01 11:56 | S4.2a — offres faites aux entreprises | [SPRINT-S4-2A-RECETTE.md](../SPRINT-S4-2A-RECETTE.md) | [s4-2a](../tests/sessions/s4-2a.md) |
| `s4-2b` | 2026-11-01 15:11 | S4.2b — décharges signées des offres | [SPRINT-S4-2B-RECETTE.md](../SPRINT-S4-2B-RECETTE.md) | [s4-2b](../tests/sessions/s4-2b.md) |
| `s4-2c` | 2026-11-01 15:11 | S4.2c — relances des offres | [SPRINT-S4-2C-RECETTE.md](../SPRINT-S4-2C-RECETTE.md) | [s4-2c](../tests/sessions/s4-2c.md) |
| `s4-2d` | 2026-11-01 19:01 | S4.2d — agenda : rendez-vous et visites | [SPRINT-S4-2D-RECETTE.md](../SPRINT-S4-2D-RECETTE.md) | [s4-2d](../tests/sessions/s4-2d.md) |
| `s4-3a` | 2026-11-01 21:33 | S4.3a — opportunités : le pipeline commercial | [SPRINT-S4-3A-RECETTE.md](../SPRINT-S4-3A-RECETTE.md) | [s4-3a](../tests/sessions/s4-3a.md) |
| `s4-3b` | 2026-11-02 06:01 | S4.3b — statuts d'entreprise, responsable, fiche 360° | [SPRINT-S4-3B-RECETTE.md](../SPRINT-S4-3B-RECETTE.md) | [s4-3b](../tests/sessions/s4-3b.md) |
| `s4-3c` | 2026-11-02 09:11 | S4.3c — valeur des opportunités et lien rendez-vous ↔ opportunité | [SPRINT-S4-3C-RECETTE.md](../SPRINT-S4-3C-RECETTE.md) | [s4-3c](../tests/sessions/s4-3c.md) |
| `s4-4a` | 2026-11-02 10:58 | S4.4a — agréments : la promesse de paiement signée | [SPRINT-S4-4A-RECETTE.md](../SPRINT-S4-4A-RECETTE.md) | [s4-4a](../tests/sessions/s4-4a.md) |
| `s4-4b` | 2026-11-02 15:52 | S4.4b — ambassadeurs | [SPRINT-S4-4B-RECETTE.md](../SPRINT-S4-4B-RECETTE.md) | [s4-4b](../tests/sessions/s4-4b.md) |
| `correctifs-1` | 2026-11-03 16:21 | Correctifs de recette n° 1 — téléphones, fenêtres, tableaux | [SPRINT-CORRECTIFS-1-RECETTE.md](../SPRINT-CORRECTIFS-1-RECETTE.md) | [correctifs-1](../tests/sessions/correctifs-1.md) |
| `s4-4a-bis` | 2026-11-04 08:34 | S4.4a-bis — correctifs D41 (agrément demandé, payeur, droits de la Finance, second facteur à la réattribution) | [SPRINT-S4-4A-BIS-RECETTE.md](../SPRINT-S4-4A-BIS-RECETTE.md) | [s4-4a-bis](../tests/sessions/s4-4a-bis.md) |
| `jeu-de-donnees` | 2026-11-04 08:50 | Jeu de démonstration du commercial | [SPRINT-JEU-DE-DONNEES-RECETTE.md](../SPRINT-JEU-DE-DONNEES-RECETTE.md) | [jeu-de-donnees](../tests/sessions/jeu-de-donnees.md) |
| `jeu-de-donnees-enrichi` | 2026-11-04 09:15 | Jeu de démonstration enrichi | [SPRINT-JEU-DE-DONNEES-RECETTE.md](../SPRINT-JEU-DE-DONNEES-RECETTE.md) | [jeu-de-donnees](../tests/sessions/jeu-de-donnees.md) |
| `s4-4c` | 2026-11-05 08:56 | S4.4c — commissions à verser : **module commercial terminé** | [SPRINT-S4-4C-RECETTE.md](../SPRINT-S4-4C-RECETTE.md) | [s4-4c](../tests/sessions/s4-4c.md) |
| `s5-1` | 2026-11-06 12:37 | S5.1 — catalogue Investudy | [SPRINT-S5-1-RECETTE.md](../SPRINT-S5-1-RECETTE.md) | [s5-1](../tests/sessions/s5-1.md) |
| `s5-2a` | 2026-11-07 16:52 | S5.2a — sessions de formation | [SPRINT-S5-2A-RECETTE.md](../SPRINT-S5-2A-RECETTE.md) | [s5-2a](../tests/sessions/s5-2a.md) |
| `s5-2b` | 2026-11-09 15:56 | S5.2b — apprenants et inscriptions | [SPRINT-S5-2B-RECETTE.md](../SPRINT-S5-2B-RECETTE.md) | [s5-2b](../tests/sessions/s5-2b.md) |
| `n` | 2026-11-09 17:46 | N1 à N6 et RH-1 — navigation par domaines, fiches, ambassadeurs, annuaire et organigramme | [SPRINT-N-RECETTE.md](../SPRINT-N-RECETTE.md), [SPRINT-RH-1-RECETTE.md](../SPRINT-RH-1-RECETTE.md) | [rh-1](../tests/sessions/rh-1.md) |
| *(sans étiquette)* | 2026-11-10 | V1 — images et composition de production, relais Google, publication par domaine, sauvegardes (D60 à D63) | — | — |
| `lot-a` | 2026-11-11 08:32 | Lot A — correctifs d'interface | — | — |
| `exports-charte` | 2026-11-11 08:42 | Exports de fiche selon la charte graphique | — | — |
| `rh-2a` | 2026-11-11 08:53 | RH-2a — absences et congés (API) | [SPRINT-RH-2A-RECETTE.md](../SPRINT-RH-2A-RECETTE.md) | [rh-2](../tests/sessions/rh-2.md) |
| `rh-2b` | 2026-11-11 09:31 | RH-2b — écrans des congés | [SPRINT-RH-2B-RECETTE.md](../SPRINT-RH-2B-RECETTE.md) | [rh-2](../tests/sessions/rh-2.md) |
| `rh-2c` | 2026-11-11 09:59 | RH-2c — recette des congés | [SPRINT-RH-2C-RECETTE.md](../SPRINT-RH-2C-RECETTE.md) | [rh-2](../tests/sessions/rh-2.md) |
| `lot-b` | 2026-11-11 11:34 | Lot B — apprenant sans entreprise, payeur désigné (D65) | [SPRINT-LOT-B-RECETTE.md](../SPRINT-LOT-B-RECETTE.md) | [lot-b](../tests/sessions/lot-b.md) |
| `lot-c` | 2026-11-11 13:43 | Lot C — exports d'administration (D66) | [SPRINT-LOT-C-RECETTE.md](../SPRINT-LOT-C-RECETTE.md) | [lot-c](../tests/sessions/lot-c.md) |
| `rh-3a` | 2026-11-11 14:28 | RH-3a — contrats du personnel (API) | [SPRINT-RH-3A-RECETTE.md](../SPRINT-RH-3A-RECETTE.md) | [rh-3](../tests/sessions/rh-3.md) |
| `lot-d` | 2026-11-11 16:33 | Lot D — finitions d'interface | [SPRINT-LOT-D-RECETTE.md](../SPRINT-LOT-D-RECETTE.md) | — |
| `rh-3b` | 2026-11-11 16:40 | RH-3b — parcours d'intégration et de départ | [SPRINT-RH-3B-RECETTE.md](../SPRINT-RH-3B-RECETTE.md) | [rh-3](../tests/sessions/rh-3.md) |
| `renommage-api-web` | 2026-11-12 08:16 | Renommage `apps/crm-api` en `apps/api` et `apps/crm-web` en `apps/web` | — | — |
| `rh-3c` | 2026-11-12 08:41 | RH-3c — écrans des contrats et parcours | [SPRINT-RH-3C-RECETTE.md](../SPRINT-RH-3C-RECETTE.md) | [rh-3](../tests/sessions/rh-3.md) |
| `rh-3d` | 2026-11-12 08:46 | RH-3d — recette des contrats et parcours | [SPRINT-RH-3D-RECETTE.md](../SPRINT-RH-3D-RECETTE.md) | [rh-3](../tests/sessions/rh-3.md) |
| `rh-4a` | 2026-11-12 10:59 | RH-4a — présences déclaratives (API) | [SPRINT-RH-4A-RECETTE.md](../SPRINT-RH-4A-RECETTE.md) | [rh-4](../tests/sessions/rh-4.md) |
| `rh-4b` | 2026-11-12 11:00 | RH-4b — écrans des présences | [SPRINT-RH-4B-RECETTE.md](../SPRINT-RH-4B-RECETTE.md) | [rh-4](../tests/sessions/rh-4.md) |
| `rh-4c` | 2026-11-12 12:29 | RH-4c — recette des présences (étiquette `bd-v1` posée le même jour : base de production V1, migrations figées) | [SPRINT-RH-4C-RECETTE.md](../SPRINT-RH-4C-RECETTE.md) | [rh-4](../tests/sessions/rh-4.md) |
| *(sans étiquette)* | 2026-11-14 | Environnement local unique à seed nommé (D71) | — | — |
| *(sans étiquette)* | 2026-11-17 | S5.3a — clôture de session et présences aux séances (PR #79, #81, #82) | [SPRINT-S5-3A-RECETTE.md](../SPRINT-S5-3A-RECETTE.md) | [s5-3a](../tests/sessions/s5-3a.md) |
| *(sans étiquette)* | 2026-11-23 | S5.3b — évaluations et seuils d'éligibilité (PR #85 à #87) | [SPRINT-S5-3B-RECETTE.md](../SPRINT-S5-3B-RECETTE.md) | [s5-3b](../tests/sessions/s5-3b.md) |
| *(sans étiquette)* | 2026-11-24 | S5.3c — certificats, attestations, suggestion d'ambassadeur (PR #88, #91, #93) : **Investudy terminé** | [SPRINT-S5-3C-RECETTE.md](../SPRINT-S5-3C-RECETTE.md) | [s5-3c](../tests/sessions/s5-3c.md) |
| `investally-bp-beta` | 2026-11-25 13:27 | Photographie de l'application avant la restructuration (pas une validation de lot) | — | — |
| *(sans étiquette)* | 2026-11-25 au 2026-11-27 | Arbitrages de la restructuration, cadrage Finance, D80 et D81 (PR #94 à #102, documentation seule) | — | — |
| `architecture-dg-validated` | 2026-12-03 19:23 | Architecture validée oralement par la Direction générale (D82, ADR-0021), cadrage de la préprod (PR #105) | — | — |
| `pp-rh-jet-validated` | 2026-12-03 20:55 | Jet RH : `packages/ui`, `apps/hr-web`, options `--version-rh` et `--avec-rh` (PR #106) | [JET-RH-PRESENTATION.md](../cadrages/rh/JET-RH-PRESENTATION.md) | [jet-rh](../tests/sessions/jet-rh.md) |
| *(sans étiquette)* | 2026-12-04 | Jet RH présenté à la DGA, qui représente la RH : validé avec trois spécifications (consigné le 2026-12-07, D83 ; profil manager : D84) | [JET-RH-PRESENTATION.md](../cadrages/rh/JET-RH-PRESENTATION.md) | — |
| `remise-a-jour-suivi-validated` | 2026-12-07 | Remise à jour des documents de suivi (PR #107) | — | — |
| `decisions-preprod-iw-validated` | 2026-12-08 09:08 | Décisions de la préprod et des interfaces web (D85, D86, PR #114) | — | — |
| `captures-interfaces-validated` | 2026-12-08 10:23 | Captures des écrans livrés depuis S5.1 et fiches d'écran 41 à 64 (PR #115) | — | — |
| `d87-docker-validated` | 2026-12-08 14:25 | D87 (code, échanges, audit, hébergement) et gabarit Docker des plateformes (PR #116) | — | — |
| `plan-lot-comptes-validated` | 2026-12-08 14:57 | Plan du lot des comptes et décisions LC-1 à LC-6 (D88, PR #117) | — | — |
| `cpt-0-validated` | 2026-12-08 17:06 | CPT-0 — paquets communs `noyau`, `acces`, `audit` | [SPRINT-CPT-0-RECETTE.md](../SPRINT-CPT-0-RECETTE.md) | [cpt-0](../tests/sessions/cpt-0.md) |
| `cpt-1-validated` | 2026-12-10 11:31 | CPT-1 — service des comptes (PR #120) | [SPRINT-CPT-1-RECETTE.md](../SPRINT-CPT-1-RECETTE.md) | [cpt-1](../tests/sessions/cpt-1.md) |
| `cpt-2-validated` | 2026-12-10 12:19 | CPT-2 — API RH séparée | [SPRINT-CPT-2-RECETTE.md](../SPRINT-CPT-2-RECETTE.md) | [cpt-2](../tests/sessions/cpt-2.md) |
| `cpt-3a-validated` | 2026-12-10 13:37 | CPT-3a — applications web branchées sur les nouvelles API (PR #122) | [SPRINT-CPT-3A-RECETTE.md](../SPRINT-CPT-3A-RECETTE.md) | [cpt-3a](../tests/sessions/cpt-3a.md) |
| `cpt-3b-validated` | 2026-12-10 15:20 | CPT-3b — application Administration (PR #123) | [SPRINT-CPT-3B-RECETTE.md](../SPRINT-CPT-3B-RECETTE.md) | [cpt-3b](../tests/sessions/cpt-3b.md) |
| `cpt-4a-validated` | 2026-12-10 16:59 | CPT-4a — administration séparée et validation à deux (PR #124) | [SPRINT-CPT-4A-RECETTE.md](../SPRINT-CPT-4A-RECETTE.md) | [cpt-4a](../tests/sessions/cpt-4a.md) |
| `cpt-4b-validated` | 2026-12-11 08:48 | CPT-4b — supervision et compte de secours (PR #125) : **lot des comptes terminé** | [SPRINT-CPT-4B-RECETTE.md](../SPRINT-CPT-4B-RECETTE.md) | [cpt-4b](../tests/sessions/cpt-4b.md) |
| `charte-regle-captures-validated` | 2026-12-11 09:19 | Règle des captures de référence entre les grandes releases (charte de tests 1.2, PR #126) | — | — |
| *(sans étiquette)* | 2026-12-11 | Documentation et cadrage Finance : aide-mémoire local, CPT-5 reporté (D95), cadrages rangés par thème, D97 à D100, cadrage technique R0 (PR #119, #127 à #135) | — | — |
| `fin-r1a1-validated` | 2026-12-12 03:43 | Finance R1a-1 — squelette de la plateforme (D100, PR #136) | [SPRINT-FIN-R1A1-RECETTE.md](../SPRINT-FIN-R1A1-RECETTE.md) | — |
| `fin-r1a2-validated` | 2026-12-12 04:43 | Finance R1a-2 — schéma comptable et garanties en base (D101, D102, PR #137) | [SPRINT-FIN-R1A2-RECETTE.md](../SPRINT-FIN-R1A2-RECETTE.md) | — |
| `d220-validated` | 2026-12-12 06:49 | D220 — rôle d'exécution des API des plateformes (PR #138) | [SPRINT-FIX-D220-RECETTE.md](../SPRINT-FIX-D220-RECETTE.md) | — |
| `d221-validated` | 2026-12-12 08:08 | D221 — contrôle d'intégrité de la chaîne tracé et planifié (D103, PR #139) | [SPRINT-FIX-D221-RECETTE.md](../SPRINT-FIX-D221-RECETTE.md) | — |
| `d222-validated` | 2026-12-12 09:40 | D222 — rôle d'exécution de l'API de la V1 d'un bloc (PR #141) | — | — |
| `d223-validated` | 2026-12-12 12:49 | D223 — bandeau d'alerte d'intégrité dans la Finance (D104, PR #143) | [SPRINT-FIX-D223-RECETTE.md](../SPRINT-FIX-D223-RECETTE.md) | [71-accueil-finance](../tests/interfaces/71-accueil-finance.md) |
| `d105-validated` | 2026-12-12 13:43 | D105 — e-mail d'intégrité bloquant pour la mise en production (PR #145, documentation seule) | — | — |
| `d219-validated` | 2026-12-12 14:19 | D219 — styles et en-têtes de sécurité communs dans `@investally/ui` (PR #147) | — | — |
| `claude-md-…-validated` | 2026-12-12 | Trois mises à jour de CLAUDE.md (D220 à D222, D104, D105 ; PR #140, #142, #144, #146) | — | — |

> **Écart constaté le 2026-12-07** : depuis le 2026-11-14, plusieurs lots validés ont été fusionnés par pull request **sans étiquette `…-validated`** (S5.3a à S5.3c notamment), contrairement à la règle des branches. La validation se lit dans la fusion et la recette ; poser les étiquettes manquantes après coup demande votre accord.

## 2. Fiches de session

### S0 — Cadrage (2026-10-20, ≈ 16 h 30)
| | |
|---|---|
| **Déclencheur** | « PROMPT MAÎTRE » : plateforme CRM + ERP, centre de formation Investudy, architecture propre, migrable vers .NET ; travail par sprints |
| **Livré** | Vision, architecture (contextes, glossaire, charge, décisions de données), plan de sprints, sécurité, risques (R1–R15), fiabilité, stratégie de test, ADR 0001-0004 |
| **Décisions** | Monolithe modulaire ; Prisma confiné à l'infrastructure ; entités du domaine distinctes des modèles de persistance ; audit par événements |
| **Échanges clés** | « Allons y » · « Continuons » · « Continue et termine le sprint 0 » · **« Est-ce judicieux de commit sur master ? »** → adoption des branches `sprint/*` |
| **Validation** | « Commit et passons au S1 » |
| **Commentaire** | Session purement documentaire. Sa valeur est de n'avoir pas codé avant d'avoir fixé les frontières. |

### S1 — Squelette CRM (2026-10-20, 17 h 37 → 19 h 05)
| | |
|---|---|
| **Déclencheur** | « Passons au S1 », puis **« le CRM doit être séparé de l'ERP et il est notre priorité »** |
| **Livré** | Monorepo pnpm ; API NestJS et interface Next.js minimale ; première tranche verticale « Entreprise » avec audit ; règles d'architecture exécutées par la CI (dependency-cruiser) ; **base PostgreSQL de test jetable** (demandée : « Produis une BD test générique ») |
| **Décisions** | ADR-0005 : CRM séparé de l'ERP, une base par produit ; périmètre CRM = pipeline commercial **+ Investudy complet** (réponse à la question posée) |
| **Exigence de la direction** | « Une fois l'architecture paramétrée on procédera aux tests avant de valider la session » → plan de recette systématique |
| **Défauts trouvés** | **Horodatages décalés d'une heure** selon le fuseau du serveur (corrigé : session forcée en UTC + test qui échoue sans le correctif) ; encodage WIN1252 de la base de test (UTF-8 imposé) ; dépendances ESM-only incompatibles (versions épinglées) |
| **Validation** | « Je valide S1, passe à S2 » — **avec réserves** : Docker et pipeline CI écrits mais jamais exécutés (dette consignée) |
| **Reporté** | Exécution réelle de Docker et de la CI → S7 |

### S2 — Sécurité et données Core (2026-10-20, 19 h 15 → 20 h 28)
| | |
|---|---|
| **Déclencheur** | « Je valide S1, passe à S2 » |
| **Livré** | Catalogue de permissions et matrice des rôles (document **généré** du code) ; journal d'audit **en ajout seul, partitionné par mois**, avec déclencheurs de base ; schémas `iam`, `docs` ; seed idempotent ; identifiants UUID v7 |
| **Échanges clés** | « Quelles questions ? » → **registre des questions sensibles** ; « Déplace le dépôt vers `C:\dev` » ; « Explique-moi pas à pas ces questions » ; **réponses de la direction** (ci-dessous) ; « Rajoute un document avec ces questions sensibles » ; « La copie dans `c:/dev` est-elle réussie ? » |
| **Décisions de la direction** | Ajout du rôle **TRAINING_MANAGER** ; **SuperAdmin = accès complet** ; équipe = **subordonnés directs** ; **MFA obligatoire** ; durées de session ; e-mail **Microsoft 365** ; audit **10 ans** ; **agrément = promesse de paiement** ; apprenant sans accès au CRM ; ambassadeur manuel ; charge ≈ **20 utilisateurs** ; sprints d'**une semaine maximum** ; recommandations appliquées jusqu'à la question 17 → **ADR-0006** |
| **Preuves** | 35/35 tests unitaires · 25/25 tests d'intégration |
| **Validation** | « Je valide S2, passe à S3.1 » |
| **Commentaire** | C'est la session où les **règles du jeu** ont été fixées. Deux interprétations de ma part restent à confirmer (MFA pour *tous* les rôles ; apprenant = entité distincte du contact). |

### S3.1 — Authentification (2026-10-20, ≈ 20 h 50)
| | |
|---|---|
| **Livré** | Mots de passe **argon2id** ; jetons **ES256** (clé asymétrique, aucune permission dedans) ; sessions (15 min / 8 h d'inactivité / 7 jours, 12 h pour les rôles privilégiés) ; **rotation des jetons avec détection de rejeu** ; verrouillage progressif ; limitation de débit ; message d'échec unique ; audit des connexions |
| **Échanges clés** | « À quel niveau allons-nous nous pencher sur le front-end ? » → proposition : **écrans livrés avec chaque sprint**, cadrage UX avant S4.1 ; « Où en est l'ensemble des processus ? » (point d'étape) |
| **Preuves** | Architecture : 92 modules, 287 dépendances, **0 violation** ; tests ciblés sur les **courses** (tentatives simultanées sur un même compte, verrous de ligne) |
| **Validation** | « Je valide S3.1, passe à S3.2 » |
| **Commentaire** | Premier sprint où une faute de conception aurait été grave ; chaque échec est **persisté après validation de la transaction** (sinon le compteur de verrouillage serait annulé avec elle). |

### S3.2 — Second facteur et amorçage (2026-10-20, ≈ 21 h 24)
| | |
|---|---|
| **Livré** | **TOTP** réimplémenté et validé sur les **vecteurs officiels RFC 4226 / 6238 / 4648** ; secret chiffré **AES-256-GCM** lié à l'utilisateur ; 10 codes de secours hachés ; anti-rejeu ; **step-up** (10 min) ; port d'e-mail avec adaptateur **Microsoft 365** (jamais testé en réel) ; création du premier SuperAdmin par ligne de commande, **sans mot de passe par défaut** |
| **Défauts trouvés** | Tests TOTP instables à la frontière de 30 s (rendus déterministes) ; mot de passe d'exemple faible refusé par la politique (le test a été corrigé, pas la règle) |
| **Preuves** | **277 unitaires + 91 intégration** · 110 modules, 367 dépendances, 0 violation |
| **Validation** | « Je valide S3.2, passe à S3.3 » |
| **Dette ouverte** | D13 « première inscription au MFA protégée par le seul mot de passe » → soldée en S3.3 par l'invitation |

### S3.3 — Autorisation et administration (2026-10-20, 21 h 43 → 22 h 15)
| | |
|---|---|
| **Livré** | `@Protected` (permission + portée + step-up) ; API utilisateurs, rôles, sessions ; **invitation par lien à usage unique de 48 h** ; propriétaire des entreprises ; garde-fou du **dernier SuperAdmin** y compris sous concurrence |
| **Ajustement du plan** | S3.3 devient « backend » ; le front passe en S3.4 (une semaine ne suffit pas à tout faire avec rigueur) |
| **Défauts trouvés** | Objet sans propriétaire traité comme une liste (`undefined` ≠ `null`) ; route d'administration ouverte à un rôle à portée « propre » (ajout de `minScope`) ; invitation sans droit d'attribution ni MFA récent (revue de sécurité) ; incident de mon outil de mutation (code muté laissé en place, réparé et corrigé) |
| **Preuves** | **353 unitaires + 130 intégration** · test qui parcourt **toutes** les routes · matrice 10 rôles × 16 routes · 8 mutations détectées · parcours réel sur le serveur compilé |
| **Validation** | « Je valide S3.3, passe à S3.4 » |

### S3.4 — Interface de base (2026-10-20, 22 h 40 → 22 h 58) — **validée le 2026-10-21 (tag `s3-4-validated`)**
| | |
|---|---|
| **Livré** | Connexion, second facteur (QR généré dans le navigateur), codes de secours, activation d'invitation, administration des utilisateurs, mon compte (mot de passe, codes, sessions), en-têtes de sécurité |
| **Défaut grave trouvé** | **Un mauvais code MFA était compté deux fois** contre le verrouillage (le client rejouait la requête). Invisible aux tests automatiques ; trouvé en lisant le journal réseau d'un vrai navigateur ; corrigé des deux côtés |
| **Autres défauts** | Page d'administration affichée sans droit ; codes de secours perdus au rechargement (avertissement ajouté) ; libellé d'appareil illisible ; tableau trop haut sur téléphone ; clé de chiffrement de test régénérée par mon fait |
| **Preuves** | 353 + 132 (API) · **24** (interface) · 4 mutations détectées · parcours réels dans un navigateur (dont le **step-up réel** après 10 min) |
| **Reste** | Validation de l'ingénieur ; D16 (MFA récent pour changer un responsable) à trancher |

### S3.5 — Mot de passe oublié, commentaires et livrables (2026-10-21) — **validée le 2026-10-21 (tag `s3-5-validated`)**
| | |
|---|---|
| **Déclencheur** | « Rajouter le parcours mot de passe est-il pertinent ? » → « Quelle est la méthode actuelle ? » (**aucune**) → « Allons-y » → **« Rajoute un bouton mot de passe oublié qui devra s'exécuter de manière sécurisée et traçable »** |
| **Autres demandes** | « Fais des livrables pour récapituler les réalisations avec commentaires, rajoute des commentaires sur les différentes fonctions » · **« Produis des livrables présentant l'état des réalisations et le suivi des sessions »** (le présent document) |
| **Livré** | Bouton « Mot de passe oublié » ; réinitialisation **libre-service** (lien 60 min, réponse identique pour toute adresse, plafonds, audit dédié) **et** par un **administrateur** (lien 48 h, MFA récent, jamais pour soi) ; MFA conservé, sessions coupées, e-mail de confirmation ; **535 fonctions commentées** ; livrables `docs/livrables/` |
| **Preuves** | **380 unitaires + 141 intégration** · 24 (interface) · 12 mutations (11 détectées d'emblée, **1 survivante corrigée**) · parcours réel dans le navigateur |
| **Défauts / incidents** | Tests d'intégration trop impatients (traitement volontairement asynchrone) ; mutant survivant (usage croisé d'un lien d'invitation) ; **4 échecs de délai** lors d'un passage sous charge, **non reproduits** (141/141 au calme) ; le navigateur intégré suspend le réseau quand son panneau est masqué |
| **Reste** | Validation après S3.4 ; Microsoft 365 non testé ; D25-D27 |

---

## 3. Chronologie des décisions et demandes de la direction produit

| Moment | Demande ou décision | Traitement |
|---|---|---|
| S0 | Prompt maître, « Allons y », « Continuons », « Continue et termine le sprint 0 » | Cadrage complet |
| S0 | « Est-ce judicieux de commit sur master ? » | **Branches `sprint/*`**, fusion `--no-ff`, étiquettes |
| S1 | « CRM séparé de l'ERP, notre priorité » + périmètre « Pipeline + Investudy complet » | ADR-0005 |
| S1 | « Les tests/recette avant de valider la session » | Plan de recette à chaque sprint |
| S1 | « Produis une BD test générique » | Base jetable + 25 entreprises génériques |
| S2 | « Quelles questions ? » / « Explique pas à pas » | Registre des questions et recommandations |
| S2 | « Déplace le dépôt vers `C:\dev\investally-platform` » | Fait ; copie OneDrive conservée (suppression soumise à votre accord) |
| S2 | Réponses Q1–Q11 + « applique tes recommandations jusqu'à Q17 » + charge ≈ 20 utilisateurs + sprints ≤ 1 semaine | ADR-0006, registre mis à jour |
| S2 | « Rajoute un document avec ces questions sensibles » | `QUESTIONS-ET-DECISIONS.md` |
| S3.1 | « À quel niveau le front-end ? » | Front livré par sprint (S3.4), cadrage UX avant S4.1 |
| S3.1 | « Où en est l'ensemble des processus ? » | Point d'étape complet |
| S3.4 → S3.5 | « Rajouter le parcours mot de passe est-il pertinent ? » | Analyse (3 options) et recommandation |
| S3.5 | « Un bouton mot de passe oublié sécurisé et traçable » | Libre-service **et** administrateur (SECURITY.md §2.7) |
| S3.5 | « Livrables + commentaires dans le code » | 535 fonctions commentées, livrables 1 à 3 |
| S3.5 | « Livrables : état des réalisations et suivi des sessions » | Livrables 4 et 5 |

---

## 4. Suivi cumulé de la qualité

| Étape | Tests unitaires (API) | Tests d'intégration (API) | Tests interface | Architecture (modules / violations) |
|---|---|---|---|---|
| S1 | non consigné | non consigné | — | contrôle en place |
| S2 | 35 | 25 | — | 0 violation |
| S3.1 | non consigné | non consigné | — | 92 modules · 0 |
| S3.2 | 277 | 91 | — | 110 modules · 0 |
| S3.3 | 353 | 130 | — | 127 modules · 0 |
| S3.4 | 353 | 132 | 24 | 128 modules · 0 |
| **S3.5 (état actuel)** | **380** | **141** | **24** | **129 modules · 0** |

> **Commentaire** — Deux cases « non consigné » : les premières recettes ne totalisaient pas les tests. Corrigé à partir de S2 (chaque recette donne désormais ses totaux). La progression 35 → 380 tests unitaires en six sessions suit celle du périmètre ; ce qui compte davantage est que **chaque défaut trouvé a laissé un test derrière lui**.

## 5. Défauts : bilan des sessions

| Session | Défauts trouvés | Trouvés par | Gravité potentielle |
|---|---|---|---|
| S1 | 3 | recette réelle, tests | moyenne (horodatages) |
| S2 | — | — | — |
| S3.1 | aucun consigné | — | — (le risque principal, des échecs annulés avec la transaction, avait été écarté dès la conception) |
| S3.2 | 2 | tests | faible |
| S3.3 | 4 | revue de conception, matrice, revue de sécurité | **élevée** (IDOR potentiel, invitation d'un SuperAdmin) |
| S3.4 | 6 | **navigateur réel** | **élevée** (verrouillage doublé) |
| S3.5 | 6 (dont 1 incident d'outil et 1 fragilité d'environnement) | mutations, exécution | moyenne |

**Enseignement transversal** : les défauts graves ont été trouvés par **trois méthodes complémentaires** — revue de conception avant le code, mutations volontaires, et recette réelle dans un navigateur. Aucune ne suffit seule.

## 6. Actions en attente (suivi, mis à jour le 2026-12-07)

| # | Action | Responsable | Depuis | À faire avant | État |
|---|---|---|---|---|---|
| 1 | Valider S3.4 puis S3.5 | Ingénieur logiciel | 10-20 / 10-21 | fusion dans `main` | ✅ validées le 2026-10-21 |
| 2 | **Accès Microsoft 365** (locataire, application, boîte d'expédition, SPF/DKIM/DMARC) | Administrateur M365 | S3.2 | toute utilisation réelle | ⏸ contourné pour la V1 par le relais Google (D62) ; la préprod propose M365 (CAD-PP-3, PP-Q6) : ⏳ |
| 3 | **Deux futurs SuperAdmin nominatifs** | Direction produit | S3.2 | mise à disposition des collègues | 🟡 personnes désignées (D82, question 9, noms hors dépôt) ; compte de secours à trancher (IW-7) |
| 4 | Trancher D16 (MFA récent pour changer un responsable) | Direction produit | S3.3 | S3.6 | ✅ second facteur récent exigé (FD-6 B, D41) |
| 5 | Confirmer deux interprétations (MFA pour tous ; apprenant distinct) | Direction produit | S2 | S5.2 | 🟡 apprenant distinct décidé (D-SESS-4 B, D47) ; MFA pour tous toujours à confirmer (D6) |
| 6 | Détails de l'agrément (5 questions) | Direction commerciale | S2 | S4.4 | ✅ défauts appliqués puis révisés (D39, D41) |
| 7 | Validation juridique : audit 10 ans, données personnelles | Juridique | S2 | mise en production | ⏳ (D11) |
| 8 | Revue de `SECURITY.md` (valeurs de départ) | RSSI | S2 | mise en production | ⏳ (D12) |
| 9 | Suppression de l'ancienne copie OneDrive | Ingénieur logiciel | S2 | à votre convenance | ⏳ (copie incomplète, ne pas y travailler ; suppression sur accord) |
| 10 | Exécuter Docker et la CI pour de vrai | Ingénieur logiciel | S1 | S7.2 | 🟡 CI (`verify`, `images`) exécutée à chaque pull request ; composition de production écrite le 2026-11-10, jamais déployée faute de serveur (PP-Q5) |
| 11 | **Trace écrite** de la validation de l'architecture (PP-Q1) et des réponses 4, 7 et 8 (PP-Q3) | Direction générale | 2026-12-03 | premier commit de restructuration | ✅ levée le 2026-12-07 par la Direction produit (D83) : le DG est tenu informé |
| 12 | Question 10 : qui crée les sous-domaines et les certificats, et quand (PP-Q2) | Direction générale | 2026-12-03 | installation de la préprod | ⏳ **bloquant** |
| 13 | Décisions CAD-PP-1 à CAD-PP-5 et IW-1 à IW-7 | Direction produit | 2026-12-03 | lot des comptes | ⏳ |
| 14 | Présenter le jet RH aux Ressources humaines, consigner Q1 à Q6 (dont D191, PP-Q4) | Direction produit, RH | 2026-12-03 | lot RH de la préprod | ✅ présenté à la DGA le 2026-12-04 : trois spécifications (D83), profil manager décidé (D84) |
| 17 | Confirmer MGR-2, MGR-4 à MGR-6 (MGR-1, MGR-3 et les 30 jours ouvrés décidés le 2026-12-07) | Direction produit, DGA | 2026-12-07 | recette du lot manager | ⏳ valeurs par défaut appliquées |
| 15 | Choix et achat du serveur (PP-Q5) | Direction produit, Direction générale | 2026-12-03 | installation de la préprod | ⏳ |
| 16 | Consulter le responsable des affaires financières et le RCCI sur la Finance (D80) | Direction produit | 2026-11-26 | lot Finance | ⏳ |

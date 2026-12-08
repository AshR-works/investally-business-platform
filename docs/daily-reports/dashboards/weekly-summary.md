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

**Résumés quotidiens**

- 2026-12-07 : Reprise du développement sur une nouvelle machine, et **rattrapage du suivi** : c'est le premier rapport depuis le 2026-10-22. Le dépôt a été recloné dans `C:\dev\investally\investally-platform` (`main` à `d5a92bf`, PR #106 du 2026-12-03). L'environnement est installé : Node 22, pnpm 12 via corepack, Python 3.12, GitHub CLI. D'après la session de préparation, types, architecture, 1 561 tests unitaires et 547 tests d'intégration sont verts ; ces tests n'ont pas été relancés pour ce rapport. Aucun code n'a changé aujourd'hui : seuls les documents de suivi ont été remis à jour. **Ce qui s'est passé entre le 2026-10-23 et le 2026-12-06** (reconstitué depuis Git, détail au livrable 4, § 1bis) : - **octobre et novembre** : module commercial terminé (S4.0 à S4.4c), navigation par domaines (N1 à N6), Investudy terminé (S5.1 à S5.3c), RH dans le CRM (RH-1 à RH-4), V1 prête à déployer (2026-11-10) ; - **25 au 27 novembre** : arbitrages de restructuration, cadrage Finance, D80 (Finance en solution propre) et D81 (RH en plateforme séparée) ; - **3 décembre** : architecture validée oralement par la Direction générale (D82, ADR-0021), cadrage de la préprod, jet RH (`apps/hr-web`, `packages/ui`).
- 2026-12-08 : Journée de décisions : la Direction produit a tranché les cinq décisions de la préprod (**D85**, CAD-PP-1 à 5) et les sept décisions des interfaces web (**D86**, IW-1 à IW-7). Le service des comptes devient un service séparé (**ADR-0022**). Puis **D87** (code, échanges, audit, hébergement) et le gabarit de déploiement par plateforme.

## Indicateurs de développement

| Indicateur | Valeur |
|---|---|
| Jours actifs | 2 |
| Commits | 51 (dont 12 fusion(s)) |
| Fichiers distincts touchés | 694 |
| Lignes | +12574 / −3489 |
| Sessions validées | 11 |
| Rapports journaliers | 2 |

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

## En cours

- `claude/docs-decisions-finance-0fd3ee` (dernière activité 2026-12-07)
- `claude/nostalgic-meninsky-7fd8ed` (dernière activité 2026-12-07)
- `claude/optimistic-bohr-3c194b` (dernière activité 2026-12-08)
- `docs/captures-interfaces-2026-12` (dernière activité 2026-12-08)
- `docs/decisions-preprod-et-interfaces` (dernière activité 2026-12-08)
- `docs/finance-ecarts-cahier-des-charges` (dernière activité 2026-12-08)
- `docs/jours-ouvres-et-contraintes-finance` (dernière activité 2026-12-07)
- `docs/plan-lot-comptes` (dernière activité 2026-12-08)
- `sprint/cpt-0-socle-commun` (dernière activité 2026-12-08)
- `sprint/pp-docker-plateformes` (dernière activité 2026-12-08)
- `sprint/rh-5-manager-equipe` (dernière activité 2026-12-07)
- `sprint/rh-5b-presences` (dernière activité 2026-12-07)
- `sprint/rh-5c-conges-recette` (dernière activité 2026-12-07)

## Risques

**2026-12-07**

- **Préprod** : question 10 (sous-domaines et certificats, PP-Q2) attendue ; aucun serveur (PP-Q5).
- **Décisions ouvertes** : CAD-PP-1 à CAD-PP-5, IW-1 à IW-7 ; elles conditionnent le lot des comptes.
- **Validation orale** de l'architecture sans trace écrite (D83) : risque assumé.
- **Suivi documentaire** : aucun rapport journalier entre le 2026-10-23 et le 2026-12-06 (non reconstitués) ; `GANTT-PROJET.md` et `RESTE-A-FAIRE-DEVELOPPEMENT.md` datent d'avant la restructuration ; lots fusionnés sans étiquette `…-validated` depuis le 2026-11-14.
- **Nouvelle machine** : identité Git non configurée (aucun commit possible avant la décision du responsable produit).


## Prochaines actions

_À compléter dans le dernier rapport de la semaine._

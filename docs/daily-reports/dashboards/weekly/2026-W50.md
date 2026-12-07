# Synthèse hebdomadaire 2026-W50

*Du 2026-12-07 au 2026-12-13 · généré par `scripts/daily-report.mjs summary`.*

## Réalisations majeures

- `remise-a-jour-suivi-validated` (2026-12-07) : Remise à jour des documents de suivi au 2026-12-07 validée par la Direction produit (PR #107)
- `validation-jet-rh-validated` (2026-12-07) : D83 et D84 (jet RH validé par la DGA, profil manager d'équipe) validées par la Direction produit (PR #108)
- `reunion-finance-validated` (2026-12-07) : Dossier de la réunion Finance du 2026-12-07 validé par la Direction produit (PR #109)
- `jours-ouvres-et-contraintes-finance-validated` (2026-12-07) : Congés en jours ouvrés et contraintes réglementaires Finance validés (PR #110)
- `rh-5a-validated` (2026-12-07) : RH-5a validé : rôle Manager d'équipe (absences et présences, API)
- `rh-5b-validated` (2026-12-07) : RH-5b validé : écran Présences de l'application RH avec saisie du manager d'équipe

**Résumés quotidiens**

- 2026-12-07 : Reprise du développement sur une nouvelle machine, et **rattrapage du suivi** : c'est le premier rapport depuis le 2026-10-22. Le dépôt a été recloné dans `C:\dev\investally\investally-platform` (`main` à `d5a92bf`, PR #106 du 2026-12-03). L'environnement est installé : Node 22, pnpm 12 via corepack, Python 3.12, GitHub CLI. D'après la session de préparation, types, architecture, 1 561 tests unitaires et 547 tests d'intégration sont verts ; ces tests n'ont pas été relancés pour ce rapport. Aucun code n'a changé aujourd'hui : seuls les documents de suivi ont été remis à jour. **Ce qui s'est passé entre le 2026-10-23 et le 2026-12-06** (reconstitué depuis Git, détail au livrable 4, § 1bis) : - **octobre et novembre** : module commercial terminé (S4.0 à S4.4c), navigation par domaines (N1 à N6), Investudy terminé (S5.1 à S5.3c), RH dans le CRM (RH-1 à RH-4), V1 prête à déployer (2026-11-10) ; - **25 au 27 novembre** : arbitrages de restructuration, cadrage Finance, D80 (Finance en solution propre) et D81 (RH en plateforme séparée) ; - **3 décembre** : architecture validée oralement par la Direction générale (D82, ADR-0021), cadrage de la préprod, jet RH (`apps/hr-web`, `packages/ui`).

## Indicateurs de développement

| Indicateur | Valeur |
|---|---|
| Jours actifs | 1 |
| Commits | 27 (dont 6 fusion(s)) |
| Fichiers distincts touchés | 97 |
| Lignes | +4331 / −1439 |
| Sessions validées | 6 |
| Rapports journaliers | 1 |

## Fonctionnalités terminées

- Remise à jour des documents de suivi au 2026-12-07 validée par la Direction produit (PR #107) (`remise-a-jour-suivi-validated`)
- D83 et D84 (jet RH validé par la DGA, profil manager d'équipe) validées par la Direction produit (PR #108) (`validation-jet-rh-validated`)
- Dossier de la réunion Finance du 2026-12-07 validé par la Direction produit (PR #109) (`reunion-finance-validated`)
- Congés en jours ouvrés et contraintes réglementaires Finance validés (PR #110) (`jours-ouvres-et-contraintes-finance-validated`)
- RH-5a validé : rôle Manager d'équipe (absences et présences, API) (`rh-5a-validated`)
- RH-5b validé : écran Présences de l'application RH avec saisie du manager d'équipe (`rh-5b-validated`)

## En cours

- `claude/docs-decisions-finance-0fd3ee` (dernière activité 2026-12-07)
- `docs/jours-ouvres-et-contraintes-finance` (dernière activité 2026-12-07)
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

1. Faire valider RH-5c (`sprint/rh-5c-conges-recette`), ce qui clôt le lot RH-5 ; faire confirmer par la DGA MGR-2, MGR-4 à MGR-6 et obtenir de la RH la liste des managers (D201).
2. Obtenir de la RH la liste des managers d'équipe avant la mise en production (D201).
3. Consigner les décisions de la réunion Finance (session dédiée, à partir de D85).
4. Trancher CAD-PP-1 à 5 et IW-1 à IW-7, puis démarrer le lot des comptes.

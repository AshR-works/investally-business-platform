# Synthèse mensuelle Décembre 2026

*Généré par `scripts/daily-report.mjs summary`. Les blocs « manuel » sont conservés.*

## Synthèse exécutive

<!-- manual:synthese -->
_À compléter._
<!-- /manual:synthese -->

## Progression globale

- Sessions validées ce mois : **33** (cumul depuis le début : **90**)
  - `architecture-dg-validated` (2026-12-03) : Architecture validée par le DG (D82, ADR-0021), cadrage de la préprod, PR #105
  - `pp-rh-jet-validated` (2026-12-03) : Jet RH validé par la Direction produit le 2026-12-03 (PR #106) : packages/ui, apps/hr-web, options --version-rh et --avec-rh, arbitrage, fiche de présentation et fiche de test.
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
- Rapports journaliers : 5 · jours actifs : 6

| Semaine | Jours actifs | Commits | Sessions validées |
|---|---|---|---|
| 2026-W49 | 1 | 22 | 2 |
| 2026-W50 | 5 | 143 | 31 |

## Indicateurs

| Indicateur | Valeur |
|---|---|
| Commits | 165 |
| Fichiers distincts touchés | 1699 |
| Lignes | +82361 / −23501 |
| Commits par jour actif | 27.5 |

## Dette technique

- Éléments suivis dans `docs/TECH-DEBT.md` : **224** dont **3** mentionnant une condition bloquante.
- Détail, échéances et responsables : [docs/TECH-DEBT.md](../../TECH-DEBT.md).

## Performances de l'équipe

| Auteur | Commits |
|---|---|
| AshR-Works | 120 |
| AshR-works | 45 |

- Délai moyen d'une session (premier commit de la branche → fusion dans `main`) : **0.4 jour(s)** sur 144 fusion(s) mesurée(s).

## Roadmap

- État d'avancement et prochaines sessions : [docs/livrables/05-ETAT-D-AVANCEMENT.md](../../livrables/05-ETAT-D-AVANCEMENT.md) et [suivi des sessions](../../livrables/04-SUIVI-DES-SESSIONS.md).
- Branches en cours :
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

# Lot RH-5 : manager d'équipe de l'application RH

**Ouvert le** : 2026-12-07 · **Branche** : `sprint/rh-5-manager-equipe` · **Décisions** : [D83, D84](../../QUESTIONS-ET-DECISIONS.md), [arbitrage](ARBITRAGE-PROFIL-MANAGER-RH.md) (option C) · **Classement** : lot **à risque réel** (droits sur des données du personnel, D73) : mutants, tests d'IDOR et collection Postman obligatoires.

**État (2026-12-07)** : RH-5a validée (`rh-5a-validated`), RH-5b validée (`rh-5b-validated`), RH-5c livrée sur `sprint/rh-5c-conges-recette`, à valider ; [recette du lot](../../SPRINT-RH-5-RECETTE.md).

## 1. But
Un onzième rôle, **« Manager d'équipe »**, attribué par l'administration des comptes, permet à son titulaire, **pour ses collaborateurs directs dans l'organigramme RH** :
- d'**accorder ou de refuser** leurs demandes d'absence (MGR-1) ;
- de **tracer leurs présences** : déclarer et corriger (MGR-3).

En complément (D83) : congés de **30 jours ouvrés par an** et **présences reprises** dans l'application RH (`apps/hr-web`).

## 2. État de départ (lu dans le code le 2026-12-07)
| Point | Aujourd'hui | Fichier |
|---|---|---|
| Validation des congés | **Tous les rôles** ont `hr.leave.approve` en portée « Propre » : toute personne désignée responsable dans l'organigramme valide ses collaborateurs directs, quel que soit son rôle | `iam/domain/roles.ts`, `hr/application/leave-use-cases.ts` (l. 45 à 54) |
| Présences | Chacun déclare pour soi (fenêtre 7 jours en arrière, 30 en avant) ; la RH pour tous (90 / 90) ; le responsable de l'organigramme **lit** celles de ses collaborateurs directs ; la portée « Équipe » de `hr.presence.declare` n'ouvre rien de plus que « Propre » | `hr/application/presence-use-cases.ts`, `hr/domain/presence.ts` |
| Application RH | Annuaire, organigramme, absences (demande, validation, soldes, calendrier, réglages) ; **pas de présences** (D191) | `apps/hr-web/app/(app)/` |
| Congés | Réglage `accrualDaysPerMonth` à 1,5 (18 jours par an) ; samedi non compté | `hr/domain/leave-config.ts`, `leave-calendar.ts` |

## 3. Découpage proposé
| Sous-lot | Contenu | Preuves attendues |
|---|---|---|
| **RH-5a : rôle et droits (API)** | Rôle `TEAM_MANAGER` « Manager d'équipe » (MFA obligatoire, MGR-6), créé par migration ; droits `hr.leave.approve`, `hr.presence.declare` et `hr.presence.read` en portée **Équipe**, `hr.employee.read` et `hr.leave.read` sur l'équipe ; dans le module RH, la portée **Équipe = collaborateurs directs de l'organigramme RH** (MGR-4) ; retrait de `hr.leave.approve` « Propre » des autres rôles (MGR-2) ; fenêtre de saisie du manager = celle de l'employé (MGR-3) ; hors portée = « introuvable » | Tests unitaires et d'intégration (base jetable) : nominal, 401, 403, 404, validation ; registre IDOR ; **mutant** `scripts/mutants/rh-5a-manager.py` (retrait du contrôle de portée → un test échoue) ; Postman |
| **RH-5b : présences dans l'application RH** | Écran « Présences » dans `apps/hr-web` (la personne, son équipe pour le manager, tout le monde pour la RH) ; menu selon les droits ; l'onglet « À valider » des absences ouvert au manager ; mise à jour du test qui vérifiait l'absence des présences (D191) | Tests Vitest, audit d'accessibilité (`scripts/a11y-audit.mjs`), fiche de test d'interface |
| **RH-5c : congés à 30 jours, démonstration et recette** | Réglage par défaut à 2,5 jours par mois (migration de la valeur, la RH garde la main dans les réglages) ; jeu `demo` : un compte fictif « manager d'équipe » et son équipe ; `RBAC.md`, `DATA-MODEL.md`, fiche de session `rh-5`, `SPRINT-RH-5-RECETTE.md`, guide de présentation du jet | Recette sur la pile locale, plan de démonstration, rapport journalier |

Chaque sous-lot fait l'objet d'une PR distincte, validée par « Je valide RH-5x » puis étiquetée `rh-5x-validated`.

## 4. Points d'attention
1. **Conséquence de MGR-2 (valeur par défaut)** : un responsable de l'organigramme **sans** le rôle ne validera plus les absences de son équipe ; elles iront à la RH. Dans le jeu de démonstration, `commercial@` perd la validation tant qu'on ne lui donne pas le rôle. **Avant la mise en production, la RH devra attribuer le rôle aux managers**, sinon toutes les demandes lui reviennent.
2. **Écart D58** : la portée « Équipe » des autres modules reste celle des comptes (`users.manager_id`) ; seul le module RH lit l'organigramme. C'est voulu (option C) et sera écrit dans `RBAC.md`.
3. **Écrans RH du CRM** (`apps/web`) : non modifiés ; ils disparaissent à la mise en production de la plateforme RH (D193).
4. **Parcours et contrats** : restent écartés de l'application RH, aucun code supprimé (D83).

## 5. Hors périmètre
Seconde validation, délégation pendant l'absence du manager, manager de plusieurs niveaux (portée indirecte), justificatifs d'absence (PP-Q4), identité commune (CAD-PP, IW).

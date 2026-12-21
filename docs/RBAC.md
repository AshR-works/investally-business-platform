# RBAC — CRM Investally

> **Document généré** par `pnpm crm-api docs:rbac` à partir du code (`apps/api/src/modules/iam/domain`). Ne pas modifier à la main : modifier le code puis régénérer. Les tests `roles.spec.ts` et `core-schema.integration.spec.ts` garantissent que la base contient exactement cette matrice.

## 1. Modèle

Un **utilisateur** a un ou plusieurs **rôles** ; un rôle accorde des **permissions** (`module.ressource.action`), chacune avec une **portée** : **O**wn (ses propres objets), **É**quipe (lui et ses subordonnés directs), **T**ous. Si deux rôles accordent la même permission, la portée la plus large l'emporte. **Refus par défaut** : ce qui n'est pas accordé est interdit.

```
  ┌────────┐ 1..n ┌──────────┐ n..1 ┌────────┐ 1..n ┌────────────────┐ n..1 ┌────────────┐
  │  User  ├──────┤ UserRole ├──────┤  Role  ├──────┤ RolePermission ├──────┤ Permission │
  └───┬────┘      └──────────┘      └────────┘      │  scope: O/E/T  │      └────────────┘
      │ managerId (définit la portée Équipe)         └────────────────┘
      └──► User
```

```mermaid
erDiagram
  USER ||--o{ USER_ROLE : "a"
  ROLE ||--o{ USER_ROLE : "attribué par"
  ROLE ||--o{ ROLE_PERMISSION : "accorde"
  PERMISSION ||--o{ ROLE_PERMISSION : "est accordée"
  USER }o--o| USER : "responsable de"
  ROLE_PERMISSION { enum scope "OWN | TEAM | ALL" }
```

### Décision d'accès (pour chaque requête, côté serveur)

```
  Requête authentifiée (jeton valide, session non révoquée)
        │
        ▼   permission accordée par un des rôles ?  ── non ──► REFUS (403, audit ACCESS_DENIED)
        │ oui
        ▼   portée = Tous ? ── oui ──► AUTORISÉ
        │ non
        ▼   l'objet appartient à l'acteur (ou à un subordonné si portée Équipe) ? ── non ──► REFUS
        │ oui
        ▼   AUTORISÉ  (+ audit si action sensible)
```

```mermaid
flowchart TD
  A[Requête authentifiée] --> B{Permission accordée\npar un rôle ?}
  B -- non --> X[REFUS 403 + audit ACCESS_DENIED]
  B -- oui --> C{Portée = Tous ?}
  C -- oui --> OK[AUTORISÉ]
  C -- non --> D{Objet de l'acteur\nou de son équipe ?}
  D -- non --> X
  D -- oui --> OK
```

## 2. Rôles

| Code | Libellé | MFA obligatoire | Description |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | Super administrateur | oui | Accès complet au CRM : administration, métier, audit et tableaux de bord. Compte à haut risque : MFA obligatoire, toutes les actions auditées, ne peut pas modifier ses propres rôles. **N'existe plus que dans le CRM actuel** (D93) : le service des comptes ne l'attribue plus et le compte ne peut pas entrer dans l'Administration. |
| `ACCOUNTS_ADMIN` | Administrateur des comptes | oui | Administre les comptes et les droits dans l'application Administration (D93, CPT-4a) : `iam.*` et `audit.*` en portée Tous. **Seul droit métier** (D116, revient sur D93 pour ce point) : la création des comptes du plan dans la Finance, `finance.workspace.read`, `finance.accounts.read` et `finance.accounts.create` en portée Tous ; ni écritures, ni éditions, ni dossier. **Habilitations sur les sociétés du groupe** (D124, ADR-0025, lot G-a) : `finance.companies.manage` en portée Tous, partagé avec le seul compte de secours. Exclusif : ne se cumule avec aucun autre rôle. Admis dans l'Administration, comme le superviseur et le compte de secours, et dans la Finance pour le seul plan de comptes. |
| `SUPERVISOR` | Superviseur | oui | Supervision en **lecture seule** dans l'Administration (D93, CPT-4b) : sessions ouvertes de tous les comptes, connexions, refus d'accès, journal des comptes, état des services (`iam.session.read` et `audit.log.read` en portée Tous) ; ne coupe que ses propres sessions. Aucune écriture, aucun export, aucun droit métier. Exclusif. Attribué par une demande à deux. Ne compte pas comme administrateur (dernier administrateur). |
| `EMERGENCY_ADMIN` | Compte de secours | oui | Mêmes droits que `ACCOUNTS_ADMIN`, pour reprendre la main si plus aucun administrateur n'est disponible (D93, CPT-4b, IW-7). **Chaque connexion alerte** : ligne d'audit, bandeau rouge dans l'Administration jusqu'à acquittement par un administrateur (jamais par lui-même), e-mail à chaque compte d'administration actif. Créé **seulement** sur le serveur (`admin:create --role=secours`) ; l'Administration refuse de l'attribuer (400). Exclusif. Compte comme administrateur. |
| `DIRECTION` | Direction | oui | Supervision en lecture de tout le CRM, tableaux de bord stratégiques. |
| `HEAD_OF_SALES` | Responsable commercial | oui | Pilote l'équipe commerciale et le pipeline global. |
| `ACCOUNT_MANAGER` | Chargé de compte | oui | Mène ses propres entreprises, offres, relances, rendez-vous et inscriptions. |
| `TRAINING_MANAGER` | Responsable Investudy | oui | Gère programmes, sessions, salles, formateurs, apprenants, certifications. |
| `TRAINER` | Formateur | oui | Anime ses sessions : présences, évaluations. |
| `SUPPORT` | Support | oui | Consultation pour assister les utilisateurs et les clients. |
| `FINANCE` | Finance | oui | Accès CRM limité à la préparation de facturation (l'ERP couvrira le reste). |
| `HR` | RH | oui | Gère l'annuaire du personnel (identité professionnelle) ; la paie et les données sensibles relèvent de l'ERP. |
| `TEAM_MANAGER` | Manager d'équipe | oui | Accorde ou refuse les absences demandées par ses collaborateurs directs (organigramme RH) et trace leurs présences. S'ajoute au rôle métier de la personne. |
| `TAX` | Fiscalité | oui | Aucun accès métier CRM (l'ERP couvrira le périmètre fiscal). |
| `FIN_VIEWER`, `FIN_REQUESTER`, `FIN_APPROVER`, `FIN_CLERK`, `FIN_ACCOUNTANT`, `FIN_MANAGER`, `FIN_SIGNATORY`, `FIN_CONTROLLER` | Finance — Consultation, Demandeur, Approbateur, Saisie, Comptable, Responsable administratif et financier (RAF, D128), Signataire, Contrôle | oui | Rôles de la **plateforme Finance** (D98, ADR-0024). Squelette R1a-1 (D100) : tous portent le seul droit d'entrée `finance.workspace.read` (Tous) et leurs propres sessions ; ils n'ouvrent ni la RH, ni le CRM, ni l'Administration, et le Super administrateur n'a aucun droit `finance.*`. Contrôle d'intégrité des écritures (D221, D103, valeurs par défaut à confirmer) : `finance.integrity.run` (lancer un contrôle) pour `FIN_CONTROLLER` et `FIN_MANAGER`, `finance.integrity.read` (lire la trace) pour ces deux rôles et `FIN_ACCOUNTANT`, en portée Tous. Plan de comptes (R1b-1, D109, valeur par défaut à confirmer) : `finance.accounts.read` (consulter les dossiers et leur plan) pour les huit rôles, en portée Tous ; l'import passe par une commande du serveur, sans droit web ; la création d'un compte à l'écran (`finance.accounts.create`, D116) appartient à `ACCOUNTS_ADMIN`, `EMERGENCY_ADMIN` et, depuis D128 (décidé), au RAF (`FIN_MANAGER`), seul rôle Finance à l'avoir. Dossier et exercices (R1b-2, valeurs par défaut à confirmer) : `finance.fiscalyear.read` (consulter le dossier, ses exercices et ses périodes) pour les huit rôles, `finance.fiscalyear.open` (ouvrir l'exercice suivant) pour `FIN_MANAGER` seul ; aucune clôture avant les réponses du RAF (D108). Journaux et écritures (R1c-1, D111, valeurs par défaut à confirmer) : `finance.journal.read` et `finance.entry.read` (consulter les journaux et les pièces) pour les huit rôles, `finance.entry.create` (saisir, modifier et supprimer un brouillon) pour `FIN_CLERK`, `FIN_ACCOUNTANT` et, depuis D128 (décidé), `FIN_MANAGER` ; les journaux sont créés par une commande du serveur, sans droit web ; `finance.entry.create` couvre aussi la contrepassation, qui crée un brouillon, et « Corriger la pièce » (D128), qui crée en une fois le brouillon de contrepassation et un brouillon de la pièce corrigée ; **une pièce validée ne se modifie jamais**. Validation (R1c-2, D111, valeur par défaut à confirmer) : `finance.entry.validate` pour `FIN_ACCOUNTANT` et `FIN_MANAGER` ; **personne ne valide une pièce qu'il a créée ou modifiée**, règle vérifiée par l'API et par la base (G9) et à soumettre au RCCI. Éditions (R1d, valeur par défaut à confirmer) : `finance.report.read` (balance, grand livre, journal) pour les huit rôles, `finance.report.export` (exports CSV, PDF et Excel, tracés dans l'audit) pour `FIN_ACCOUNTANT`, `FIN_MANAGER` et `FIN_CONTROLLER`. Modèles d'écritures (D130, décidé) : `finance.templates.manage` (créer, modifier, désactiver ou réactiver un modèle, chaque changement audité) pour `FIN_ACCOUNTANT` et `FIN_MANAGER` ; la liste des modèles actifs est lue par ceux qui saisissent (`finance.entry.create`), et un modèle ne fait que pré-remplir un brouillon, qui suit le circuit habituel. Les autres droits fins et les incompatibilités arrivent avec chaque module (dette D218). |

### Habilitations par société dans la Finance (D124, ADR-0025, lots G-a et G-b)
Les rôles `FIN_*` disent **ce que** la personne peut faire ; une **habilitation**, tenue dans la base Finance, dit **sur quelle société** du groupe Investally. Toute route qui porte une société (`/dossiers/:dossierId/…`, `/societes/:dossierId…`) vérifie, après la permission, que la société est dans le périmètre de la personne ; sinon elle est **introuvable** (404, refus audité). La liste des sociétés, le lancement, la liste et les alertes du contrôle d'intégrité sont filtrés de même.
- Portée **GROUPE** : toutes les sociétés, y compris les futures ; attribuée nommément.
- Portée **SOCIETE** : les sociétés désignées seulement (la tête de groupe n'est plus ajoutée).
- **Sans habilitation** : la tête de groupe (Investally) seulement ; une société rattachée reste fermée (G-10, défaut D126).
- **Qui gère les sociétés** (`finance.companies.manage` : administrateur des comptes, compte de secours) voit **tout le groupe** sans habilitation (G-b, défaut D127).
- Gestion : écran « Sociétés du groupe » (`/societes` de l'application Finance) ; API `GET /habilitations` (avec le nom des personnes, lu au service des comptes), `GET /habilitations/personnes?recherche=`, `POST /habilitations`, `POST /habilitations/:id/retrait`, droit `finance.companies.manage` ; jamais de suppression, personne ne s'habilite soi-même.
- Sociétés (G-b) : `GET /societes` et `GET /societes/:dossierId` pour toute personne de la Finance (`finance.workspace.read`), limités à son périmètre ; `POST /societes` (création d'une société rattachée, avec copie du paramétrage) et `PUT /societes/:dossierId/identite` (fiche d'identité, auditée) réservés à `finance.companies.manage`.

## 3. Matrice d'accès par module et par rôle

Légende : **L:x** lecture (consulter, télécharger, exporter, tableaux de bord) · **E:x** écriture et actions (créer, modifier, valider, révoquer…) · **x** = portée la plus large du rôle sur le module : **O** ses objets, **E** son équipe, **T** tous · **—** aucun accès. Exemple : `L:T E:O` = lit tout, écrit seulement sur ses propres objets.

| Module | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Identité et accès | L:T E:T | L:T E:T | L:T E:O | L:T E:T | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O | L:O E:O |
| Audit | L:T | L:T | L:T | L:T | L:T | — | — | — | — | — | — | — | — | — |
| Documents | L:T E:T | — | — | — | L:T | L:E E:E | L:O E:O | L:T E:T | L:O | — | — | — | — | — |
| Business Development | L:T E:T | — | — | — | L:T | L:T E:E | L:O E:O | L:T | — | L:T | L:T E:T | — | — | — |
| Investudy | L:T E:T | — | — | — | L:T | L:T | L:T E:O | L:T E:T | L:T | L:T | L:T | — | — | — |
| Ressources humaines | L:T E:T | — | — | — | L:T E:O | L:T E:O | L:T E:O | L:T E:O | L:T E:O | L:T E:O | L:T E:O | L:T E:T | L:T E:E | L:T E:O |
| Reporting | L:T | — | — | — | L:T | L:T | L:O | L:T | L:O | — | L:T | — | — | — |

## 4. Matrice détaillée rôles × permissions

Cellule : **O**, **É**, **T** = portée accordée ; vide = non accordée.

### Identité et accès (`iam`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `iam.user.read` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.create` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.update` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.disable` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.assign_role` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.reset_mfa` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.user.reset_password` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.role.read` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.role.manage` | T | T | | T |  |  |  |  |  |  |  |  |  |  |
| `iam.session.read` | T | T | T | T | O | O | O | O | O | O | O | O | O | O |
| `iam.session.revoke` | T | T | O | T | O | O | O | O | O | O | O | O | O | O |
| `iam.export.read` | T | T | | T |  |  |  |  |  |  |  |  |  |  |

### Audit (`audit`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `audit.log.read` | T | T | T | T | T |  |  |  |  |  |  |  |  |  |
| `audit.log.export` | T | T | | T |  |  |  |  |  |  |  |  |  |  |

### Documents (`docs`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `docs.document.read` | T |  | |  | T | E | O | T | O |  |  |  |  |  |
| `docs.document.create` | T |  | |  |  | E | O | T |  |  |  |  |  |  |
| `docs.document.update` | T |  | |  |  |  | O | T |  |  |  |  |  |  |
| `docs.document.delete` | T |  | |  |  | E |  | T |  |  |  |  |  |  |
| `docs.document.download` | T |  | |  | T | E | O | T | O |  |  |  |  |  |
| `docs.document.export` | T |  | |  | T |  |  | T |  |  |  |  |  |  |

### Business Development (`bd`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bd.company.read` | T |  | |  | T | E | O | T |  | T | T |  |  |  |
| `bd.company.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.company.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.company.archive` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.company.reassign` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.company.export` | T |  | |  | T | E |  |  |  |  |  |  |  |  |
| `bd.contact.read` | T |  | |  | T | E | O | T |  | T |  |  |  |  |
| `bd.contact.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.contact.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.contact.delete` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.offer.read` | T |  | |  | T | E | O |  |  |  |  |  |  |  |
| `bd.offer.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.offer.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.offer.withdraw` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.receipt.read` | T |  | |  | T | E | O |  |  |  |  |  |  |  |
| `bd.receipt.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.receipt.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.followup.read` | T |  | |  | T | E | O |  |  |  |  |  |  |  |
| `bd.followup.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.followup.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.followup.complete` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.appointment.read` | T |  | |  | T | E | O |  |  |  |  |  |  |  |
| `bd.appointment.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.appointment.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.appointment.cancel` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.visit.read` | T |  | |  | T | E | O |  |  |  |  |  |  |  |
| `bd.visit.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.visit.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.opportunity.read` | T |  | |  | T | T | O | T |  |  |  |  |  |  |
| `bd.opportunity.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.opportunity.update` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.opportunity.advance` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.opportunity.close_lost` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.opportunity.close_won` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.opportunity.override` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.opportunity.export` | T |  | |  | T | E |  |  |  |  |  |  |  |  |
| `bd.approval.read` | T |  | |  | T | E | O |  |  |  | T |  |  |  |
| `bd.approval.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.approval.cancel` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.approval.honor` | T |  | |  |  |  |  |  |  |  | T |  |  |  |
| `bd.ambassador.read` | T |  | |  | T | T | O | T |  |  |  |  |  |  |
| `bd.ambassador.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.ambassador.update` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.facilitator.read` | T |  | |  | T | E | O |  |  |  | T |  |  |  |
| `bd.facilitator.create` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `bd.commission.read` | T |  | |  | T | E | O |  |  |  | T |  |  |  |
| `bd.commission.manage` | T |  | |  |  | E |  |  |  |  |  |  |  |  |
| `bd.commission.release` | T |  | |  |  |  |  |  |  |  | T |  |  |  |
| `bd.commission.pay` | T |  | |  |  | E | O |  |  |  |  |  |  |  |

### Investudy (`training`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `training.program.read` | T |  | |  | T | T | T | T | T |  |  |  |  |  |
| `training.program.create` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.program.update` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.program.archive` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.training.read` | T |  | |  | T |  |  | T |  |  |  |  |  |  |
| `training.training.create` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.training.update` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.session.read` | T |  | |  | T | T | T | T | O | T | T |  |  |  |
| `training.session.create` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.session.update` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.session.cancel` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.session.close` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.session.reopen` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.room.read` | T |  | |  |  |  |  | T | T |  |  |  |  |  |
| `training.room.manage` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.trainer.read` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.trainer.manage` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.learner.read` | T |  | |  | T | E | O | T | O | T |  |  |  |  |
| `training.learner.create` | T |  | |  |  |  | O | T |  |  |  |  |  |  |
| `training.learner.update` | T |  | |  |  |  | O | T |  |  |  |  |  |  |
| `training.learner.delete` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.enrollment.read` | T |  | |  | T | E | O | T |  | T | T |  |  |  |
| `training.enrollment.create` | T |  | |  |  |  | O | T |  |  |  |  |  |  |
| `training.enrollment.update` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.enrollment.cancel` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.attendance.read` | T |  | |  | T |  |  | T |  |  |  |  |  |  |
| `training.attendance.record` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.evaluation.read` | T |  | |  | T |  |  | T |  |  |  |  |  |  |
| `training.evaluation.record` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.evaluation.manage` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.certification.read` | T |  | |  | T | E |  | T | O |  |  |  |  |  |
| `training.certification.issue` | T |  | |  |  |  |  | T |  |  |  |  |  |  |
| `training.certification.revoke` | T |  | |  |  |  |  | T |  |  |  |  |  |  |

### Ressources humaines (`hr`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hr.employee.read` | T |  | |  | T | E | O | E | O | O | O | T | O | O |
| `hr.employee.create` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.employee.update` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.employee.archive` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.directory.read` | T |  | |  | T | T | T | T | T | T | T | T | T | T |
| `hr.leave.read` | T |  | |  | T | O | O | O | O | O | O | T | O | O |
| `hr.leave.create` | T |  | |  | O | O | O | O | O | O | O | T | O | O |
| `hr.leave.approve` | T |  | |  |  |  |  |  |  |  |  | T | E |  |
| `hr.leave.manage` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.contract.read` | T |  | |  | T | O | O | O | O | O | O | T | O | O |
| `hr.contract.manage` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.journey.read` | T |  | |  | T | O | O | O | O | O | O | T | O | O |
| `hr.journey.manage` | T |  | |  |  |  |  |  |  |  |  | T |  |  |
| `hr.presence.read` | T |  | |  | T | O | O | O | O | O | O | T | E | O |
| `hr.presence.declare` | T |  | |  | O | O | O | O | O | O | O | T | E | O |

### Reporting (`reporting`)

| Permission | SUPER_ADMIN | ACCOUNTS_ADMIN | SUPERVISOR | EMERGENCY_ADMIN | DIRECTION | HEAD_OF_SALES | ACCOUNT_MANAGER | TRAINING_MANAGER | TRAINER | SUPPORT | FINANCE | HR | TEAM_MANAGER | TAX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `reporting.dashboard.account_manager` | T |  | |  |  | E | O |  |  |  |  |  |  |  |
| `reporting.dashboard.head_of_sales` | T |  | |  | T | T |  |  |  |  |  |  |  |  |
| `reporting.dashboard.training` | T |  | |  | T |  |  | T | O |  |  |  |  |  |
| `reporting.dashboard.direction` | T |  | |  | T |  |  |  |  |  |  |  |  |  |
| `reporting.dashboard.security` | T |  | |  |  |  |  |  |  |  |  |  |  |  |
| `reporting.dashboard.admin` | T |  | |  |  |  |  |  |  |  |  |  |  |  |
| `reporting.kpi.read` | T |  | |  | T | T |  | T |  |  | T |  |  |  |
| `reporting.report.read` | T |  | |  | T | T |  | T |  |  |  |  |  |  |
| `reporting.report.export` | T |  | |  | T | E |  | T |  |  |  |  |  |  |

## 5. Règles de gouvernance

1. **Le `SUPER_ADMIN` a un accès complet** (décision produit du 2026-10-20) : toutes les permissions, en portée Tous. C'est un compte à très haut risque ; garde-fous compensatoires : MFA obligatoire, toutes ses actions auditées, interdiction de modifier ses propres rôles, au moins **deux** comptes SuperAdmin pour la continuité, revue périodique de la liste. Test automatisé.
2. **Seuls les administrateurs** (`SUPER_ADMIN` dans le CRM actuel, `ACCOUNTS_ADMIN` dans le service des comptes) créent, modifient et désactivent des utilisateurs, attribuent des rôles, réinitialisent le MFA et gèrent les rôles. Test automatisé.
2 bis. **Administration séparée (D93, CPT-4a)** : `ACCOUNTS_ADMIN` ne se cumule avec aucun rôle métier (refus 400) et `SUPER_ADMIN` n'est plus attribuable par le service des comptes. Seul un compte d'administration entre dans l'Administration, et il n'entre dans aucune autre plateforme (réponse neutre), à une exception près : l'administrateur des comptes et le compte de secours entrent dans la Finance pour créer les comptes du plan (D116). **Validation à deux** : attribuer ou retirer un rôle d'administration, inviter un administrateur, réinitialiser son second facteur ou son mot de passe, ou le réactiver crée une **demande** (202) qu'un **second** administrateur approuve, avec un MFA récent ; ni l'auteur ni la personne visée ne l'approuvent ; une demande expire au bout de **72 h** ; une seule demande en attente par opération et par compte. La désactivation reste immédiate. Le dernier administrateur des comptes actif ne peut être ni désactivé ni privé de son rôle. Tests automatisés, contrainte en base et mutants.
2 ter. **Supervision et compte de secours (D93, CPT-4b)** : un compte d'administration porte **un seul** rôle (`ACCOUNTS_ADMIN`, `SUPERVISOR` ou `EMERGENCY_ADMIN`). Les écrans de supervision (`/admin/supervision/*`) exigent la portée Tous et une session Administration, même pour les droits transverses `iam.session.*`. Le superviseur n'a aucune action ; l'invariant « au moins un administrateur actif » compte `ACCOUNTS_ADMIN` et `EMERGENCY_ADMIN`, pas `SUPERVISOR`. Le compte de secours ne s'attribue pas par l'API ; chaque connexion crée une alerte (même transaction que la session) puis un e-mail (après la transaction) ; l'alerte s'acquitte par `iam.user.update` en portée Tous, jamais par le compte qui l'a déclenchée (règle du domaine et contrainte en base). Tests automatisés et mutants.
3. **Nul ne modifie ni ne supprime le journal d'audit** : le catalogue ne contient que `audit.log.read` et `audit.log.export`. Test automatisé + déclencheur SQL.
4. La **Direction** est en lecture seule (consulter, télécharger, exporter) sur le métier. Test automatisé.
5. Un utilisateur **ne peut pas modifier ses propres rôles**, SuperAdmin compris (règle à implémenter dans l'attribution de rôle en S3, avec test).
6. Tout changement de rôle est audité (`ROLE_CHANGE`) et exige un MFA récent (step-up).
6 bis. Le changement de responsable d'une entreprise (`bd.company.reassign`) exige aussi un MFA récent (step-up, décision D41, FD-6).
6 ter. Absences et congés (`hr.leave.*`, décision D64) : chacun demande et lit les siennes (portée Propre) ; **valider** ou refuser revient au **manager d'équipe** (rôle `TEAM_MANAGER`, D84) pour ses collaborateurs directs dans l'organigramme RH (pas `users.manager_id`), ou à la RH, **jamais à l'auteur de la demande** ; sans ce rôle, un responsable de l'organigramme ne valide pas (MGR-2) ; la RH et le Super administrateur paramètrent (types, règles, jours fériés, ajustements) ; la Direction lit tout ; un collègue ne voit dans le calendrier que « absent », sans type.
6 quater. Présences et manager d'équipe (D84, MGR-3, MGR-4) : pour le module RH, la portée **Équipe** des droits `hr.leave.approve`, `hr.presence.read` et `hr.presence.declare` désigne les **collaborateurs directs dans l'organigramme RH** (`manager_employee_id`), et non la hiérarchie des comptes des autres modules (écart D58 assumé) ; le manager déclare et corrige dans la fenêtre de saisie de l'employé ; hors de son équipe, un employé est « introuvable ».
7. Aucun export massif pour les rôles chargé de compte, support et formateur. Test automatisé.
8. Droits de base **implicites** pour tout utilisateur authentifié, hors catalogue : consulter son profil, changer son mot de passe, gérer son MFA et voir/révoquer ses propres sessions.

## 6. Décisions prises et points restants

**Décidé le 2026-10-20 :**

- Rôle `TRAINING_MANAGER` (Responsable Investudy) : **ajouté**.
- `SUPER_ADMIN` : **accès complet** (voir la règle 1 pour les garde-fous).
- Portée Équipe : **subordonnés directs** uniquement (`managerId`, un seul niveau).
- **API RH séparée** (`apps/rh-api`, CPT-2, LC-3) : la portée Équipe de **toutes** les permissions `hr.*` désigne les **collaborateurs directs dans l'organigramme RH** (fiches dont le responsable est la fiche de l'appelant, et qui ont un compte lié). Cela change `hr.employee.read` des rôles Responsable commercial et Responsable Investudy, qui suivait la hiérarchie des comptes ; un appelant sans fiche n'a pas d'équipe. Les droits viennent du jeton (LC-2), plus de la base des comptes.
- **MFA obligatoire pour tous les rôles.** Interprétation : « MFA obligatoire » sans distinction vaut pour tout le monde ; un rôle peut être assoupli via `mfaRequired` si besoin.
- Support : lecture seule. Direction : lecture du journal d'audit (ces lectures sont elles-mêmes auditées).
- `FINANCE`, `HR`, `TAX` : conservés mais quasi vides dans le CRM (leur périmètre est l'ERP).

**Restant à valider :**

- Droits fins du rôle `FINANCE` dans le CRM (aujourd'hui : lecture des entreprises, inscriptions, sessions et indicateurs).
- Droits sur l'**agrément** (promesse de paiement) : qui le saisit et le valide ? À préciser avant le sprint Business Development.

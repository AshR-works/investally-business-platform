# Architecture — Investally Business Platform

> **Mise à jour Sprint 1 (ADR-0005)** : la plateforme est composée de **deux produits séparés**, le **CRM** (prioritaire, contient Business Development **et** Investudy) et l'**ERP** (Finance, RH, Fiscalité, reporting de direction). Chaque produit a sa base PostgreSQL et son déploiement. Les sections ci-dessous qui parlent de « la plateforme » s'appliquent à chaque produit ; les contextes sont répartis ainsi :
>
> | Produit | Contextes |
> |---|---|
> | **CRM** (Sprints 1→) | Identity & Access (local), Audit, Documents, Notifications, Business Development, Training / Investudy, Reporting CRM (dashboards AccountManager, HeadOfSales, Investudy, Sécurité, Administration) |
> | **ERP** (après le CRM) | Finance, HR, Tax, Reporting direction (vue 360°), IAM/SSO à extraire |
> | Intégration | Événements CRM → ERP (`EnrollmentConfirmed`, …) via outbox ; ERP → CRM éventuels |
>
> Dans le schéma de la carte des contextes plus bas, les relations BD → Training → Finance restent valables ; la flèche Training → Finance traverse désormais la frontière entre produits (événement uniquement, aucune base partagée).

> Statut : **brouillon Phase 1 (Sprint 0)**, en attente de validation. Les sections vides seront remplies par les phases suivantes.

## System Context
Investally Business Platform est l'ERP interne d'Investally (fintech : marchés financiers, produits structurés, conseil) et d'Investudy (formation professionnelle). Il couvre le parcours : entreprise cible → contact → offre → décharge → relances → RDV DAF/décideur → visite → accord de principe → agrément → inscription → session → formation → certification → suivi → ambassadeur, ainsi que Finance, RH, Fiscalité, Reporting, Sécurité/Audit.

Acteurs : SuperAdmin, Direction, HeadOfSales, AccountManager, Finance, RH, Fiscalité, Formateur, Support.

Intégrations externes (hypothèse v1) : e-mail, SMS/OTP, stockage de fichiers. Toutes derrière des *ports* du Domain/Application.

### Charge réelle (Phase 3 — **confirmée le 2026-10-20** : ≈ 20 utilisateurs au démarrage, 10 employés aujourd'hui)
| Grandeur | Hypothèse | Résultat |
|---|---|---|
| Utilisateurs internes actifs | 20 (croissance possible si recrutement), 8 h/jour | |
| Actions par utilisateur et par jour | 300 (consultations incluses) | 6 000 requêtes/jour |
| QPS moyen | 6 000 ÷ 86 400 | ≈ 0,07 req/s |
| QPS de pointe (×5, dashboards, exports) | | ≈ 0,35 req/s ; marge de sécurité à 20 req/s |
| Lignes d'audit (lectures de documents et écritures tracées) | ≈ 5 000/jour × 1 Ko | ≈ 5 Mo/jour, **≈ 1,8 Go/an** (≈ 18 Go sur 10 ans) |
| Données métier (CRM, formation) | < 0,5 Go/an | négligeable |
| Documents (PDF, décharges, contrats) | ≈ 2 000/an × 1 Mo | ≈ 2 Go/an, **hors base** (stockage objet) |

L'architecture retenue (une base PostgreSQL, ni cache ni file de messages) reste **largement surdimensionnée** pour cette charge : c'est voulu, la marge absorbe une croissance d'un facteur 50 sans changement.

**Premier goulot** : la table `AuditLog` (croissance) et les requêtes d'agrégation des dashboards sur les tables transactionnelles. Pas le débit.

**Techniques adoptées maintenant** : PostgreSQL unique ; index sur clés de recherche ; pagination obligatoire ; partitionnement mensuel de `AuditLog` ; table *outbox* + worker pour e-mail/SMS/événements (travail lent découplé sans broker).
**Techniques différées (déclencheur chiffré)** :
| Technique | Déclencheur |
|---|---|
| Cache (Redis) | p95 d'un endpoint de lecture > 500 ms après indexation |
| Réplica de lecture | CPU primaire > 60 % soutenu ou requêtes de reporting gênant le transactionnel |
| File de messages dédiée (broker) | > 50 jobs/s ou besoin de livraison inter-services |
| Sharding / multi-région / CDN | Non applicable : usage interne, charge < 1 % de ces seuils |
| Extraction en microservice | Contexte prouvé avec équipe et cycle de release propres |

## Layer Map & Dependency Rule

Règle : **les dépendances de code source pointent vers l'intérieur**. Le Domain ne connaît personne.

> Précision sur le contrat initial : le diagramme « Presentation → Application → Domain → Infrastructure » se lit comme un *empilement visuel*, pas comme un sens de dépendance. L'Infrastructure **dépend du** Domain (elle implémente ses interfaces), elle n'est pas en dessous de lui.

```
            ┌────────────────────────────────────────────┐
            │  PRESENTATION  (Controllers, DTO, Guards,  │
            │                 Swagger, routes)           │
            └───────────────────┬────────────────────────┘
                                │ dépend de
                                ▼
            ┌────────────────────────────────────────────┐
            │  APPLICATION  (Use Cases, Commands/Queries,│
            │   Ports sortants : Clock, Mailer, Storage…)│
            └───────────────────┬────────────────────────┘
                                │ dépend de
                                ▼
            ┌────────────────────────────────────────────┐
            │  DOMAIN  (Entities, VO, Aggregates,        │
            │   Domain Services/Events, Repository ifaces)│
            └────────────────────────────────────────────┘
                                ▲
                                │ implémente les interfaces de
            ┌───────────────────┴────────────────────────┐
            │  INFRASTRUCTURE  (Prisma, repositories,    │
            │   Mail, SMS, Storage, Notifications)       │
            └────────────────────────────────────────────┘
   Composition root (module NestJS) : seul endroit qui câble les 4 couches.
```

```mermaid
flowchart TD
    P[Presentation<br/>Controllers · DTO · Guards · Swagger]
    A[Application<br/>Use Cases · Commands · Queries · Ports]
    D[Domain<br/>Entities · VO · Aggregates · Events · Repository interfaces]
    I[Infrastructure<br/>Prisma · Repositories · Mail · SMS · Storage]
    P --> A
    A --> D
    I --> D
    I -. implémente les ports de .-> A
```

### Règles par couche
| Couche | Contient | Interdit |
|---|---|---|
| Domain | Entities, Value Objects, Aggregates, Domain Services, Domain Events, interfaces de repository, règles métier | NestJS, Prisma, PostgreSQL, HTTP, DTO, Controllers, décorateurs de framework |
| Application | Use cases, Commands/Queries, services applicatifs, ports sortants (Mailer, Storage, Clock, IdGenerator, UnitOfWork) | Prisma, SQL, HTTP |
| Infrastructure | Prisma, repositories, adaptateurs e-mail/SMS/stockage | Règles métier |
| Presentation | Controllers, DTO + validation d'entrée, Guards, Swagger | Prisma/SQL direct, logique métier |

### Structure d'un module
```
src/modules/<contexte>/
  domain/          entities/ value-objects/ events/ services/ repositories/ (interfaces)
  application/     commands/ queries/ use-cases/ ports/
  infrastructure/  persistence/ (prisma + mappers) adapters/
  presentation/    controllers/ dto/ guards/
  <contexte>.module.ts   ← composition root du module
```
**Paquets communs** (CPT-0, D88, 2026-12-08) : le code partagé par les services vit dans `packages/` et se compile dans leur dossier `dist` (`pnpm build:packages`), que les API consomment comme des dépendances :
- `packages/noyau` (`@investally/noyau`, ancien `src/shared-kernel/`) : erreurs et événements du domaine, ports (horloge, identifiants), contexte d'acteur. Pas de logique métier d'un contexte ;
- `packages/acces` (`@investally/acces`) : catalogue des permissions, rôles, portées, règle d'accès (LC-2), pur ;
- `packages/audit` (`@investally/audit`) : domaine, ports et services du journal d'audit ; le stockage (Prisma) reste dans chaque service.

Le module `iam` réexporte le domaine d'accès par son `index.ts` ; les autres modules continuent de passer par lui.

**Service des comptes** (CPT-1, D88, 2026-12-10) : `apps/comptes-api`, avec sa base (schémas `iam` et `audit`), reprend par **copie** les modules `iam`, `audit` et `notifications` de `apps/api` (LC-6 : `apps/api` reste entière jusqu'au lot CRM ; dette TD D202). `packages/acces` rattache chaque permission à une plateforme (`plateformes.ts` : `hr` → RH ; `bd`, `training`, `docs`, `reporting` → CRM ; `iam`, `audit` → Administration ; `iam.session.*` transverse). Les règles `pnpm arch` s'appliquent aux trois API (`apps/(api|comptes-api|rh-api)`). Sécurité : `SECURITY.md` §3.1.

**API RH** (CPT-2, D88, 2026-12-10) : `apps/rh-api`, avec sa base (schémas `hr` et `audit`), reprend par copie l'annuaire, l'organigramme, les absences et les présences du module `hr` (sans contrats ni parcours, D90 ; dette D206). Son module `identite` remplace `iam` : vérification du jeton par la clé publique (port `VerificateurDeJeton`), état de session par l'interface interne du service des comptes avec cache de 60 s (`EtatDesSessionsService`, port `SourceEtatDeSession`), gardes et droits du jeton ; l'équipe est fournie par le module `hr` (port `EquipeDeLOrganigramme`, LC-3). Le client HTTP de l'interface interne (`platform/comptes-internes.client.ts`) sert aussi l'annuaire des comptes (`HttpUserDirectory`, LC-4). Sécurité : `SECURITY.md` §3.2.

### Communication entre modules
- Un module n'importe jamais le `domain/` ou `infrastructure/` d'un autre. Il consomme son **API publique** (`index.ts` : use cases exposés, événements) ou ses **événements de domaine**.
- Références entre agrégats **par identifiant** uniquement.
- Pas de jointure Prisma inter-contextes dans le code ; les lectures transverses (reporting) passent par des *read models* dédiés.

### Garde-fous automatiques (Sprint 1)
Tests d'architecture (`dependency-cruiser` ou `eslint-plugin-boundaries`) bloquant la CI si : Domain importe `@nestjs/*`, `@prisma/client`, `class-validator` ; Application importe `@prisma/client` ; Controller importe Prisma ; un module importe les internes d'un autre.

Depuis CPT-0 (D87, D88), `pnpm arch` couvre aussi `apps/web`, `apps/hr-web` et `packages/` : `noyau-pur`, `acces-pur` (ni cadre ni base), `audit-sans-stockage`, `paquet-sans-application` (un paquet n'importe jamais une application ; IW-1 pour `packages/ui`), `application-isolee` (une application n'importe jamais le code d'une autre, sauf les tests de parité d'une interface, dans `test/`). Preuve : `scripts/mutants/cpt0-architecture.py` (6 mutants).

### Violations connues
| Violation | Location | Fix | Status |
|---|---|---|---|
| (aucune — dépôt vide) | | | |

## Bounded Contexts & Context Map
> Statut : **Phase 2 — décisions métier du 2026-10-20 intégrées** (agrément, apprenant, ambassadeur, opportunités multiples). Restent des hypothèses sur le contenu exact de l'agrément (voir « Agrégats et invariants »).

### Classification des sous-domaines
| Contexte | Type | Investissement de modélisation |
|---|---|---|
| **Business Development** (pipeline, offres, décharges, relances, RDV, visites, opportunités, ambassadeurs) | **Core** (hypothèse) | Modèle riche : machine à états, règles de transition, événements |
| **Training / Investudy** (programmes, sessions, inscriptions, présences, certifications) | **Core secondaire** | Modèle riche sur capacité, planning, inscription |
| Finance (factures, paiements, dépenses, fournisseurs, budgets) | Supporting | Invariants financiers solides, pas de sur-ingénierie |
| Tax (TVA, CNPS, échéances) | Supporting | Calendrier d'échéances + suivi de conformité |
| HR (employés, contrats, congés, absences) | Supporting | CRUD + règles de soldes de congés |
| Reporting | Supporting (lecture seule) | Read models, aucune règle métier propre |
| Identity & Access, Audit & Security, Documents, Notifications, Workflow/Calendar | **Generic** | Simple ; librairies/standards éprouvés (JWT, TOTP, argon2) |

### Carte des contextes
```mermaid
flowchart LR
    IAM[Identity & Access]:::g
    AUD[Audit & Security]:::g
    DOC[Documents]:::g
    BD[Business Development<br/>CORE]:::core
    TRN[Training / Investudy<br/>CORE 2]:::core
    FIN[Finance]:::s
    TAX[Tax]:::s
    HR[HR]:::s
    RPT[Reporting]:::s
    BD -- "TrainingApprovalGranted (événement)" --> TRN
    TRN -- "EnrollmentConfirmed (événement)" --> FIN
    TRN -- "CertificationIssued (événement)" --> BD
    FIN -- "PaymentRecorded / InvoiceIssued" --> TAX
    HR -- "PayrollExpense" --> FIN
    IAM -. "OHS : identité de l'acteur" .-> BD & TRN & FIN & TAX & HR
    BD & TRN & FIN & TAX & HR & IAM -. "événements d'audit" .-> AUD
    BD & TRN & FIN & TAX & HR -. "événements → read models" .-> RPT
    BD & TRN & FIN & HR & TAX -. "pièces jointes" .-> DOC
    classDef core fill:#dbeafe,stroke:#1d4ed8;
    classDef s fill:#f3f4f6,stroke:#6b7280;
    classDef g fill:#fef9c3,stroke:#a16207;
```

| Relation | Pattern | Détail |
|---|---|---|
| IAM → autres | Open Host Service | API publique : identité, rôles, permissions de l'acteur courant |
| BD → Training | Customer/Supplier, via événements | Training ne lit jamais les tables de BD ; il reçoit `TrainingApprovalGranted` (l'agrément = promesse de paiement) avec les données utiles copiées : société payeuse, programme, places couvertes, montant, validité |
| Training → BD | Événements | `CertificationIssued` alimente le suivi post-formation et **suggère** un ambassadeur (tâche pour le chargé de compte ; la création reste manuelle) |
| Training → Finance | Événements | Finance crée la facture à partir de `EnrollmentConfirmed`, sans importer le modèle d'inscription (ACL côté Finance) |
| * → Audit | Published Language | Format d'événement d'audit unique et stable |
| * → Reporting | Conformist (lecture seule) | Reporting se conforme aux événements/vues publiés, ne dicte rien |
| Documents | Shared service (open host) | Référence par `documentId` + type d'entité propriétaire |

Sous-couches transverses **Workflow**, **Calendar**, **Notifications** : ports/services techniques génériques consommés par les contextes, sans logique métier propre.

## Domain Glossary (Ubiquitous Language)
Le même mot recouvre des concepts différents selon le contexte : **on ne les unifie pas** (pas de modèle omniscient).

| Term | Meaning | Code name |
|---|---|---|
| Entreprise cible | Société prospectée (BD) | `bd.Prospect` / `Company` dans BD |
| Client (Finance) | Partie facturée ; référence l'`companyId` BD mais possède son propre modèle | `finance.Customer` |
| Organisation cliente (Training) | Société qui finance l'inscription de ses apprenants | `training.SponsorOrganization` |
| Contact | Interlocuteur d'une entreprise dans BD (DAF, décideur…) | `bd.Contact` |
| Apprenant | Personne suivant une formation. **N'a pas de compte et n'interagit pas avec le CRM** : simple fiche saisie par le personnel. Entité distincte du `Contact` (lien facultatif) | `training.Learner` |
| Employé | Salarié d'Investally (RH) ≠ Utilisateur | `hr.Employee` |
| Utilisateur | Compte d'accès à la plateforme (IAM) | `iam.User` |
| Offre | Proposition commerciale déposée chez une entreprise | `bd.Offer` |
| Décharge | Accusé de réception signé de l'offre déposée | `bd.AcknowledgementReceipt` |
| Relance | Action de suivi planifiée après dépôt d'offre | `bd.FollowUp` |
| Rendez-vous | RDV avec DAF ou décideur | `bd.Appointment` (type `FinanceDirector` \| `DecisionMaker`) |
| Visite Investally | Visite du client chez Investally | `bd.Visit` |
| Opportunité | Parcours de qualification d'une entreprise jusqu'à l'accord | `bd.Opportunity` |
| Accord de principe | Engagement de principe du client, étape de l'opportunité | `OpportunityStage.AgreementInPrinciple` |
| Agrément formation | **Promesse de paiement de la formation** donnée par le client (décision du 2026-10-20). Étape qui suit l'accord de principe et précède l'inscription ; sans agrément valide, pas d'inscription | `bd.TrainingApproval` |
| Programme | Catalogue de formation (offre pédagogique) | `training.TrainingProgram` |
| Formation | Programme décliné et planifié | `training.Training` |
| Session | Occurrence datée avec salle, formateur, capacité | `training.TrainingSession` |
| Inscription | Rattachement d'un apprenant à une session | `training.Enrollment` |
| Présence | Participation d'un apprenant à une séance | `training.Attendance` |
| Certification / Attestation | Certificat (réussite) / attestation (suivi) | `training.Certification` / `training.Attestation` |
| Ambassadeur | Client ou apprenant converti en relais commercial. **Création par décision manuelle** du chargé de compte, suggérée après une certification | `bd.Ambassador` |
| Facilitateur | Personne qui met en relation avec une entreprise cible (parfois un de ses employés) ; fiche réutilisable, **distincte de l'ambassadeur**. Le lien entreprise ↔ facilitateur porte la méthode de contact et une commission éventuelle (S4.0, DDR-0012) | `bd.Facilitator`, `bd.CompanyFacilitation` |
| Caisse / Banque | Comptes de trésorerie | `finance.CashAccount` / `BankAccount` |
| Échéance fiscale | Date limite de déclaration (TVA, CNPS…) | `tax.FilingDeadline` |

## Agrégats et invariants (Core)
| Agrégat (racine) | Invariants | Références par ID |
|---|---|---|
| `Opportunity` | Étapes franchies dans l'ordre défini ; pas d'« Accord de principe » sans au moins un RDV décideur tenu (règle active, **dérogation possible par le Responsable commercial avec justification obligatoire et auditée**) ; une opportunité clôturée est immuable. Une entreprise peut avoir **plusieurs opportunités simultanées** | `companyId`, `ownerUserId` |
| `TrainingApproval` (agrément = promesse de paiement) *(hypothèses à confirmer)* | Rattaché à une opportunité ayant l'accord de principe ; montant > 0 et devise (XAF par défaut) ; payeur identifié ; document signé joint ; période de validité ; **états** : demandé → reçu → honoré / expiré / annulé ; annulé ou expiré = les inscriptions non encore réglées sont signalées ; le cumul des inscriptions ne dépasse pas les places ou le montant couverts | `opportunityId`, `companyId`, `programId`, `documentId` |
| `Offer` | Une seule décharge valide par offre ; relances impossibles après décharge refusée/offre retirée ; statut limité aux transitions permises | `companyId`, `opportunityId` |
| `TrainingSession` | Inscrits confirmés ≤ capacité ; pas de double réservation salle/formateur sur un créneau (service de domaine) ; session clôturée = présences figées | `programId`, `roomId`, `trainerId` |
| `Enrollment` | Un apprenant une seule fois par session ; inscription impossible sans agrément valide | `learnerId`, `sessionId`, `approvalId` |
| `Invoice` | Immuable une fois émise (correction = avoir) ; total = somme des lignes ; paiements cumulés ≤ total | `customerId`, `enrollmentId` |
| `LeaveRequest` | Solde suffisant ; pas de chevauchement | `employeeId` |

### Décisions métier du 2026-10-20
| Question | Décision |
|---|---|
| Agrément formation | **Promesse de paiement de la formation** par le client. Il appartient à **Business Development** (résultat du processus commercial) ; Training le reçoit par événement et refuse l'inscription sans agrément valide |
| Plusieurs opportunités par entreprise | **Oui** |
| Apprenant et CRM | L'apprenant **n'interagit pas avec le CRM** (ni compte, ni portail) ; entité distincte du contact |
| Création de l'ambassadeur | **Manuelle** (suggestion après certification) |
| Règle « RDV décideur avant accord de principe » | Active, avec dérogation du Responsable commercial justifiée et auditée |

### Points encore à préciser sur l'agrément (avant le sprint Business Development)
1. Le montant couvre-t-il un **nombre de places**, une **somme globale**, ou les deux ?
2. L'agrément est-il émis **par le client payeur** ou peut-il l'être par un **tiers** (employeur, bailleur, organisme) ?
3. Une **date de validité** et une règle d'**expiration** existent-elles ?
4. Que devient une inscription déjà effectuée si l'agrément est annulé ?
5. Le paiement effectif est-il suivi par le CRM ou seulement par la finance (ERP) ? (Défaut retenu : l'ERP ; le CRM suit seulement l'état de l'agrément.)

## Data & Storage Decisions
### Modèle et moteur
- **PostgreSQL unique**, système d'enregistrement. Modèle **relationnel** : relations nombreuses (société–contact–offre–opportunité), requêtes ad hoc de reporting, intégrité référentielle. Pas de polyglot persistence en v1.
- **Un schéma PostgreSQL par contexte** (`iam`, `audit`, `bd`, `training`, `finance`, `hr`, `tax`, `reporting`, `docs`) ; aucune clé étrangère entre schémas de contextes différents (références par ID applicatif, cohérence assurée par événements). Exception tolérée : `iam.user_id` référencé en simple colonne sans FK dans les autres contextes. À vérifier : support Prisma `multiSchema` selon la version retenue (sinon préfixes de tables `bd_…`).
- Identifiants **UUID v7** générés côté application (portable EF Core, triables par date, pas de séquence exposée). Numéros métier lisibles (facture, session) via séquences dédiées.
- Dates en `timestamptz` UTC. Montants en `numeric(18,2)` avec devise explicite (`Money` : montant + devise, XAF par défaut) ; jamais de flottant.

### Cohérence, isolation et chemins verrouillés
Isolation par défaut : **Read Committed**. Elle autorise le *write skew* sur les chemins « lire puis écrire » ; ils sont protégés explicitement :
| Chemin | Risque | Protection |
|---|---|---|
| Inscription à une session | dépasser la capacité | `SELECT … FOR UPDATE` sur la ligne de session dans la transaction d'inscription |
| Enregistrement d'un paiement | cumul > total facture | verrou sur la facture + contrainte `CHECK` |
| Numérotation des factures | doublons / trous | séquence PostgreSQL ; émission transactionnelle |
| Solde de congés | double validation | verrou sur le solde employé |
| Transition d'`Opportunity`, `Offer`, `TrainingSession` | mises à jour concurrentes | **verrou optimiste** : colonne `version` incrémentée, échec si version obsolète |
| Réservation salle/formateur | chevauchement | contrainte d'exclusion PostgreSQL (`EXCLUDE USING gist` sur plage de temps) en plus de la règle de domaine |
Tout le reste tolère la cohérence éventuelle (reporting, notifications, événements inter-contextes).

### Données transverses
- **Soft delete** (`deletedAt`, `deletedBy`) sur les entités métier ; **jamais** sur `AuditLog` (append-only, pas de suppression). Contraintes d'unicité partielles (`WHERE deletedAt IS NULL`).
- **Versioning** : `version` entier (concurrence optimiste) sur les agrégats ; historique des documents via table de versions.
- **AuditLog** : partitionné par mois, rôle applicatif sans `UPDATE`/`DELETE`, rétention à fixer avec le RSSI/juridique (proposition : 10 ans en ligne pour finance/fiscalité, archivage à froid au-delà). Masquage des champs sensibles dans `oldValue`/`newValue`.
- **Documents** : fichiers en stockage objet compatible S3 (MinIO en dev) ; en base, métadonnées, empreinte SHA-256, version et journal d'accès (création, consultation, modification, téléchargement, export, suppression).
- **Dérivé reconstructible** : tables/vues de `reporting` alimentées par événements et rafraîchies périodiquement ; perte tolérée car reconstruisibles depuis les sources. Pas de CDC ni de moteur de recherche externe en v1 ; recherche via index PostgreSQL (`pg_trgm`, full-text).
- **Outbox transactionnelle** : l'événement de domaine est écrit dans la même transaction que l'agrégat ; un worker le publie (au moins une fois) ; les consommateurs sont idempotents.

## Decision Log
| Date | Decision | Why | Alternatives rejected |
|---|---|---|---|
| 2026-10-20 | Monolithe modulaire, un déploiement, frontières par module (ADR-0001) | Équipe unique, charge modeste, contextes non encore éprouvés | Microservices (monolithe distribué, coût ops), monolithe en couches techniques (couplage) |
| 2026-10-20 | Prisma uniquement dans `infrastructure/` (ADR-0002) | Rend l'ORM remplaçable (EF Core) ; Domain testable sans base | Repositories dans Application, Prisma dans les use cases |
| 2026-10-20 | Entités Domain distinctes des modèles Prisma, mappers explicites (ADR-0003) | Domain pur, migration .NET sans réécriture métier | Réutiliser les types Prisma comme entités (rapide mais couplage fort) |
| 2026-10-20 | Audit par Domain Events + intercepteur applicatif (ADR-0004) | Traçabilité qui/quoi/quand/où/avant/après sans polluer le métier | Triggers SQL seuls (pas d'IP/session), audit manuel dans chaque use case |
| 2026-10-20 | Core = Business Development (+ Training en core secondaire) ; le reste supporting/generic | Là où se trouve l'avantage du parcours prospect → inscrit ; effort de modélisation concentré | Modélisation profonde uniforme (dilution) |
| 2026-10-20 | Pas de modèle unifié « Personne/Société » ; chaque contexte a son modèle, lié par ID et événements | Les mots (Client, Contact, Apprenant, Employé, Utilisateur) ont des invariants différents | Table `Person` partagée (couplage de tous les contextes) |
| 2026-10-20 | Intégration inter-contextes par événements de domaine avec données copiées (pas de lecture des tables d'autrui) | Autonomie des contextes, extraction future possible | Appels directs/joins cross-contexte |
| 2026-10-20 | Charge dimensionnée à ≈ 1,5 req/s de pointe : pas de cache, réplica, broker ni sharding (déclencheurs chiffrés) | Premier goulot = croissance d'AuditLog, pas le débit | Redis/broker d'emblée (complexité sans besoin) |
| 2026-10-20 | PostgreSQL unique, schéma par contexte, sans FK inter-contextes | Frontières appliquées jusqu'à la donnée ; extraction future facilitée | Schéma unique avec FK partout (couplage) |
| 2026-10-20 | Read Committed + verrous explicites + verrou optimiste ; contrainte d'exclusion pour les plannings | Chemins critiques protégés du write skew sans passer tout en Serializable | Serializable global (retries partout) |
| 2026-10-20 | UUID v7 générés côté application ; Money = numeric + devise | Portabilité EF Core, pas de flottants | Entiers auto-incrémentés, float |
| 2026-10-20 | Outbox transactionnelle pour événements, e-mail et SMS | Fiabilité sans broker | Publication directe après commit (perte possible) |
| 2026-10-20 | CRM et ERP séparés : deux déploiements, une base chacun, événements entre eux ; CRM prioritaire et incluant Investudy (ADR-0005) | Décision produit ; livraison anticipée du CRM, isolement des données financières/RH | Monolithe unique, base partagée, deux produits totalement indépendants |
| 2026-11-09 | **RH légère dans le CRM** (annuaire, organigramme, puis absences) ; RH sensible (paie, salaires, pièces, performance) reste à l'ERP ; employé ≠ utilisateur, lien facultatif (ADR-0009, D55 à D58) | Sprint MVP : RH utilisable sans attendre l'ERP ni la décision d'hébergement ; aucune donnée sensible dans le CRM | RH dans l'ERP seulement (ne répond pas à la demande) ; ERP séparé immédiat (intenable en une semaine) |
| 2026-10-20 | L'agrément formation est une **promesse de paiement** détenue par Business Development ; événement `TrainingApprovalGranted` vers Training | Décision métier ; c'est un engagement commercial, pas une validation pédagogique | Agrément dans Training (couple l'inscription au commercial), simple case à cocher |
| 2026-10-20 | Apprenant sans compte ni interaction avec le CRM, entité distincte du contact ; plusieurs opportunités par entreprise ; ambassadeur manuel | Décisions métier ; limite l'exposition des données et la surface d'attaque | Portail apprenant (hors périmètre), création automatique d'ambassadeur |
| 2026-10-20 | SuperAdmin à accès complet, MFA obligatoire pour tous, portée Équipe = subordonnés directs, e-mail via Microsoft 365, audit conservé 10 ans (ADR-0006) | Décisions produit | Séparation des tâches stricte (écartée par la direction) |
| 2026-10-20 | Charge confirmée à ≈ 20 utilisateurs (10 employés) ; architecture inchangée | Aucun seuil de la Phase 3 n'est approché | Réduire (impossible : déjà minimal) |
| 2026-10-20 | Collapse volontaire : pas de CQRS bus ni event sourcing en v1 | Ceremony non justifiée à cette charge ; commands/queries restent des use cases distincts | CQRS complet, event sourcing |

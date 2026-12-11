# Lot des comptes : identité commune, Administration et plateforme RH séparée

**Ouvert le** : 2026-12-08 · **Branche du plan** : `docs/plan-lot-comptes` · **Décisions** : [D82, D85, D86, D87](../../QUESTIONS-ET-DECISIONS.md), [ADR-0021](../../adr/0021-identite-commune-et-plateformes-separees.md), [ADR-0022](../../adr/0022-service-des-comptes-separe.md), [cadrage de la préprod](CADRAGE-PREPROD-IDENTITE-ET-RH.md) · **Classement** : lot **à risque réel** (identité, droits, sessions, données du personnel, D73) : mutants, tests d'IDOR, tests rôle × route et collection Postman obligatoires.

**État** : plan rédigé ; **décisions LC-1 à LC-6 prises le 2026-12-08 ([D88](../../QUESTIONS-ET-DECISIONS.md))**, toutes selon la recommandation : LC-1 = C, LC-2 = A, LC-3 = A, LC-4 = A, LC-5 = A, LC-6 = A. CPT-0 validé et fusionné le 2026-12-08 ([recette](../../SPRINT-CPT-0-RECETTE.md)) ; ajout de `packages/noyau` (dépendance de l'audit). **CPT-1 livré le 2026-12-10** sur `sprint/cpt-1-service-comptes` ([recette](../../SPRINT-CPT-1-RECETTE.md)), à valider ; valeurs par défaut en [D89](../../QUESTIONS-ET-DECISIONS.md) ; CPT-1 validé et fusionné le 2026-12-10 (PR 120, étiquette `cpt-1-validated`). **CPT-2 livré le 2026-12-10** sur `sprint/cpt-2-api-rh` ([recette](../../SPRINT-CPT-2-RECETTE.md)), à valider ; valeurs par défaut en [D90](../../QUESTIONS-ET-DECISIONS.md). CPT-2 validé et fusionné le 2026-12-10 (PR 121, étiquette `cpt-2-validated`). **CPT-3 découpé en deux (D91)** : CPT-3a (application RH sur le service des comptes et l'API RH, avertissement d'inactivité, pile locale des plateformes) livré le 2026-12-10 sur `sprint/cpt-3-applications-web` ([recette](../../SPRINT-CPT-3A-RECETTE.md)) ; CPT-3a validé et fusionné le 2026-12-10 (PR 122, étiquette `cpt-3a-validated`). **CPT-3b livré le 2026-12-10** sur `sprint/cpt-3b-administration` ([recette](../../SPRINT-CPT-3B-RECETTE.md)), à valider ; valeurs par défaut en [D92](../../QUESTIONS-ET-DECISIONS.md). CPT-3b validé et fusionné le 2026-12-10 (PR 123, étiquette `cpt-3b-validated`). **CPT-4 arbitré le 2026-12-10 ([D93](../../QUESTIONS-ET-DECISIONS.md), [arbitrage](ARBITRAGE-CPT-4-ADMINISTRATION-SEPAREE.md))** et découpé en deux : **CPT-4a livré le 2026-12-10** sur `sprint/cpt-4-administration-separee` ([recette](../../SPRINT-CPT-4A-RECETTE.md)), à valider : rôle exclusif Administrateur des comptes, entrée réservée à l'Administration, validation à deux, second administrateur en ligne de commande ; CPT-4a validé et fusionné le 2026-12-10 (PR 124, étiquette `cpt-4a-validated`). CPT-4b validé et fusionné le 2026-12-11 (PR 125, étiquette `cpt-4b-validated`, [recette](../../SPRINT-CPT-4B-RECETTE.md)) : superviseur en lecture seule, cinq écrans de supervision, compte de secours avec bandeau, audit et e-mail à chaque connexion ; valeurs par défaut en [D94](../../QUESTIONS-ET-DECISIONS.md). **CPT-5 reporté au serveur de préproduction** (D95, dépend de PP-Q5) : pas d'installation de Docker sur le poste.

## 1. But
Construire ce que la préprod doit prouver (CAD-PP-1 = B) :
- un **service des comptes** séparé, avec sa base : comptes, mots de passe, seconds facteurs, rôles, sessions (ADR-0022) ;
- une **plateforme RH** séparée, avec son API et sa base : organigramme et absences (RH V1, D81) ;
- une **application Administration** : comptes, rôles, sessions, exports, validation à deux (IW-6), compte de secours (IW-7) ;
- **une session par plateforme** sur le même écran de connexion, déconnexion après 3 h d'inactivité avec avertissement (IW-3), révocation de toutes les sessions d'un compte ou d'une seule plateforme (IW-4).

Le lot s'arrête quand les lignes 1 à 7 et 12 du [critère de fin de la préprod](CADRAGE-PREPROD-IDENTITE-ET-RH.md) passent **sur la pile locale** (Docker, `deploy/plateformes/`). Les lignes 8 à 11 (restauration hors serveur, e-mails réels, HTTPS) demandent le serveur, le DNS et M365 : elles relèvent de l'installation de la préprod.

## 2. État de départ (lu dans le code le 2026-12-08)
| Point | Aujourd'hui | Fichier |
|---|---|---|
| Jeton d'accès | JWT ES256, 15 minutes ; contient `sub`, `sid`, `amr`, `iss`, `aud`, `jti` ; **aucun droit** | `iam/infrastructure/es256-access-token.service.ts`, `iam/domain/session-policy.ts` |
| Rafraîchissement | Jeton opaque (empreinte SHA-256 en base), rotation à chaque usage, détection de réutilisation ; cookie `crm_refresh` `HttpOnly`, `SameSite=Strict`, `path=/api/v1/auth`, sans `domain` | `iam/application/refresh-session.use-case.ts`, `iam/presentation/auth.controller.ts` |
| Sessions | Table `iam.user_sessions` ; inactivité 8 h ; durée absolue 7 jours, 12 h pour les rôles privilégiés ; **aucune notion de plateforme** | `iam/domain/user-session.ts`, `session-policy.ts` |
| Vérification d'une requête | `@Protected` : à **chaque requête**, relecture en base de la session, du compte, des droits et de l'équipe (`iam.users.manager_id`) | `iam/presentation/protected.decorator.ts`, `iam/application/authorization.service.ts` |
| Couplage RH → comptes | Le module RH importe `Protected`, `Access`, `decideFor`, `visibilityFor`… depuis `iam/index.ts` ; le port `UserDirectory` **lit directement `iam.users`** (lien employé ↔ compte, comptes assignables) | `hr/infrastructure/prisma-user-directory.ts`, `hr/hr.module.ts` |
| Identifiants de compte côté RH | UUID sans clé étrangère vers `iam` (D161) : `Employee.userId`, auteurs des demandes et décisions d'absence, etc. | `apps/api/prisma/schema.prisma` |
| Audit | Appel explicite `AUDIT_RECORDER.record(...)` ; `audit` ne dépend pas de `iam` | `modules/audit/` |
| E-mails | Fournisseur `microsoft365` déjà présent (Graph) ; utilisé par les invitations et la réinitialisation du mot de passe | `modules/notifications/`, `platform/app-config.loader.ts` |
| Publication | `RELEASED_DOMAINS` et `ReleaseGateGuard` masquent les domaines non publiés (404) | `platform/released-domains.ts`, `release-gate.guard.ts` |
| Écart d'architecture | `training` importe `iam/domain/roles` directement (contraire à la règle `frontiere-de-module`, à vérifier avec `pnpm arch`) | `modules/training/` |

**Conséquence principale** : la vérification des droits suppose aujourd'hui l'accès à la base des comptes. Une API RH qui n'a que la clé publique (ADR-0022) ne peut pas fonctionner sans changer la façon dont les droits et l'état de la session lui parviennent (LC-1, LC-2).

**Simplification** : la V1 n'a jamais été déployée (aucun serveur, PP-Q5) et la préprod n'a que des données fictives (CAD-PP-5). **Il n'y a aucune donnée réelle à migrer** ; les bases du service des comptes et de la RH partent de leurs migrations et du jeu `demo`.

## 3. Décisions (LC-1 à LC-6, prises le 2026-12-08, D88)
Grille commune : **Sécurité** 5 · **Isolation des pannes** (réponse 1 du DG) 4 · **Charge pour un développeur seul** 5 · **Réversibilité** 3. Maximum : 17 × 5 = **85**. Notes de 1 (mauvais) à 5 (bon), modifiables.

### LC-1 — Comment une plateforme vérifie-t-elle une requête ?
**Décidé le 2026-12-08 : C** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe |
|---|---|
| **A. Jeton seul** | La plateforme vérifie la signature et l'échéance du jeton, sans rien demander au service des comptes. Une révocation prend effet à la fin du jeton (15 min au plus) |
| **B. Question à chaque requête** | La plateforme demande au service des comptes, à chaque requête, si la session est valide |
| **C. Jeton et état de session en cache court** | La plateforme vérifie le jeton, puis l'état de la session (`sid`) auprès du service des comptes, mémorisé **60 secondes**. Si le service des comptes ne répond pas, le jeton reste accepté jusqu'à son échéance |

| Option | Sécurité 5 | Isolation 4 | Charge 5 | Réversibilité 3 | **Total /85** |
|---|---|---|---|---|---|
| A | 2 | 5 | 5 | 4 | **67** |
| B | 5 | 1 | 3 | 4 | **56** |
| C | 4 | 4 | 3 | 4 | **63** |

**Écart entre la grille et la recommandation** : A gagne sur la charge, mais le critère de fin (ligne 3) exige qu'une révocation **coupe** l'accès ; 15 minutes de délai après la coupure d'un compte compromis ne le satisfont pas. B fait tomber toutes les plateformes avec le service des comptes, contre la ligne 7.
**Recommandation : C.** Coupure effective en une minute au plus ; service des comptes arrêté : les sessions ouvertes continuent jusqu'à 15 minutes, aucune nouvelle connexion (comportement déjà écrit dans l'ADR-0022).

### LC-2 — Où vivent les rôles et les droits, et comment arrivent-ils à la plateforme ?
**Décidé le 2026-12-08 : A** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe |
|---|---|
| **A. Catalogue central, droits dans le jeton** | Le service des comptes garde le catalogue des rôles et des permissions (comme aujourd'hui) ; le jeton porte les droits **de la plateforme visée** (`aud`) et leur portée. L'accès à une plateforme découle des droits : un compte sans aucun droit `hr.*` n'entre pas dans la RH (réponse neutre) |
| **B. Droits gérés par chaque plateforme** | Le service des comptes ne connaît que l'accès à chaque plateforme ; chaque plateforme garde ses propres rôles |
| **C. Droits demandés à la volée** | Le jeton ne porte rien ; la plateforme demande les droits au service des comptes (en cache court) |

| Option | Sécurité 5 | Isolation 4 | Charge 5 | Réversibilité 3 | **Total /85** |
|---|---|---|---|---|---|
| A | 4 | 5 | 4 | 4 | **72** |
| B | 3 | 5 | 2 | 2 | **51** |
| C | 4 | 3 | 3 | 4 | **59** |

A garde une seule administration des droits, donc une seule validation à deux (IW-6), et réutilise le catalogue existant. Un changement de rôle prend effet au prochain jeton (15 min au plus) ; une révocation (LC-1) reste le moyen d'effet immédiat.
**Recommandation : A.**

### LC-3 — Que signifie la portée « Équipe » dans la plateforme RH ?
**Décidé le 2026-12-08 : A** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
Aujourd'hui, l'équipe vient de la hiérarchie des comptes (`iam.users.manager_id`), sauf pour le Manager d'équipe, pour qui le module RH lit l'organigramme (D84, écart D200). La plateforme RH n'aura plus accès à la hiérarchie des comptes.

| Option | Principe |
|---|---|
| **A. Organigramme RH partout dans la RH** | Dans la plateforme RH, « Équipe » = collaborateurs directs de l'organigramme RH, pour tous les rôles. Lève l'écart D200 pour la RH |
| **B. Hiérarchie des comptes recopiée** | Le jeton (ou une copie) porte la liste des subordonnés selon les comptes |

**Recommandation : A.** La RH est la source de l'organigramme ; recopier une seconde hiérarchie entretiendrait deux vérités. **Effet à connaître** : deux rôles ont aujourd'hui `hr.employee.read` en portée « Équipe » selon la hiérarchie des comptes (`iam/domain/roles.ts`, l. 96 et 133) ; avec A, ils verront les fiches de leurs collaborateurs directs de l'organigramme. Le changement sera écrit dans `RBAC.md` et couvert par un test.

### LC-4 — Comment la RH connaît-elle les comptes (lien employé ↔ compte) ?
**Décidé le 2026-12-08 : A** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
Le port `UserDirectory` lit aujourd'hui `iam.users` (nom, état, responsable) pour lier une fiche à un compte et lister les comptes assignables.

| Option | Principe |
|---|---|
| **A. Interface interne de lecture** | La RH interroge le service des comptes par l'interface interne signée (D87), sur le réseau des échanges : recherche des comptes assignables, nom et état d'un compte |
| **B. Copie par événements** | Le service des comptes publie « compte créé, modifié, désactivé » par la boîte d'envoi ; la RH garde une copie |

**Recommandation : A pour ce lot.** Les besoins sont rares (geste d'administration RH) et la boîte d'envoi n'existe pas encore ; B pourra la remplacer quand le canal sera construit. Si le service des comptes est arrêté, la liaison d'une fiche à un compte est indisponible, le reste de la RH fonctionne.

### LC-5 — Comment découper le code ?
**Décidé le 2026-12-08 : A** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe |
|---|---|
| **A. Nouvelles applications, code déplacé** | `apps/comptes-api` (modules `iam`, `audit`, `notifications`) et `apps/rh-api` (modules `hr`, `audit`) ; le code commun part dans `packages/` : `packages/acces` (vérification du jeton, `@Protected`, portées, catalogue des permissions) et `packages/audit` ; chaque API a son schéma Prisma et ses migrations. Le code est **déplacé** (historique Git conservé), pas réécrit |
| **B. Une seule API, plusieurs points d'entrée** | `apps/api` garde tout le code et produit deux processus (comptes, RH), chacun avec sa base |

**Recommandation : A**, conforme à D87 (un dossier par service). B garderait dans chaque image le code et les secrets de l'autre service.

### LC-6 — Que devient l'API actuelle (`apps/api`) pendant la transition ?
**Décidé le 2026-12-08 : A** ([D88](../../QUESTIONS-ET-DECISIONS.md)).
Le CRM (`apps/web`) et Investudy continuent d'évoluer sur l'API actuelle jusqu'au lot CRM (ordre : identité, RH, Finance, puis CRM et Assets).

| Option | Principe |
|---|---|
| **A. Elle reste entière** | `apps/api` garde ses modules `iam` et `hr` tant que le CRM n'est pas migré ; le code commun extrait (`packages/acces`, `packages/audit`) est utilisé par les trois API ; le module `hr` de `apps/api` est gelé (D193 : les écrans RH du CRM disparaîtront) |
| **B. Elle consomme déjà le service des comptes** | Le CRM passe tout de suite au service des comptes |

**Recommandation : A.** B avancerait le CRM avant la Finance (contraire à l'ordre de la question 8) et doublerait la charge du lot. **Dette assumée** : deux implémentations des comptes coexistent (celle de `apps/api` et le service des comptes) jusqu'au lot CRM ; la règle : aucune nouvelle fonction de comptes dans `apps/api`.

## 4. Découpage proposé (une PR par sous-lot, « Je valide CPT-x », étiquette `cpt-x-validated`)
| Sous-lot | Contenu | Preuves attendues |
|---|---|---|
| **CPT-0 : socle commun** | `packages/acces` et `packages/audit` extraits (LC-5) ; correction de l'import direct de `training` ; règles `pnpm arch` étendues aux nouvelles applications (aucun import d'un service à l'autre, `packages/ui` sans écran métier, IW-1) ; catalogue pnpm commun (IW-2). **Aucun changement de comportement** | `pnpm run ci` vert ; tests inchangés ; règle d'architecture prouvée par un import interdit volontaire |
| **CPT-1 : service des comptes** | `apps/comptes-api` et sa base ; session **par plateforme** (colonne plateforme, plateforme déduite de l'adresse appelante, cookie par sous-domaine) ; jeton portant les droits de la plateforme visée (LC-2) ; interface interne d'état de session et de lecture des comptes (LC-1, LC-4), authentifiée par jeton de service ; inactivité 3 h (1 h prévue pour la Finance), durées absolues inchangées (IW-3) ; révocation toutes plateformes ou une seule, auditée (IW-4) ; e-mails par le fournisseur `microsoft365` | Tests unitaires et d'intégration (base jetable) ; rôle × route ; IDOR ; mutants : plateforme du jeton, révocation par plateforme, durée d'inactivité, jeton de service ; Postman |
| **CPT-2 : API RH séparée** | `apps/rh-api` et sa base ; vérification du jeton par la clé publique et de la session par le cache de 60 s (LC-1) ; portée « Équipe » = organigramme (LC-3) ; `UserDirectory` par l'interface interne (LC-4) ; journal d'audit propre ; aucun fichier (PP-Q4) | Tests existants du module RH repris ; rôle × route ; IDOR ; mutants : jeton d'une autre plateforme refusé, session révoquée refusée en une minute, compte sans droit RH refusé ; essai « service des comptes arrêté » (critère, ligne 7) ; Postman |
| **CPT-3 : applications web** | `apps/hr-web` branchée sur les nouvelles API ; écran et client de connexion communs dans `packages/ui` ; **avertissement avant déconnexion** (fenêtre « Rester connecté », clavier, annonce, WCAG 2.2.1), inactivité partagée entre onglets (IW-3) ; `apps/admin-web` : comptes, rôles, sessions et révocation, exports d'administration | Vitest ; audit d'accessibilité (`scripts/a11y-audit.mjs`) ; fiches de test d'interface ; recette sur pile locale |
| **CPT-4 : administration séparée** | Comptes d'administration **sans accès métier**, distincts des comptes métier (IW-6) ; **validation à deux** : un changement des droits d'un administrateur reste en attente jusqu'à l'approbation d'un second ; rôle **superviseur** en lecture seule (connexions, sessions, erreurs, sans contenu des données) ; **compte de secours** limité à l'administration des comptes, **alerte à chaque usage** (IW-7) | Mutants : validation à deux contournée, auto-approbation, secours sans alerte, administrateur qui lit la RH ; rôle × route ; critère, lignes 5 et 6 |
| **CPT-5 : essai d'ensemble** (reporté, D95) | Compositions `deploy/plateformes/` construites et démarrées **sur le serveur de préproduction** (D95 : pas de Docker sur le poste) ; générateur de secrets par plateforme ; essais d'isolation des pannes (RH arrêtée, base RH arrêtée, service des comptes arrêté) ; cahier de recette des lignes 1 à 7 et 12 | Cahier de recette ; captures ; journal des essais |

Ordre : CPT-0, puis CPT-1, puis CPT-2 ; CPT-3 et CPT-4 peuvent se chevaucher une fois CPT-1 livré ; CPT-5 à la fin. Le suivi Docker (générateur de secrets, Dockerfiles, essai des compositions) est tenu dans `deploy/plateformes/SUIVI-DOCKER.md`.

## 5. Points d'attention
1. **Rôles et accès aux plateformes** : tous les rôles métier ont aujourd'hui des droits `hr.*` (chacun demande ses absences) ; avec LC-2 A, chaque compte métier accède donc à la RH, ce qui est voulu. Les comptes d'administration (IW-6) n'en ont aucun.
2. **Routes** : la répartition `/api/v1/auth/*` vers le service des comptes et le reste de `/api/*` vers la plateforme (aiguilleur, `deploy/plateformes/`) est confirmée par ce plan ; le cookie de rafraîchissement reste limité à `/api/v1/auth` et au sous-domaine, donc une session par plateforme.
3. **Clé privée** : seule `apps/comptes-api` la reçoit ; le chargement de la configuration de `apps/rh-api` ne doit **pas** l'exiger (aujourd'hui, l'API refuse de démarrer en production sans elle).
4. **Supervision** : dans ce lot, le superviseur voit ce que détient le service des comptes (connexions, sessions, refus d'accès) et l'état des services. La remontée expurgée du journal RH (D87) arrive avec la boîte d'envoi.
5. **Dette D200** levée pour la RH si LC-3 = A ; elle demeure dans `apps/api` (CRM) jusqu'au lot CRM.
6. **Charge** (risque R9) : six sous-lots pour un développeur seul ; aucune date n'est annoncée.

## 6. Hors périmètre
Finance, CRM, Assets ; boîte d'envoi et remontée de l'audit (D87, au premier besoin) ; demandes de formation (D192) ; contrats, parcours et présences dans la RH V1 (D191 ; présences reprises dans `apps/hr-web` par RH-5, à confirmer pour la V1) ; fournisseur d'identité externe et déconnexion unique ; installation sur un serveur (PP-Q2, PP-Q5, PP-Q6).

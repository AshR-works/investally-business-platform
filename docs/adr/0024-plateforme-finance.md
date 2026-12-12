# ADR-0024 — Plateforme Finance : applications, modules et garanties comptables

| | |
|---|---|
| **Statut** | **Accepté** (2026-12-11, Direction produit, D98, décision FR0-1) |
| **Contexte** | La V1 de Finance réunit le socle, le contrôle interne, les budgets et dépenses, le noyau comptable SYSCOHADA et la reprise (D96, [ADR-0023](0023-finance-v1-socle-comptable-et-depenses.md)) ; elle se construit noyau comptable d'abord (D97). Finance est une plateforme séparée : son processus, sa base et son adresse (ADR-0021), sur un serveur dédié (D87), derrière l'identité commune (ADR-0022). L'API RH séparée a montré le chemin (lot des comptes). Le RAF exige une comptabilité inaltérable : numérotation continue, écriture validée jamais modifiée, chaînage des écritures (FIN-CPT-14), piste d'audit. |
| **Lié à** | [Plan du lot R0](../cadrages/finance/LOT-FINANCE-R0-CADRAGE-TECHNIQUE.md), [modèle de données](../cadrages/finance/FINANCE-09-MODELE-DE-DONNEES.md), [registre des exigences](../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md), ADR-0001, ADR-0002, ADR-0004, ADR-0008, ADR-0021, ADR-0022, ADR-0023 |

## Ce qui découle des décisions déjà prises (non rediscuté)
- **Deux applications** : `apps/finance-api` (NestJS 11, Prisma 7, CommonJS, Node 22) et `apps/finance-web` (Next.js 16, composants de `packages/ui`), dans le dépôt commun (D87), avec une image et un déploiement chacune.
- **Base propre** : instance PostgreSQL 17 dédiée (`finance-db`, D85), migrations Prisma propres à la Finance.
- **Identité** : jeton d'accès ES256 d'audience `investally:finance` vérifié avec la clé publique du service des comptes ; état de la session et droits demandés au service des comptes par son interface interne signée ; une panne du service des comptes est une réponse traitée, jamais une exception (comme `apps/rh-api`).
- **Droits** : catalogue commun `@investally/acces` ; permissions du domaine `finance`, rattaché à `Plateforme.Finance` ; vérification à chaque requête, par objet, refus par défaut, objet hors portée « introuvable ».
- **Audit** : journal complet dans la base Finance (ADR-0004), remontée expurgée au superviseur par la boîte d'envoi quand elle sera construite (D87).
- **Échanges** : aucun échange avec une autre plateforme en V1. Les commissions des facilitateurs (CRM) et la paie agrégée (RH) passeront par la boîte d'envoi, en V2 ou plus tard, sur la liste fermée d'événements validée par la Direction générale.
- **Justificatifs** : stockés derrière le port `ObjectStorage` (ADR-0008), dans l'espace de la Finance, jamais dans la base.

## Ce que cet ADR décide

### 1. Découpage en modules
| Module | Rôle | Release |
|---|---|---|
| `identite` | Authentification de la requête, droits, état de session (repris du modèle RH) | R1 |
| `audit` | Journal transactionnel de la Finance | R1 |
| `parametrage` | Dossier, exercices et périodes, plan de comptes, codes de taxe datés, journaux, pays | R1 |
| `comptabilite` | Pièces et lignes, validation, numérotation, contrepassation, chaînage, lettrage, éditions, clôture de période | R1 |
| `tiers` | Fournisseurs et clients, régimes fiscaux, conditions et modes de paiement | R2 |
| `facturation` | Factures et avoirs clients et fournisseurs, génération de leurs écritures | R2 |
| `depenses` | Budgets et révisions, demandes, approbations, commandes, réceptions, petite caisse | R3 |
| `tresorerie` | Comptes de banque, caisse et mobile money, paiements, rapprochement | R4 |
| `reprise` | Import rejouable de l'exercice en cours, contrôles et procès-verbal | R5 |

**Amendement du 2026-12-12 (D102)** : `parametrage` et `comptabilite` forment **un seul contexte** au sens de D70 (une écriture n'existe pas sans son dossier, son exercice, son journal et ses comptes) ; leurs tables vivent dans **un seul schéma PostgreSQL, `comptabilite`**, avec des clés étrangères entre elles. Les deux modules de code restent distincts. Les autres modules y font référence par identifiant, sans clé étrangère.

Schémas de l'architecture à chaque release : [plan des releases](../cadrages/finance/FINANCE-08-PLAN-DE-RELEASES.md), section 3.

**Règle** : seul le module `comptabilite` écrit des écritures. Les autres modules lui envoient une **demande de comptabilisation** par son point d'entrée public (`comptabilite/index.ts`), dans la même transaction que leur propre opération. `pnpm arch` vérifie la frontière, comme pour les autres modules.

### 2. Garanties comptables portées par la base
Les règles d'intangibilité sont vérifiées **deux fois** : dans le domaine, et dans PostgreSQL, pour qu'aucun chemin (script, migration, erreur de code) ne puisse les contourner.
- **Montants** : entiers en francs CFA (`bigint`), jamais de décimales ni de flottants ; une contrainte refuse un montant négatif et une ligne portant à la fois un débit et un crédit.
- **Pièce validée figée** : un déclencheur refuse toute modification et toute suppression d'une pièce validée ou de ses lignes ; la correction passe par une contrepassation (nouvelle pièce).
- **Équilibre** : une contrainte différée vérifie, à la validation, que le total des débits égale le total des crédits.
- **Numérotation** : un compteur par journal et par exercice, verrouillé dans la transaction de validation ; numéro attribué à la validation seulement, sans trou ; unicité garantie par un index.
- **Période close** : un déclencheur refuse toute pièce datée dans une période close ou avant la date de verrouillage.
- **Chaînage** : à la validation, l'empreinte SHA-256 de la pièce (contenu canonique et empreinte de la pièce précédente du même dossier) est enregistrée ; un contrôle recalcule la chaîne à la demande.
- **Rien n'est supprimé** dans les données de gestion (tiers, comptes, budgets, demandes) : désactivation ou annulation motivée.

### 3. Liaison avec le service des comptes
Le service des comptes est sur le serveur partagé, Finance sur son serveur dédié (D87). Proposition : **interface interne sur HTTPS avec certificat, filtrée par adresse**, avec le jeton de service de la Finance (D87) ; la clé publique de signature est copiée dans la configuration de la Finance. Le choix exact du réseau (tunnel ou HTTPS filtré) est confirmé à l'installation du serveur (PP-Q5).

## Options considérées pour les garanties (point 2)
| Option | Principe | Avis |
|---|---|---|
| A. Dans l'application seulement | Le domaine vérifie tout, la base stocke | Plus simple ; une erreur de code ou un script peut altérer une pièce validée |
| **B. Domaine et base** (retenue) | Mêmes règles dans le domaine et en contraintes ou déclencheurs PostgreSQL | Un peu plus de travail ; la base refuse elle-même toute altération, ce que le RAF et le RCCI peuvent vérifier |
| C. Journal externe d'horodatage | Empreintes publiées hors de l'entreprise | Preuve plus forte ; dépendance externe non demandée : écartée pour la V1 |

## Conséquences
- (+) Une écriture validée est inaltérable même en cas d'erreur de code ; le chaînage le prouve à l'auditeur.
- (+) Les modules de gestion ne touchent jamais aux écritures : un seul endroit à éprouver par des mutants.
- (+) Même modèle d'identité que la RH : pas de nouveau mécanisme de sécurité.
- (−) Les migrations doivent créer et tester les déclencheurs ; les tests d'intégration doivent prouver que la base refuse une altération directe.
- (−) Une liaison réseau entre deux serveurs : une panne de lien bloque les connexions à la Finance (le service des comptes reste un point commun assumé, ADR-0021).

## À revoir si
Une exigence de preuve externe (horodatage) apparaît ; plusieurs sociétés doivent être consolidées ; le serveur dédié à la Finance n'est pas obtenu.

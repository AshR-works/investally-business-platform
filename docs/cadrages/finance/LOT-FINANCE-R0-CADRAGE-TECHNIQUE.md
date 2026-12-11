# Lot Finance R0 : cadrage technique de la plateforme Finance

**Ouvert le** : 2026-12-11 · **Branche** : `sprint/fin-r0-cadrage-technique` · **Décisions de départ** : [D80](../../QUESTIONS-ET-DECISIONS.md), [D82](../../QUESTIONS-ET-DECISIONS.md), [D87](../../QUESTIONS-ET-DECISIONS.md), [D96](../../QUESTIONS-ET-DECISIONS.md), [D97](../../QUESTIONS-ET-DECISIONS.md) ; [ADR-0021](../../adr/0021-identite-commune-et-plateformes-separees.md), [ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md) · **Plan des releases** : [FINANCE-08](FINANCE-08-PLAN-DE-RELEASES.md)

**État** : documents rédigés ; **FR0-1 à FR0-3 décidées le 2026-12-11** (D98 : ADR-0024 accepté, FR0-2 = B, FR0-3 = C) ; note au RAF à envoyer ; relecture du RAF et du RCCI à obtenir.

## 1. But
Préparer la construction de la V1 de Finance **sans écrire de code de production** :
- fixer l'architecture de la plateforme : applications, modules, base, liaison avec le service des comptes ;
- écrire le modèle de données du noyau comptable et des dépenses, avec ses invariants ;
- définir les rôles Finance et la séparation des tâches ;
- obtenir du RAF les réponses aux harmonisations et les pièces qui débloquent R1.

R0 s'arrête quand ces documents sont validés par la Direction produit, relus par le RAF (et le RCCI pour les droits), et que les pièces P1 à P4 sont reçues ou datées.

## 2. État de départ (lu dans le code le 2026-12-11)
| Point | Aujourd'hui | Fichier |
|---|---|---|
| Code Finance | **Aucun** : ni `apps/finance-api` ni `apps/finance-web` | `apps/` |
| Déploiement | Composition prévue sur le serveur dédié à la Finance (D87) : base `finance-db`, images `finance-api` et `finance-web` « à créer », liaison avec le service des comptes « à définir avec le lot Finance » | `deploy/plateformes/serveur-finance/` |
| Plateforme dans le catalogue | `Plateforme.Finance` existe ; le domaine de permissions `finance` lui est rattaché ; **aucune permission `finance.*`** n'existe encore | `packages/acces/src/plateformes.ts`, `permission-catalog.ts` |
| Rôle `FINANCE` | Rôle du CRM (préparation de facturation, commissions) ; il n'ouvre pas la plateforme Finance | `packages/acces/src/roles.ts` |
| Modèle à suivre | API RH séparée : NestJS, Prisma, base propre ; jeton ES256 vérifié avec la clé publique ; état de la session demandé au service des comptes par son interface interne, avec panne traitée comme une réponse | `apps/rh-api/src/modules/identite/`, `platform/comptes-internes.client.ts` |

## 3. Livrables
| # | Livrable | Document | Décision |
|---|---|---|---|
| 1 | Architecture de la plateforme Finance | [ADR-0024](../../adr/0024-plateforme-finance.md) | **FR0-1** : accepté |
| 2 | Modèle de données de la V1 | [FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md) | Validé avec FR0-1 |
| 3 | Rôles Finance et séparation des tâches | [arbitrage](ARBITRAGE-FINANCE-ROLES-ET-SEPARATION-DES-TACHES.md) | **FR0-2 = B** (huit rôles), **FR0-3 = C** (socle et matrice) |
| 4 | Note au RAF : harmonisations H1 à H7 et pièces P1 à P11 | [FINANCE-10](FINANCE-10-NOTE-AU-RAF-HARMONISATIONS-ET-PIECES.md) | Envoi par la Direction produit |

## 4. Ce qui attend d'autres personnes
| Qui | Quoi | Bloque |
|---|---|---|
| RAF | Réponses H1 à H7 ; pièces P1 à P4 (plan de comptes avec rubriques, codes TVA et déclaration, journaux, jeu de test n° 1). Un plan de comptes reçu le 2026-12-11 ne convient pas en l'état ([contrôle](FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md)) ; un plan rapproché est remis au RAF à compléter (D99) : P1 reste à recevoir | R1 |
| RAF | Pièces P5 à P7 | R2 |
| RCCI | Réponses C1 à C10 ([fiche de séance](FICHE-RCCI-REUNION-FINANCE-2026-12-07.md)) : actions incompatibles, contrôle compensatoire, signatures | Valeurs de FR0-3, puis R3 |
| Expert-comptable | Validation du plan de comptes et des exports (ADR-0023) | Recette de R1 |
| Hébergement | Serveur dédié à la Finance (D87) et liaison avec le serveur partagé | Préproduction de Finance, pas le développement |

## 5. Critère de fin
1. ✅ FR0-1, FR0-2 et FR0-3 décidées et consignées au registre (D98).
2. ✅ ADR-0024 accepté ; modèle de données à faire relire par le RAF.
3. Note au RAF envoyée ; réponses H1 à H7 reçues ou datées.
4. Pièces P1 à P4 reçues, ou date de remise connue.
5. Plan des releases confirmé ou corrigé (tailles revues).

Pas de mutants ni de recette d'écran dans ce lot : il ne produit aucun code.

## 6. Suite
**R1 — noyau comptable** ([plan](FINANCE-08-PLAN-DE-RELEASES.md) § 3) : squelette de `finance-api` et `finance-web` sur le modèle de la RH, puis dossier, plan de comptes, taxes, journaux, saisie et validation, contrepassation, chaînage, éditions. Premier lot à risque réel du domaine : mutants sur la numérotation, l'équilibre, l'intangibilité et le chaînage.

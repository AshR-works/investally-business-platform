# Arbitrage : rôle du RAF dans la Finance et correction d'une pièce validée

*2026-12-20 · **en attente de décision** · demande de la direction produit : « créer le rôle RAF, lui donner tous les droits sur l'application, modifier une pièce validée » · décisions concernées : D111, D116, D121, D127, R1b-2 · [ADR-0024](../../adr/0024-plateforme-finance.md)*

## Contexte
Pendant les essais de G-b, la direction produit a constaté que le comptable ne peut ni créer de compte, ni tenir les codes de taxe, ni ouvrir un exercice, ni modifier une pièce validée. Elle demande un rôle RAF qui ait **tous les droits**, y compris **modifier une pièce validée**.

**Ce qui existe au 2026-12-20 (lu dans `packages/acces/src/roles.ts`) :**

| Action | Saisie | Comptable | Responsable financier | Administrateur des comptes |
|---|---|---|---|---|
| Saisir une pièce (brouillon modifiable) | ✅ | ✅ | ❌ | ❌ |
| Valider la pièce d'un autre (D111) | ❌ | ✅ | ✅ | ❌ |
| Contrepasser une pièce validée | ✅ | ✅ | ❌ | ❌ |
| Ouvrir un exercice (R1b-2) | ❌ | ❌ | ✅ | ❌ |
| Tenir les codes de taxe et la tolérance (D121, D122) | ❌ | ❌ | ✅ | ❌ |
| Lancer le contrôle de la chaîne (D103) | ❌ | ❌ | ✅ | ❌ |
| Créer un compte du plan (D116) | ❌ | ❌ | ❌ | ✅ |
| Créer une société, habiliter les personnes (D127) | ❌ | ❌ | ❌ | ✅ |
| Modifier une pièce validée | ❌ | ❌ | ❌ | ❌ (personne) |

Le rôle « Responsable financier » (`FIN_MANAGER`) est celui du RAF aujourd'hui, mais il **ne saisit pas** et ne crée pas de compte.

**Ce qui ne peut pas bouger sans conséquence :**
- **Pièce validée intangible.** L'Acte uniforme OHADA relatif au droit comptable (AUDCIF), qui encadre le SYSCOHADA révisé, exige que les enregistrements validés soient définitifs : une correction passe par une écriture nouvelle. La règle est posée par l'ADR-0024, vérifiée **dans le domaine et dans PostgreSQL**, et le contrôle de nuit de la chaîne (D103) prouve qu'aucune pièce n'a été retouchée. C'est cette preuve qui rend la comptabilité opposable à l'expert-comptable, au commissaire aux comptes et à l'administration fiscale.
- **Séparation saisie et validation** (D111) : une pièce est validée par une autre personne que son auteur.

**Le besoin réel derrière « modifier une pièce validée »** est presque toujours de corriger vite une erreur de saisie. Deux réponses conformes existent :
1. **Corriger avant la validation** : une pièce reste un brouillon modifiable tant qu'elle n'est pas validée (le « brouillard » des logiciels comptables) ; rien n'oblige à valider au fil de l'eau, la validation peut se faire en fin de semaine ou de mois.
2. **Corriger après la validation** : contrepasser la pièce (écriture inverse, déjà dans l'application), puis saisir la bonne. Un bouton « Corriger la pièce » peut faire les deux en un seul geste : contrepassation, puis brouillon prérempli avec la pièce d'origine, à modifier et à faire valider.

## Options
| | Option | Ce qui change | Réversibilité |
|---|---|---|---|
| **A** | **Statu quo** | Rien. Le RAF a le rôle Responsable financier ; la saisie passe par le comptable ou la saisie. | — |
| **B** | **Élargir le rôle Responsable financier**, renommé « Responsable administratif et financier (RAF) », **et ajouter « Corriger la pièce »** | Le rôle gagne la saisie et la contrepassation, et, selon les sous-décisions, la création de comptes. Pièce validée intangible, pas d'autovalidation. Nouveau bouton « Corriger la pièce » pour tous ceux qui contrepassent. | Totale : retirer des droits du catalogue. |
| **C** | **Nouveau rôle `FIN_RAF`** avec tous les droits de la Finance | Tout, y compris créer des sociétés et habiliter les personnes, sans modifier une pièce validée ni valider la sienne. Les sept autres rôles inchangés ; un neuvième rôle à tenir partout (catalogue, Administration, tests, documentation). | Bonne, mais un rôle de plus à retirer. |
| **D** | **Tel que demandé** : tous les droits, y compris modifier une pièce validée | Lever la garantie en base, l'empreinte et le contrôle de la chaîne pour ce rôle. | Faible : une pièce modifiée ne se « démodifie » pas, la preuve d'intégrité est perdue. |

## Grille pondérée (notes de 1 à 5, maximum 85)
| Critère (poids) | A | B | C | D |
|---|---|---|---|---|
| Conformité OHADA et opposabilité (5) | 5 | 5 | 5 | 1 |
| Sécurité et séparation des tâches (4) | 5 | 4 | 3 | 1 |
| Besoin quotidien du RAF (4) | 2 | 4 | 5 | 5 |
| Coût et délai (2) | 5 | 4 | 3 | 1 |
| Réversibilité (2) | 5 | 5 | 4 | 2 |
| **Total** | **73** | **75** | **71** | **35** |

Calculs : A = 25 + 20 + 8 + 10 + 10 = 73 ; B = 25 + 16 + 16 + 8 + 10 = 75 ; C = 25 + 12 + 20 + 6 + 8 = 71 ; D = 5 + 4 + 20 + 2 + 4 = 35.

## Risques et dette
- **B et C** : plus de droits sur une seule personne. Garde-fous conservés : audit de chaque action, validation par une autre personne, contrôle de la chaîne. Si le RAF est **seul** à tenir la comptabilité, l'interdiction de valider sa propre pièce le bloque : il faut un comptable ou une saisie pour valider, ou lever expressément la règle pour lui (sous-décision 4).
- **C** ajoute un neuvième rôle et rend la frontière avec l'administrateur des comptes floue (accès à toutes les sociétés).
- **D** rend la comptabilité contestable et retire la preuve d'intégrité qui fonde D103 à D105 ; elle contredit l'ADR-0024.
- **Dette** : aucune pour B ; pour C, la matrice des rôles à revoir à chaque nouveau droit.

## Recommandation
**Option B avec « Corriger la pièce ».** Elle donne au RAF tout ce dont il a besoin au quotidien (saisir, paramétrer, valider le travail des autres, corriger en un geste) sans toucher à l'intangibilité, qui protège d'abord le RAF lui-même devant un contrôle. Elle se livre en un petit lot (droits, bouton, tests, mutants) et reste entièrement réversible. La grille la place devant le statu quo de peu : l'écart tient au besoin quotidien, que la demande rend prioritaire.

## Sous-décisions (si B ou C)
| N° | Question | Recommandation | Raison |
|---|---|---|---|
| 1 | Le RAF saisit-il des pièces ? | **Oui** | Besoin quotidien ; la validation reste à une autre personne. |
| 2 | Le RAF crée-t-il les comptes du plan (revient sur D116) ? | **Oui, audité**, l'administrateur des comptes le garde aussi | Même logique que les codes de taxe (D121) : le paramétrage comptable revient au RAF ; chaque création reste dans le journal d'audit. |
| 3 | Le RAF crée-t-il les sociétés et habilite-t-il les personnes (D127) ? | **Non** | Ouvrir l'accès à une société est une décision de gouvernance du groupe, à garder hors de la Finance quotidienne. |
| 4 | Le RAF peut-il valider sa propre pièce ? | **Non** | Séparation des tâches (D111), attendue par l'audit et le RCCI. |
| 5 | « Corriger la pièce » : qui peut l'utiliser ? | **Ceux qui contrepassent** (saisie, comptable, RAF) | Même droit que la contrepassation ; la pièce corrigée suit le circuit normal de validation. |

## Décision attendue
Répondre par une lettre (« B », « C », « A », « D ») et, pour B ou C, les sous-décisions 1 à 5 (« recommandations » vaut pour les cinq).

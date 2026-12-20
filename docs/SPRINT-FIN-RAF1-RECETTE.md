# RAF-1 — Rôle du RAF et « Corriger la pièce » : recette

*Branche `sprint/fin-raf1-role-et-correction` · 2026-12-20 · décision D128 (option E, avec les recommandations) · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-ROLE-RAF.md) · lot précédent : [G-b](SPRINT-FIN-GB-RECETTE.md)*

Premier des deux lots de D128. La direction produit demandait un rôle RAF avec tous les droits, y compris modifier une pièce validée. L'arbitrage a retenu l'option E : le RAF saisit et paramètre, une pièce validée reste intangible, et sa correction devient un seul geste. Les éditions provisoires (brouillons dans la balance et le grand livre) viennent avec RAF-2.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Rôle du RAF** (`packages/acces`) | `FIN_MANAGER` devient « Finance — Responsable administratif et financier (RAF) ». Il gagne `finance.entry.create` (saisir, modifier, supprimer un brouillon, contrepasser, corriger) et `finance.accounts.create` (créer un compte du plan, audité, comme l'administrateur des comptes : retour partiel sur D116). Il ne valide **jamais sa propre pièce** (D111, règle de l'API et de la base inchangée) et ne crée ni société ni habilitation (D127 inchangée). |
| **« Corriger la pièce »** (`POST /dossiers/:dossierId/pieces/:pieceId/correction`, droit `finance.entry.create`) | Sur une pièce validée qui n'est pas déjà contrepassée, **dans une seule transaction** : le brouillon de contrepassation (lignes inversées, mêmes taux de taxe, D120) et un brouillon de la pièce corrigée, prérempli avec le journal, le justificatif et les lignes d'origine, au taux de taxe en vigueur à la date choisie, libellé « Correction de … ». La pièce d'origine ne change pas. Les deux brouillons suivent le circuit normal : modification, puis validation par une autre personne. Audit de chaque création ; celui de la pièce corrigée porte la pièce d'origine et la contrepassation. Refus : brouillon ou pièce déjà en cours de contrepassation (409), date hors exercice ou mal formée, champ en trop (400), rôle sans saisie (403), autre société (404). |
| **Pas de doublon** (migration `20261223000000_raf1_correction`) | La pièce corrigée est liée à la pièce d'origine (`piece_corrigee_id`). Garanties en base : **C1** elle désigne une pièce validée du même dossier dont la contrepassation existe déjà, n'est pas elle-même une contrepassation, une seule par pièce d'origine, lien figé ; **C2** elle ne se valide qu'après la **validation** de la contrepassation ; **C3** le brouillon de contrepassation ne se supprime pas tant que la pièce corrigée existe en brouillon. L'API refuse les mêmes cas avec un message clair (409). Sans cela, supprimer la contrepassation et valider la pièce corrigée comptait l'opération deux fois. |
| **Écran des écritures** | Bouton principal « Corriger la pièce » à côté de « Contrepasser », aux mêmes conditions ; fenêtre qui explique les deux brouillons et demande la date ; la pièce corrigée s'ouvre aussitôt dans l'éditeur. La pièce corrigée explique qu'elle se valide après la contrepassation, et « Valider la pièce » est masqué avec cette raison ; « Supprimer le brouillon » est masqué sur la contrepassation tant que la pièce corrigée existe. |
| **Libellés de la liste** | « Contrepassée » seulement quand la contrepassation est **validée** ; « Contrepassation en attente » tant qu'elle est en brouillon ; « Correction » sur une pièce corrigée. Avant, « Contrepassée » s'affichait dès le brouillon, alors que rien n'était encore annulé en comptabilité. |
| **Libellés** | Nom du rôle dans l'Administration et les plateformes (`packages/ui`), description de démonstration de `finance@`. |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **143 / 143**, dont 6 nouveaux (pas de doublon : validation dans l'ordre et suppression dans l'ordre, par l'API puis directement en base, garanties C1 à C3 ; le RAF saisit sans valider sa pièce ; correction complète jusqu'aux deux validations, chaîne intacte ; refus sans rien créer ; tout ou rien, éprouvé par une contrainte d'essai qui fait refuser la pièce corrigée par la base) ; création d'un compte par le RAF ; route ajoutée au balayage du périmètre de G-a. |
| Unitaires | `packages/acces` 58 (titulaires de la saisie et de la création de comptes), `finance-api` 194 (ordre de validation et de suppression), `finance-web` 66 (bouton « Corriger la pièce » et ses conditions, validation masquée avant la contrepassation, badges), `comptes-api` 496. |
| Mutants | **17 / 17 tués** (`scripts/mutants/fin-raf1-role-et-correction.py`) : droits du RAF (2), correction (5), pas de doublon et libellés en API, en base et dans la liste (6), écran (4). |
| Navigateur (pile jetable, ports décalés) | Avec `saisie@`, pièce validée ouverte, « Corriger la pièce », « Préparer la correction » : la pièce corrigée s'ouvre préremplie, la liste montre les deux brouillons, l'origine est marquée « Contrepassation en attente » et la pièce corrigée « Correction » ; la pièce corrigée annonce qu'elle se valide après la contrepassation ; « Supprimer le brouillon » est absent sur la contrepassation. Colonne « Numéro » élargie pour la nouvelle pastille. Six captures hors du dépôt (`C:\investally\captures\2026-12-20-finance-raf1\`). Pièces d'essai insérées dans la base de la pile jetable. |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) : **aucune violation** sur la fenêtre « Corriger la pièce », la pièce corrigée ouverte, la liste et la contrepassation accompagnée. Lecteur d'écran non joué. |
| Qualité et non-régression | `pnpm run ci` : types, architecture, mise en forme et ESLint **verts** ; tests verts dans tous les paquets (`web` 864, `rh-api` 249, `comptes-api` 496, `finance-api` 194, `finance-web` 66, `hr-web` 47, `admin-web` 26, `acces` 58) **sauf `apps/api`**, où Jest ne trouve aucun test depuis ce dossier de travail (son chemin contient `.claude`) : paquet non modifié par le lot, à confirmer par la CI GitHub. |

## Défauts trouvés et corrigés pendant la recette
- **Doublon possible** (relevé à la revue critique du lot) : les deux brouillons de la correction étaient indépendants ; supprimer la contrepassation puis valider la pièce corrigée comptait l'opération deux fois. Corrigé par le lien en base et les garanties C1 à C3.
- **« Contrepassée » trompeur** : affiché dès le brouillon de contrepassation. Corrigé (« Contrepassation en attente »).
- Le balayage des routes de G-a attendait un refus 403 du RAF sur la création d'un compte : il l'a désormais, la route suit donc le périmètre (404 hors périmètre) comme les autres.
- L'annonce après la correction répétait le libellé de la contrepassation : raccourcie.

## Limites
- **Éditions provisoires** (brouillons dans la balance, le grand livre et le journal, marquées « Provisoire ») : lot RAF-2.
- **Le RAF seul** : s'il est le seul à tenir la comptabilité, ses pièces attendent la validation d'une autre personne (D111 maintenue).
- **Lecteur d'écran non joué.**

## Reconstruction
Appliquer la migration (`prisma migrate deploy`), puis recompiler `packages/acces`, l'API Finance, l'application Finance et le service des comptes ; les personnes qui ont déjà le rôle `FIN_MANAGER` reçoivent les nouveaux droits à leur prochaine connexion.

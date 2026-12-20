# ADR-0025 — Finance : groupe de sociétés rattachées à Investally

| | |
|---|---|
| **Statut** | **Accepté** (2026-12-20, Direction produit, D124) |
| **Contexte** | Le RAF demande de tenir dans la Finance les comptes de plusieurs sociétés : Investally, Investudy, et d'autres qui pourront s'ouvrir. Toutes restent rattachées à l'entité principale, Investally. Le modèle de données prévoyait déjà un dossier par société (« Dossier partout », FIN-SOC-03, FIN-SOC-11), mais sans lien entre sociétés ni droit par société. |
| **Lié à** | [Arbitrage](../cadrages/finance/ARBITRAGE-FINANCE-MULTI-SOCIETES-ET-ACCUEILS.md) (partie 1, version 2), [ADR-0024](0024-plateforme-finance.md), [modèle de données](../cadrages/finance/FINANCE-09-MODELE-DE-DONNEES.md), [architecture cible](../cadrages/finance/FINANCE-02-ARCHITECTURE-CIBLE.md) § 7, D116, D125 |

## Décision

1. **Une comptabilité par société.** Chaque société est un dossier, avec ses exercices, son plan, ses journaux, ses pièces, sa numérotation et sa chaîne d'empreintes. Les garanties en base restent par dossier et ne changent pas. Aucune écriture ne mélange deux sociétés.
2. **Rattachement.** Le dossier porte sa **société mère**. Investally est la tête du groupe, sans société mère. Il n'y a qu'un seul niveau : une société rattachée ne peut pas avoir elle-même de société rattachée. La base le contrôle.
3. **Habilitations par société, tenues dans la Finance.** Les rôles `FIN_*` du service des comptes disent **ce que** la personne peut faire. Une habilitation de la Finance dit **sur quelle société** elle peut le faire.
   - Il y a deux portées. **Groupe** : toutes les sociétés, y compris les futures, attribuée nommément et jamais déduite d'un rôle. **Société** : une seule société.
   - Une garde commune vérifie l'habilitation sur toutes les routes `/dossiers/:dossierId/…`. Une société hors habilitation est **introuvable** (404, règle anti-IDOR).
   - La liste des sociétés et les alertes d'intégrité sont filtrées.
   - Le jeton et le service des comptes ne changent pas.
4. **Création d'une société** par l'administrateur des comptes ou le compte de secours (droit `finance.companies.manage`), comme pour la création de compte (D116). Elle **copie** le paramétrage d'une société existante : plan, journaux, codes de taxe. Il n'y a pas de paramétrage partagé en direct : un changement chez Investally ne modifie jamais les livres d'une filiale.
5. **Vue groupe en lecture seule.** Les éditions combinées (balance, puis bilan et compte de résultat) additionnent les soldes validés par numéro de compte, sans élimination. Elles sont réservées à la portée groupe et n'écrivent jamais dans les livres.
6. **Consolidation hors V1.** Elle se branchera, si l'expert-comptable confirme qu'elle est obligatoire (AUDCIF art. 74 à 77), comme un module qui lit les soldes validés. Elle reviendra alors sur l'ADR-0024, comme celui-ci le prévoyait.

## Conséquences
- **Schéma.** Une colonne `societe_mere_id` sur `dossier`, une table d'habilitations et des champs d'identité (forme juridique, sigle, activité) s'ajoutent. Le schéma comptable n'est pas touché.
- **Migration.** À la mise en place, chaque détenteur d'un rôle Finance est habilité sur Investally, et la portée groupe est ensuite attribuée nommément. Toute nouvelle société est fermée par défaut.
- **Audit.** Chaque entrée d'audit d'un objet comptable porte la société dans son détail.
- **Tests.**
  - Un test parcourt toutes les routes `/dossiers/:dossierId` avec une personne non habilitée.
  - Un mutant retire la garde.
  - Le registre anti-IDOR de la Finance est complété.
- **Écrans.** Un seul choix de société, dans l'en-tête, avec une entrée « Groupe Investally » pour la portée groupe (D125).
- **Dette assumée.** Les habilitations vivent dans la Finance. Si une autre plateforme a besoin de droits par société, il faudra les remonter dans le service des comptes.

## Réserve
Investudy est traitée comme une **filiale**, une personne morale distincte. Le RAF peut établir le contraire, s'il n'a pas de RCCM ni de NIU propres. Dans ce cas, cet ADR sera remplacé pour Investudy par une seule comptabilité Investally, avec un axe analytique « activité » (option B de l'arbitrage).

## Options écartées
- **Statu quo** (une seule société).
- **Une comptabilité unique avec un axe analytique** : interdit pour des personnes morales distinctes, voir la réserve.
- **Une plateforme Finance par société** : elle contredit le rattachement et rend la vue groupe difficile.
- **La consolidation complète dès maintenant** : son obligation n'est pas établie.

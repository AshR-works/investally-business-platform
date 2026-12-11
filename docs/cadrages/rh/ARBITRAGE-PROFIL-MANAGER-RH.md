# Arbitrage : profil « Manager d'équipe » de l'application RH (MGR-RH)

**Date** : 2026-12-07 · **Demandeur** : DGA, qui représente la RH (spécification donnée à la présentation du jet du 2026-12-04), rapportée par Henri Bebey · **Décision** : **C**, par la Direction produit, le 2026-12-07 ([D84](../../QUESTIONS-ET-DECISIONS.md)) · **Méthode** : [METHODE-D-ARBITRAGE.md](../../METHODE-D-ARBITRAGE.md)

> **Périmètre** : qui gère les présences et les absences des collaborateurs d'une équipe dans l'application RH, et comment ce droit est attribué. Ce document ne décide ni l'organisation du code de la restructuration, ni l'identité commune (CAD-PP, IW).

## Contexte
- La DGA demande un **profil supplémentaire** dans l'application RH : le **manager d'équipe**, qui gère les présences et les absences des collaborateurs dont il s'occupe (D83).
- **Ce qui existe déjà, sans rôle dédié** (vérifié dans `apps/api/src/modules/hr/application`, 2026-12-07) :
  - la personne désignée comme **responsable dans l'organigramme RH** (`manager_employee_id`) **valide les congés** de ses collaborateurs directs (`hr.leave.approve` en portée « Propre », complétée par la relation d'organigramme) ;
  - elle **lit les présences** de ses collaborateurs directs ;
  - chacun déclare ses propres présences et demande ses propres congés ; seule la RH (et le Super administrateur) saisit pour les autres.
- **Ce qui manque** pour « gérer » : déclarer ou corriger les présences de l'équipe, saisir ou annuler une absence pour un collaborateur.
- **Écart connu** (D58) : l'organigramme RH ne modifie pas la hiérarchie des comptes (`users.manager_id`), qui pilote la portée « Équipe » de tous les autres droits. Les deux hiérarchies peuvent diverger.
- **Présences** : exclues de la RH V1 par D191 ; elles y **reviennent** avec ce profil (D83).

## Options
| Option | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Statu quo élargi** | Le responsable dans l'organigramme reçoit ces droits par la seule relation hiérarchique, sans rôle | Aucun rôle nouveau, rien à administrer | Modifier l'organigramme ouvre des droits sans passer par l'administration des comptes ni laisser de trace côté droits | 🟢 facile |
| **B. Nouveau rôle, équipe des comptes** | Rôle « Manager d'équipe » ; l'équipe est celle de `users.manager_id` | Droits attribués explicitement et tracés | Deux hiérarchies à tenir (comptes et organigramme), écart D58 aggravé ; la validation des congés suit déjà l'organigramme | 🟡 moyenne |
| **C. Nouveau rôle, équipe de l'organigramme RH** | Le rôle ouvre les droits ; l'organigramme RH dit sur qui ils portent (collaborateurs directs) | Attribution tracée ; une seule hiérarchie pour la RH ; cohérent avec la validation des congés actuelle et avec des rôles propres à chaque plateforme (D82) | Onzième rôle ; tests de droits, d'IDOR et mutants (lot à risque, D73) | 🟡 moyenne |

## Grille pondérée (maximum 90)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Sécurité et traçabilité des droits | 5 | 2 | 4 | 5 |
| Cohérence avec D82 (rôles par plateforme) | 4 | 3 | 4 | 5 |
| Coût de réalisation | 3 | 5 | 3 | 3 |
| Simplicité d'administration | 3 | 5 | 2 | 4 |
| Réversibilité | 3 | 4 | 3 | 4 |
| **Total** | | **64** | **60** | **78** |

## Risques et dette
- **A** : une simple modification de l'organigramme suffit à ouvrir les données d'une équipe.
- **C** : un manager sans rôle mais désigné responsable dans l'organigramme garde-t-il la validation des congés actuelle ? Voir MGR-2.
- Lot classé **à risque réel** (droits sur des données du personnel, D73) : mutants et collection Postman à la recette.
- Les écrans RH du CRM (`apps/web`) ne reçoivent pas ce profil : ils disparaissent à la mise en production de la plateforme RH (D193).

## Recommandation
**C** : le droit est attribué et tracé par l'administration des comptes, et sa portée suit l'organigramme que la RH tient déjà.

## Décision
**C**, décidée le 2026-12-07 par la Direction produit.

## Sous-décisions
MGR-1 et MGR-3 sont **décidées** par la Direction produit le 2026-12-07 ; les autres sont des valeurs par défaut appliquées, à confirmer.

| N° | Question | Valeur retenue |
|---|---|---|
| MGR-1 | Que fait le manager sur les **absences** de ses collaborateurs directs ? | ✅ **Décidé** : il **accorde (ou refuse) les absences demandées** par un membre de son équipe. Il ne saisit ni n'annule une absence à leur place ; réglages, ajustements de solde et saisie pour autrui restent à la RH |
| MGR-2 | La validation des congés reste-t-elle ouverte au responsable de l'organigramme **sans** le rôle ? | **Non** : avec le rôle, la validation passe par le rôle ; sans manager habilité, la RH valide (circuit de D64) |
| MGR-3 | Que fait le manager sur les **présences** ? | ✅ **Décidé** : il **trace les présences de son équipe** (déclarer et corriger pour ses collaborateurs directs). Valeur par défaut, à confirmer : dans les fenêtres de D69 (7 jours en arrière, 30 en avant) |
| MGR-4 | Portée | **Collaborateurs directs** seulement (un niveau, comme D3) ; hors portée = « introuvable » |
| MGR-5 | Qui attribue le rôle ? | L'administration des comptes (Super administrateur), comme les autres rôles ; attribution tracée dans l'audit |
| MGR-6 | Second facteur | Obligatoire, comme pour tous les rôles (D6) |

## Spécifications liées, données le 2026-12-04 (D83)
- **Congés : 30 jours par an**, soit **2,5 jours acquis par mois** dans le réglage existant (au lieu de 1,5). **Décidé le 2026-12-07** (Direction produit) : **jours ouvrés** du lundi au vendredi (samedi, dimanche et jours fériés non décomptés). La RH peut la modifier elle-même dans les réglages des congés ; le jeu de démonstration sera aligné. **Vérifié dans le code** (`hr/domain/leave-calendar.ts`, 2026-12-07) : une absence ne consomme jamais le dimanche ni un jour férié, et le samedi seulement si le réglage le prévoit ; un décompte en **jours calendaires** demanderait une modification du calcul.
- **Parcours d'intégration et de départ, et tout lien aux contrats** : ✅ **décidé** le 2026-12-07, « sauter » signifie **écartés de la version actuelle de l'application RH**. C'est déjà le cas du jet, et un test le vérifie ; **aucune suppression de code**.

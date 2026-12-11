# RH-5a — manager d'équipe : rôle et droits (API)

*Branche `sprint/rh-5-manager-equipe` · 2026-12-07 · décisions D83, D84 ([arbitrage](cadrages/rh/ARBITRAGE-PROFIL-MANAGER-RH.md), option C) · [plan du lot](cadrages/rh/LOT-RH-5-MANAGER-EQUIPE.md).*

Première tranche de RH-5 : le **rôle** et les **droits** dans l'API. L'écran des présences dans l'application RH vient en RH-5b ; les congés à 30 jours, la démonstration complète, Postman et les fiches de test en RH-5c.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Rôle** | `TEAM_MANAGER`, « Manager d'équipe », second facteur obligatoire (MGR-6). Il s'ajoute au rôle métier de la personne et s'attribue par l'administration des comptes, comme les autres (MGR-5). Aucune migration : `seed-core` synchronise les rôles et leurs droits |
| **Droits** | `hr.leave.approve`, `hr.presence.read` et `hr.presence.declare` en portée **Équipe**. Dans le module RH, l'équipe désigne les **collaborateurs directs de l'organigramme RH** (MGR-4) |
| **Absences** | Le manager accorde ou refuse les demandes de son équipe (MGR-1). Il ne les annule pas et ne saisit pas à leur place. **La portée « Propre » de `hr.leave.approve` est retirée de tous les autres rôles** (MGR-2) : un responsable de l'organigramme sans le rôle ne voit plus ni ne valide les demandes de son équipe, et la RH valide |
| **Présences** | Le manager déclare, corrige et retire les présences de ses collaborateurs directs, dans la fenêtre de l'employé : 7 jours en arrière, 30 en avant (MGR-3). Le tableau lui montre son équipe et indique `canDeclareForTeam`. Sans le rôle, chacun ne voit que sa ligne |
| **Administration des comptes (CRM)** | Libellé « Manager d'équipe » (`packages/ui`) et rangement dans la famille « Support et fonctions support » de l'écran des rôles, pour que l'administration puisse l'attribuer |
| **Démonstration** | Le compte fictif `commercial@` reçoit aussi le rôle (champ `extraRoles` des comptes de démonstration) |
| **Documentation** | `RBAC.md` régénéré (11 rôles, règles 6 ter et 6 quater), D84 complétée, dettes D200 et D201, plan du lot |

## Comportement HTTP à noter
Sans le droit `hr.leave.approve`, la route `POST /hr/leave/requests/:id/decision` répond **403** avant de lire la demande. La réponse est la même que la demande existe ou non : elle ne révèle rien. Avec le droit, une demande hors de l'équipe reste **« introuvable » (404)**, comme une demande inexistante.

## Preuves (dossier de travail, 2026-12-07)
| Contrôle | Résultat |
|---|---|
| Types et architecture | `pnpm run typecheck` et `pnpm arch` propres |
| Suites complètes | API unitaires : 1 571 réussis (1 ignoré, existant) ; intégration sur base jetable neuve : **549 réussis**, 37 suites ; web : CRM 846, RH 16 |
| Tests unitaires | Matrice `roles.spec.ts` mise à jour. `leave-use-cases.spec.ts` : 4 cas « manager d'équipe » (sans le rôle : introuvable et liste refusée ; hors équipe : introuvable ; accorder et refuser oui, annuler et saisir non). `presence-use-cases.spec.ts` : 6 cas (déclarer et corriger, retirer, hors équipe, sans le rôle, fenêtre aux bornes, absence validée) ; tableau par rôle |
| Intégration (base jetable) | `hr-leave-http` et `hr-presences-http` mis à jour, avec un nouveau cas HTTP pour le manager ; jeu de démonstration (`seed-demo`) avec le rôle |
| **Mutants** | `scripts/mutants/rh5a-manager.py` : **14 sur 14 tués** (validation sans le rôle, hors équipe, liste d'équipe ouverte, manager privé de son équipe, auto-validation ; déclaration pour l'équipe retirée ou élargie, fenêtre de la RH donnée au manager, tableau sans le rôle, indicateur de saisie ; matrice élargie, second facteur retiré, validation rendue à la Direction) |

## Limites connues
- **Pas d'écran** pour les présences dans l'application RH : ce sera RH-5b. **Pas de Postman ni de fiche de test de session** : ce sera RH-5c.
- MGR-2, MGR-4 à MGR-6 sont des valeurs par défaut appliquées, à confirmer par la DGA.
- **D201** : sur une base existante, les responsables de l'organigramme ne valident plus tant qu'on ne leur attribue pas le rôle. La RH doit fournir la liste des managers avant la mise en production.
- **D200** : la portée « Équipe » a deux sens. Dans le module RH, c'est l'organigramme ; ailleurs, la hiérarchie des comptes.
- Les écrans RH du CRM (`apps/web`) suivent les mêmes droits ; ils disparaîtront avec la plateforme RH (D193).

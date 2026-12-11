# RH-5 — manager d'équipe : recette du lot (RH-5c et synthèse)

*Branche `sprint/rh-5c-conges-recette` · 2026-12-07 · décisions D83, D84 (option C) · [plan du lot](cadrages/rh/LOT-RH-5-MANAGER-EQUIPE.md) · tranches précédentes : [RH-5a](SPRINT-RH-5A-RECETTE.md) (`rh-5a-validated`), [RH-5b](SPRINT-RH-5B-RECETTE.md) (`rh-5b-validated`) · fiche de session [`rh-5`](tests/sessions/rh-5.md).*

Dernière tranche de RH-5 : les **congés à 30 jours ouvrés par an** demandés par la DGA (D83), la collection Postman, la fiche de test de session et la mise à jour du guide de présentation du jet.

## RH-5c : ce qui est livré
| Livrable | Contenu |
|---|---|
| **Congés à 30 jours** | Valeur de départ des règles de congés : **2,5 jours acquis par mois** (au lieu de 1,5, D64), samedi non compté (jours ouvrés du lundi au vendredi ; jours fériés non décomptés). Domaine (`DEFAULT_LEAVE_SETTINGS`), schéma Prisma et migration `20261207000000_rh_5c_conges_30_jours` |
| **Migration prudente** | La valeur par défaut de la colonne passe à 2,5. La ligne existante n'est mise à jour **que si elle n'a jamais été modifiée** (1,5 en version 1) ; sa version augmente, pour qu'un formulaire ouvert avant la migration ne réécrive pas l'ancienne valeur. Un réglage déjà changé par la RH est conservé. La RH garde la main dans « Paramètres RH » |
| **Démonstration** | Le compte fictif `commercial@` porte déjà le rôle Manager d'équipe avec son équipe de trois personnes (livré en RH-5a) ; les soldes du jeu `demo` suivent le nouveau réglage sans autre changement |
| **Postman** | Parcours **90.9** de la collection (régénérée par `scripts/api-docs/build-postman.mjs`) : règles de départ, solde de 30 jours d'un collaborateur, indicateur `canDeclareForTeam` du tableau des présences, liste « équipe » des demandes. Le comportement propre au manager (son équipe seulement, refus hors équipe) est prouvé par les tests d'intégration, qui changent de compte |
| **Fiches** | Fiche de session [`rh-5`](tests/sessions/rh-5.md) ; fiches d'interface 28 (Mes absences) et 32 (Paramètres des congés) passées à 30 jours ; dictionnaire de la base mis à jour |
| **Guide du jet** | [`JET-RH-PRESENTATION.md`](cadrages/rh/JET-RH-PRESENTATION.md) : étape « Présences » ajoutée au déroulé (50 minutes), manager d'équipe nommé, périmètre à jour |

## Preuves de RH-5c (dossier de travail, 2026-12-07)
| Contrôle | Résultat |
|---|---|
| Types et architecture | `pnpm run typecheck` et `pnpm arch` propres |
| Tests unitaires de l'API | 1 571 réussis (1 ignoré, existant). Le banc des tests de solde est figé à 1,5 jour par mois (ses calculs en dépendent) ; la valeur de départ de 2,5 est vérifiée par `leave-config.spec.ts` |
| Intégration (base jetable neuve) | **549 réussis**, 37 suites. `hr-leave-http` : règles de départ à 2,5 après migration, solde d'une année pleine à **30 jours** (25 disponibles avec 5 en attente) |
| Tests web | Application RH : 21 ; CRM : 846 |
| **Mutants** | `scripts/mutants/rh5c-conges.py` : **2 sur 2 tués** — D1 (valeur de départ ramenée à 1,5) et M1 (migration qui ne met plus la valeur à jour, rejouée sur une base jetable neuve) |
| **Recette sur une base existante** (pile locale jetable déjà chargée, jeu `demo` fictif) | La migration s'applique au redémarrage ; « Paramètres RH » affiche 2,5 et « Soit 30 jours par an pour une année complète » ; la collaboratrice `compte1@` voit Acquis 30 jours, En attente 5, Disponible 25 |

## Synthèse du lot RH-5
| Tranche | Contenu | Preuves principales | État |
|---|---|---|---|
| RH-5a | Rôle `TEAM_MANAGER` (onzième rôle, second facteur obligatoire) ; validation des absences et saisie des présences pour les collaborateurs directs de l'organigramme RH ; la validation en portée Propre retirée des autres rôles (MGR-2) | 14 mutants sur 14 ; intégration 549 | validée (`rh-5a-validated`) |
| RH-5b | Écran Présences dans l'application RH ; saisie du manager pour son équipe | 7 mutants sur 7 ; recette réelle sur pile locale ; axe-core sans violation | validée (`rh-5b-validated`) |
| RH-5c | Congés à 30 jours ouvrés ; Postman ; fiche de session ; guide du jet | 2 mutants sur 2 ; intégration sur base neuve | à valider |

## Limites connues du lot
- **Valeurs par défaut à confirmer par la DGA** : MGR-2 (validation retirée aux responsables sans le rôle), MGR-4 (équipe = collaborateurs directs de l'organigramme), MGR-5 (attribution par l'administration des comptes), MGR-6 (second facteur obligatoire).
- **D201** : avant la mise en production, la RH doit fournir la liste des managers pour qu'on leur attribue le rôle ; sinon toutes les demandes lui reviennent.
- **D200** : la portée « Équipe » a deux sens (organigramme dans le module RH, hiérarchie des comptes ailleurs).
- La migration n'écrit pas de ligne dans le journal d'audit pour le passage de 1,5 à 2,5 : le changement est tracé par la migration versionnée et la version de la ligne.
- Les écrans RH du CRM (`apps/web`) suivent les droits mais ne proposent pas la saisie au manager ; ils disparaîtront avec la plateforme RH (D193).
- **Le parcours Postman 90.9 n'a pas été exécuté** : Newman n'est pas installé sur ce poste (installation à autoriser). La collection est régénérée et ses routes vérifiées contre la description OpenAPI.
- Écoute réelle au lecteur d'écran et plusieurs scénarios manuels des fiches 40 et `rh-5` restent à jouer.

# Arbitrage : jet de l'application RH à présenter aux Ressources humaines (JET-RH)

**Date** : 2026-12-03 · **Demandeur** : Direction produit (Henri Bebey) · **Décision** : **A et D**, par la direction produit, le 2026-12-03 · **Méthode** : [METHODE-D-ARBITRAGE.md](../../METHODE-D-ARBITRAGE.md)

> **Périmètre** : un **jet** (version d'essai sur données fictives) à montrer aux Ressources humaines. Il ne fige **aucune** des décisions d'architecture encore ouvertes (voir « Ce que ce jet ne décide pas »). L'API et la base de données ne changent pas.

## Contexte
- La Direction générale a validé à l'oral l'architecture cible (D82, ADR-0021, `CADRAGE-PREPROD-IDENTITE-ET-RH.md`, en cours de relecture sur la branche `docs/architecture-validee-dg`) : **même compte et même écran de connexion** pour toutes les plateformes, **une session par plateforme** (pas d'authentification unique), plateformes séparées (RH, Finance, CRM, Assets, Administration), une application web par plateforme avec un paquet d'interface partagé **sans écran métier**.
- Le périmètre de la RH en V1 (D81 : organigramme et absences ; D191 : contrats, parcours et présences non repris) a été décidé **sans consulter les Ressources humaines**. La Direction produit veut leur montrer un jet avant d'aller plus loin.
- **La RH juge des écrans et des parcours, pas l'architecture.** Ce qu'on lui montre doit donc ressembler à ce qu'elle utilisera (une application RH à part, son propre menu), sans engager les choix techniques qui restent ouverts.

## Ce que ce jet ne décide pas
Restent ouverts, et ne doivent pas être figés par le code du jet : l'extraction du service des comptes ; l'organisation du code de l'API ; l'isolation des bases ; le choix entre révocation immédiate des sessions et survie à une panne du service des comptes ; les points IW-1 à IW-7.

## Options
| | Description | Réversibilité |
|---|---|---|
| **A. Application RH séparée sur l'API actuelle** | Nouvelle application web `apps/hr-web` (son propre menu, ses propres adresses) qui appelle l'API actuelle sans la modifier ; écrans génériques (connexion, MFA, tableaux, fenêtres) déplacés dans un paquet partagé `packages/ui` | Bonne : l'application et le paquet se retirent ou se reprennent sans toucher à l'API ni à la base |
| **B. A + service des comptes extrait** | Comme A, mais en sortant dès maintenant la gestion des comptes et des sessions dans un service à part | Faible : fige une décision ouverte et touche l'API, la base et la sécurité |
| **C. Maquette sans code** | Écrans dessinés (prototype statique) montrés à la RH | Totale |
| **D. Statu quo en mode V1** | L'application actuelle, lancée avec `RELEASED_DOMAINS=iam,hr` : seuls la connexion et la RH sont publiés | Totale : un paramètre de lancement |

## Grille pondérée (maximum 105)
Notes de 1 à 5 ; pour « Risque d'avoir à refaire », 5 = risque faible.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Valeur pour la RH (ce qu'elle voit ressemble à ce qu'elle aura) | 5 | 5 | 5 | 3 | 3 |
| Réversibilité | 4 | 5 | 2 | 5 | 5 |
| Charge pour un développeur seul | 5 | 4 | 1 | 5 | 5 |
| Fidélité à D82 (plateformes séparées) | 3 | 3 | 5 | 2 | 1 |
| Risque d'avoir à refaire | 4 | 4 | 2 | 3 | 5 |
| **Total** | | **90** | **61** | **78** | **83** |

Détail du calcul : A = 25 + 20 + 20 + 9 + 16 = 90 ; D = 15 + 20 + 25 + 3 + 20 = 83 ; C = 15 + 20 + 25 + 6 + 12 = 78 ; B = 25 + 8 + 5 + 15 + 8 = 61.

Lecture : A et D sont proches (7 points). D ne coûte presque rien mais montre l'application CRM, ce qui brouille le message « la RH aura son application ». C laisse la RH juger sur des images, sans vrai parcours (connexion, demande, approbation). B tranche une décision ouverte pour un simple jet.

## Risques et dette
| Risque ou dette | Effet | Traitement |
|---|---|---|
| **Écrans RH en double** (dans `apps/web` et dans `apps/hr-web`) jusqu'à la mise en production de la RH | Une correction faite d'un côté peut manquer de l'autre | Inscrit au registre de la dette ; les écrans RH de `apps/web` seront retirés quand la RH partira en production |
| **Fichiers de renvoi** dans `apps/web` vers `packages/ui` (anciens chemins conservés) | Deux chemins pour le même code | Remplacer les imports par `@investally/ui/...` puis supprimer les renvois, dans un lot dédié |
| **Cookie de rafraîchissement partagé en local** : les deux applications sont servies par le même hôte `127.0.0.1` (ports 3000 et 3002), or un cookie ne distingue pas les ports | En local, se connecter sur l'une remplace la session de l'autre : ce n'est **pas** encore « une session par plateforme » | Accepté pour le jet ; disparaît avec des adresses distinctes (un nom d'hôte par plateforme), sujet de l'arbitrage d'adressage |
| **La RH prend le jet pour la version finale** | Attentes faussées (données, finitions, fonctions absentes) | En-tête explicite dans la fiche de présentation : jet sur données fictives, pas la version finale |
| Paquet partagé qui grossit en « fourre-tout » | Écrans métier glissés dans `packages/ui` | Règle : `packages/ui` ne contient **aucun** écran métier ; le code RH est copié dans `apps/hr-web` |

## Recommandation
**A**, avec **D comme première rencontre** : D se montre dès aujourd'hui (aucun code) pour recueillir les premières réactions sur les écrans RH existants, puis A montre la forme cible (application RH à part, même connexion) sans engager l'architecture encore ouverte.

## Décision
**A et D**, décidée le 2026-12-03 par la direction produit.

Fiche de présentation et questions pour la RH : [JET-RH-PRESENTATION.md](JET-RH-PRESENTATION.md).

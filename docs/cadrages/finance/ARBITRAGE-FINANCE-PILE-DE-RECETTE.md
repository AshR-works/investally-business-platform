# Arbitrage : sur quelle base faire la séance de recette avec le RAF

*2026-12-21 · Finance · décidé : **option B** (D132), avec les recommandations des trois sous-décisions*

## Contexte
L'étape 1 de la Finance (noyau comptable) est presque terminée. La séance de recette avec le RAF doit montrer si l'application est **proche d'une mise en production** : saisir ses écritures réelles, comparer la balance obtenue à la sienne au franc près, et confirmer les règles appliquées par défaut. La pile locale actuelle est une **pile de démonstration** (société fictive, pièces fictives, comptes de démonstration) : elle ne ressemble pas à une mise en production. Aucun serveur de préproduction n'existe (PP-Q5), et Docker n'est pas une option (D95).

Constat de l'étude : **aucune commande ne crée la société de tête, son premier exercice et ses journaux en production** ; seules existent les commandes de démonstration, refusées en production.

## Options
| Option | Contenu | Réversibilité |
|---|---|---|
| **A. Statu quo** | La pile de démonstration, avec le jeu provisoire de novembre | Totale |
| **B. Pile de recette montée comme la production** | Base neuve sur le poste ; gestes d'une mise en production (migrations, installation de la société, import du plan et des taxes du RAF par les commandes officielles, comptes nominatifs créés depuis l'Administration), aucune donnée fictive ; écritures du RAF chargées en brouillons ; comparaison automatique de la balance ; base effacée après la séance | Totale (base jetable) |
| **C. Attendre le serveur de préproduction** | B, sur le vrai serveur | Totale, bloquée par PP-Q5 |

## Grille (notes de 1 à 5, maximum 105)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Proximité de la production | 5 | 1 | 4 | 5 |
| Confiance du RAF (ses propres données) | 5 | 2 | 5 | 5 |
| Délai | 4 | 5 | 4 | 1 |
| Protection des données | 4 | 5 | 3 | 4 |
| Effort | 3 | 5 | 3 | 3 |
| **Total** | | **70** | **82** | **79** |

## Risques et dette
- **Données réelles sur un poste** : les fichiers du RAF restent dans `C:\investally\confidentiel\`, jamais dans le dépôt ; la pile de recette exige un dossier explicite hors du dépôt ; la base est effacée après la séance, seul le rapport de comparaison est gardé.
- **Ce que la séance ne prouve pas** : l'e-mail d'alerte d'intégrité (D105), l'antivirus, le serveur, ses sous-domaines et certificats, les sauvegardes, le rôle d'exécution des API (D220) et le mode production des API (la pile locale les lance en mode développement, en HTTP sur 127.0.0.1). La conclusion possible est « justesse et ergonomie validées », pas « prêt pour la production ».

## Décision (2026-12-21, direction produit) : D132
**B**, avec : (a) les **vraies écritures** du RAF dans la base locale, le jeu provisoire en secours ; (b) la base **effacée** après la séance ; (c) des **comptes nominatifs** créés depuis l'Administration, comme en production.

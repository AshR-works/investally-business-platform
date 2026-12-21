# Pile de recette de la Finance : recette du lot

*Branche `sprint/fin-pile-recette` · 2026-12-21 · décision D132 · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-PILE-DE-RECETTE.md) · [guide](GUIDE-PILE-DE-RECETTE-FINANCE.md) · lot précédent : modèles d'écritures (`modeles-validated`)*

La séance avec le RAF doit montrer si la Finance est proche d'une mise en production. Ce lot donne une pile installée **par les gestes d'une mise en production**, sans donnée fictive, et une comparaison automatique de la balance.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`installer-societe`** (API Finance, autorisée en production) | Crée la société de tête et son premier exercice civil, audités ; idempotent ; refusée s'il existe une autre société de tête. Comble un manque : seules des commandes de démonstration créaient le premier dossier. |
| **`installer-journaux`** (autorisée en production) | Comptes ajoutés par D111 et journaux AC, VE, BQ1, CA, OD dans une société, après le plan ; idempotent ; même code que la démonstration (`journaux.installation.ts`). |
| **`charger-ecritures`** (bases locales seulement) | Écritures du RAF (format du jeu d'essai, hors du dépôt) chargées en **brouillons** d'un compte nominatif, par le service des écritures (contrôles et audit) ; tout ou rien sur le fichier ; double chargement refusé. |
| **`comparer-balance`** (lecture seule) | Balance du service des éditions (celle de l'écran), du début de l'exercice à la date, validées seules ou provisoire ; comparée à la balance du RAF (`compte;debit;credit`, mouvements ou soldes), au franc près ; rapport CSV (annexe B) ; aucun libellé à la console ; code 2 en cas d'écart. |
| **Pile : `--seed=recette`** | Dossier de pile explicite hors du dépôt ; refuse une pile de démonstration ; plan et taxes du RAF obligatoires ; enchaîne migrations, installation, imports et contrôle d'intégrité, en s'arrêtant à la première erreur ; aucun compte de démonstration ; étapes suivantes affichées. |
| **Pile : `recette charger` et `recette comparer`** | Sur la pile démarrée : l'auteur désigné par son e-mail (compte actif), fichiers hors du dépôt seulement. |

## Tests exécutés
| Contrôle | Résultat |
|---|---|
| Logique (`recette.logic.spec.ts`) | 5 tests verts (arguments, balance attendue, comparaison, rapport) |
| Répétition complète sur une pile jetable | Installation avec le plan complet du RAF (268 comptes) : société, exercice 2026, journaux, contrôle d'intégrité conforme ; seconde installation sans effet (268 inchangés) ; 20 pièces du jeu provisoire chargées en brouillons ; double chargement refusé ; balance identique au franc près en mouvements et en soldes avec les brouillons ; écart d'un franc détecté ; fichier du dépôt et compte inconnu refusés ; effacement par `reset` |
| Constat de la répétition | Le fichier des 25 codes de taxe provisoires est refusé (titres de colonnes, deux codes sans compte, huit rubriques trop longues, sens « ACOMPTE » inconnu) : à régler avec le RAF avant la séance (question T7) |

## Non testé
- La création des comptes nominatifs dans l'Administration et la validation à l'écran n'ont pas été rejouées sur cette pile (couvertes par les lots CPT et R1c).

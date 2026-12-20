# R1f-1 — Saisie rapide des pièces : recette

*Branche `sprint/fin-r1f1-saisie-rapide` · 2026-12-20 · décisions D114 (ergonomie de saisie dans R1), D123 (valeurs par défaut) · lot précédent : [R1e-3](SPRINT-FIN-R1E3-RECETTE.md)*

Premier lot de l'ergonomie de saisie décidée en D114, inspirée de l'application comptable transmise par le RAF. Il ne touche que l'application Finance (`apps/finance-web`) : **aucun changement d'API, de droits ni de base**. Les modèles d'écritures (qui demandent une table), les compléments de balance et de grand livre et le tableau de bord suivront dans des lots distincts.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Calculs dans les montants** (`lib/montant-saisi.ts`, pur) | « 250k », « 1,5m », « 250000*19,25% », « (1200+300)/2 », « 7×2 » ; calcul exact en fractions d'entiers longs, arrondi au franc la moitié vers le haut ; refus expliqués (négatif, division par zéro, parenthèses, caractère inattendu, plus de 100 caractères, plus de dix niveaux, plus de quatorze chiffres). Analyseur à descente récursive : **aucun `eval` ni `Function`** (contrôlé par un test). |
| **Saisie** (`lib/saisie-rapide.ts`, pur) | Recherche de compte (début du numéro, mots du libellé sans accents, 30 propositions), compte désigné sans ambiguïté, montant lu à la sortie de la case, solde avec « = », duplication d'une pièce, base hors taxe depuis un TTC. |
| **Recherche de compte** (`components/choix-compte.tsx`) | Champ « combobox » et sa liste (motif ARIA 1.2 : `aria-expanded`, `aria-controls`, `aria-activedescendant`), flèches, Entrée, clic, Échap qui referme la liste sans fermer la pièce ; « Aucun compte ouvert à la saisie ne correspond » annoncé. Remplace la liste déroulante des 268 comptes. |
| **Fenêtre de saisie** | Calcul à la sortie de chaque case débit ou crédit et avant l'envoi (Ctrl+Entrée sans quitter la case) ; erreur par case (`aria-invalid`, `role="alert"`) ; « = » ; Entrée champ suivant, Inser, Ctrl+Entrée ; libellé de la pièce en filigrane des lignes ; aide en une phrase ; bouton « Dupliquer » ; assistant de taxe « Montant saisi : Hors taxe / Toutes taxes comprises » pour une vente ou un achat. |
| **Coque Finance** | F2 ouvre une nouvelle pièce depuis tout écran (adresse `/ecritures?nouvelle=1`, nettoyée à l'arrivée ; sur l'écran des écritures, un événement), seulement avec `finance.entry.create`. |
| **Libellé reporté** (`lib/ecritures.ts`) | Une ligne sans libellé reçoit celui de la pièce à l'enregistrement. |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Unitaires | `finance-web` **58** (49 avant), dont 9 de la saisie rapide : calculs admis et refusés, absence d'évaluateur de code, case débit ou crédit, « = », recherche de compte, duplication, TTC (base + taxe à un franc au plus du TTC sur huit montants), libellé reporté, écran. |
| Navigateur, pile jetable (plan du RAF), essai joué **trois fois** (le dernier sur la version finale) | **29 contrôles** et 7 captures : F2 depuis le plan de comptes (adresse nettoyée) et sur l'écran des écritures ; « autres ach » → 605000 ; Échap referme la liste sans fermer la pièce ; « 605 » + Entrée → 605000 ; Entrée de champ en champ ; libellé en filigrane ; « 250k » → 250000 ; numéro exact retenu en quittant le champ ; « = » → 250000 ; Entrée en fin de pièce et Inser ajoutent une ligne ; « 12+ » signalé, texte gardé, `aria-invalid`, message effacé avec la ligne ; TTC 119 250 → base 100 000, taxe 19 250 ; AIR sans choix TTC ; Ctrl+Entrée enregistre ; libellé reporté sur les deux lignes ; duplication datée du jour, mêmes lignes, non enregistrée ; `controle@` : F2 sans effet, pas de « Dupliquer », compte affiché en lecture. |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) sur cinq états (nouvelle pièce, liste de comptes ouverte, aucun compte, calcul illisible, assistant de taxe en TTC) : **aucune violation** après correction (voir plus bas). |
| Mutants | Script versionné `scripts/mutants/fin-r1f1-saisie-rapide.py` : **16 / 16 tués** (calculs, recherche, solde, duplication, TTC, libellé reporté, F2, lecture avant l'envoi). Un premier passage a laissé survivre « numéro cherché partout » : test ajouté (« 10 » ne propose pas 571000). |
| Qualité et non-régression | Types, architecture (aucune violation), Prettier et ESLint propres ; tests unitaires : finance-api 178, comptes-api 496, rh-api 249, crm-web 864, hr-web 47, admin-web 26, acces 57. `apps/api` non joué en local (Jest n’y trouve aucun test dans un dossier de travail sous `.claude`), laissé à la CI GitHub ; ce lot ne le touche pas. |

## Défauts trouvés et corrigés pendant la recette
- La liste des erreurs de montant portait le rôle `alert` sur la liste elle-même, ce qui retirait aux éléments leur sens de liste (axe : `listitem`) : le rôle passe sur un bloc qui l'entoure, comme les autres erreurs de la fenêtre.
- La colonne « Compte » devenait étroite avec le champ de recherche : largeur minimale de 17 rem.

## Limites
- **Valeurs D123** à confirmer (direction produit, RAF).
- **Montant TTC** : seule la ligne de taxe est calculée ; les lignes hors taxe et de tiers restent à saisir (l'application du RAF les génère).
- **Modèles d'écritures**, **compléments de balance et de grand livre**, **recherche dans le journal** et **tableau de bord** : lots suivants de l'ergonomie (D114).
- **Téléphone** : la saisie reste pensée pour un ordinateur (revue des captures du 2026-12-20).
- **Lecteur d'écran** non essayé ; Enter et F2 essayés au clavier simulé (protocole DevTools), pas sur un vrai clavier.

## Reconstruction
Recompiler l'application Finance. Rien à migrer.

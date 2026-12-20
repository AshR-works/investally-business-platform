# RAF-2 — Éditions provisoires avec les brouillons : recette

*Branche `sprint/fin-raf2-editions-provisoires` · 2026-12-20 · décision D128 (points 6 et 7) · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-ROLE-RAF.md) · lot précédent : [RAF-1](SPRINT-FIN-RAF1-RECETTE.md) (`raf1-validated`)*

Second et dernier lot de D128. La validation par une autre personne peut tarder (RAF seul, comptable absent) : le RAF doit pouvoir regarder sa balance avec les brouillons en cours, sans que cette vue passe pour une édition comptable. Une pièce validée reste intangible ; rien ne change dans la saisie ni dans la validation.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Édition provisoire** (`GET /dossiers/:dossierId/editions/{balance,grand-livre,journal}?provisoire=true`) | Les brouillons **du dossier** s'ajoutent aux pièces validées de l'exercice, dans les mêmes bornes (période, classe, plage de comptes, journal). Sans le paramètre, ou avec `false`, rien ne change : pièces validées seulement. Toute autre valeur : 400. |
| **Brouillons marqués** | Au grand livre et au journal, la pièce d'un brouillon porte le numéro « Brouillon » et l'indicateur `brouillon` ; au journal, elle suit les pièces validées de son journal, par date, et porte son identifiant (deux brouillons ont le même numéro affiché). |
| **Portée toujours annoncée** | Chaque réponse porte `provisoire` et `brouillons` : le nombre de brouillons de la période (depuis le début de l'exercice pour la balance et le grand livre, qui ont un report ; depuis la date de début pour le journal, et du journal choisi). Hors édition provisoire, ce nombre sert à signaler les brouillons laissés de côté. |
| **Équilibre honnête** | Un brouillon déséquilibré rend l'édition provisoire déséquilibrée ; l'écran le dit (« un brouillon au moins n'est pas équilibré ; il ne pourra pas être validé en l'état ») au lieu d'inviter au contrôle d'intégrité. |
| **Exports provisoires** | CSV, PDF et Excel : « provisoire » dans le **nom du fichier** (`finance-balance-provisoire-….xlsx`) et dans le **titre** ; sous-titre « pièces validées et N brouillons » ; mention rouge « PROVISOIRE : comprend des brouillons non validés, qui peuvent encore changer ; ne vaut pas édition comptable. » sur **chaque page** du PDF, en ligne 4 du classeur avec « PROVISOIRE » en en-tête d'impression ; ligne d'audit « EXPORT » avec `provisoire` et le nombre de brouillons. Le CSV, sans page, porte la mention dans son nom et « Brouillon » dans ses lignes. |
| **Droits** | Aucun droit nouveau (D128, point 7) : l'édition provisoire est ouverte aux huit rôles qui lisent les éditions (`finance.report.read`), l'export provisoire aux trois qui exportent (`finance.report.export`) ; le périmètre des sociétés (G-a) s'applique comme aux autres éditions. |
| **Écran « Éditions »** | Case « Inclure les brouillons (édition provisoire) », **décochée par défaut** ; titre « … provisoire », mention rouge, pastille « Brouillon » ; la portée affichée est celle de la réponse, pas celle de la case (la décocher après l'affichage ne change pas ce qui est montré). |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **147 / 147**, dont 4 nouveaux : brouillons compris sur demande, marqués et comptés, ceux d'un autre dossier jamais, `oui` refusé (400) ; brouillon déséquilibré ; exports provisoires (nom, titre, mention en tête du classeur, audit) ; droits inchangés. |
| Unitaires | `finance-api` 196 (tri des brouillons au journal, y compris quand le numéro se classe après « Brouillon » ; mention sur chaque page du PDF et en tête du classeur ; « aucun brouillon »), `finance-web` 67 (adresse, portée annoncée, case décochée par défaut, nom du fichier). |
| Mutants | **14 / 14 tués** (`scripts/mutants/fin-raf2-editions-provisoires.py`) : brouillons dans les éditions (5), exports marqués (5), écran (4). Premier passage à 12 / 14 : le tri du journal ne tenait qu'à l'ordre alphabétique de « BQ1 » et « Brouillon » (test renforcé) ; retirer le filtre du dossier dans le comptage était un mutant équivalent (un exercice n'appartient qu'à un dossier), remplacé. |
| Navigateur (pile jetable, ports décalés) | Avec `saisie@` sur le dossier Investally (8 brouillons laissés par la recette de RAF-1) : case décochée par défaut, « 8 brouillons de la période ne sont pas compris » ; case cochée : « Balance générale provisoire », mention rouge, journal et grand livre avec la pastille « Brouillon » après les pièces validées ; décocher sans réafficher ne change rien. Captures `raf2-01` à `raf2-04` dans `C:\investally\captures\2026-12-20-finance-raf2\` (hors dépôt). La phrase « aucun brouillon » (corrigée après les captures, au lieu de « 0 brouillon ») n'est vérifiée que par les tests. |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) : **aucune violation** sur la balance normale, la balance, le journal et le grand livre provisoires. |
| Qualité et non-régression | `pnpm run ci` : types, architecture, mise en forme et ESLint **verts** ; tests verts dans tous les paquets (`web` 864, `rh-api` 249, `comptes-api` 496, `finance-api` 196, `acces` 58, `finance-web` 67, `hr-web` 47, `admin-web` 26), sauf `apps/api` dont Jest ne trouve aucun test dans ce dossier de travail (chemin contenant `.claude`), paquet non modifié par le lot ; la CI GitHub le joue. |

## Défauts trouvés et corrigés pendant la recette
- « pièces validées et 0 brouillon » dans une édition provisoire sans brouillon : remplacé par « aucun brouillon » (écran, PDF, Excel).
- Test du tri du journal trop faible (révélé par un mutant) : renforcé.

## Limites connues
- L'**impression par le navigateur** montre la mention en tête de l'édition, pas sur chaque page ; l'export PDF, lui, la répète sur chaque page.
- Le **CSV** n'a pas de page : la mention est dans le nom du fichier et « Brouillon » dans le numéro de chaque pièce non validée ; la balance en CSV, sans numéro de pièce, ne se reconnaît que par son nom.
- L'écran ouvre le premier dossier de la liste, qui peut être une société sans pièce (constaté pendant la recette avec un comptable habilité sur Investudy seulement) : comportement antérieur, à traiter par G-c (choix de la société).
- Le PDF et le classeur provisoires sont vérifiés par les tests (texte de chaque page, cellules), pas ouverts à l'œil pendant cette recette.
- Le nombre de brouillons de la balance et du grand livre ne tient pas compte de la classe ni de la plage de comptes choisies : c'est celui de toute la période.

## Reconstruction
Aucune migration. Recompiler l'API et l'écran Finance ; une pile locale existante suffit.

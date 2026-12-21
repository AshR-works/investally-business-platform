# R1g — Compléments d'éditions : recette

*Branche `sprint/fin-r1g-editions` · 2026-12-21 · valeurs par défaut D133 (à confirmer par la direction produit et le RAF) · en application de D114 · lot précédent : [modèles d'écritures](SPRINT-FIN-MODELES-RECETTE.md) (`modeles-validated`)*

L'arbitrage D114 met dans R1 trois compléments relevés dans l'application du RAF : la **balance regroupée ou par classe**, les **comptes sans mouvement** et le **grand livre par racine**. La balance se filtrait déjà par classe et le grand livre par plage de comptes ; il manquait les regroupements, les sous-totaux, les comptes du plan sans écriture et le total d'une racine.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Niveau de détail de la balance** (`niveau` : `comptes`, `sous-totaux` ou `regroupee` ; `longueurRacine` : 2, 3 ou 4) | « Comptes » : la balance d'avant, inchangée (par défaut). « Comptes avec sous-totaux » : sous chaque racine à deux chiffres, une ligne « Total 52 : … », puis sous chaque classe « Total classe 5 : Comptes de trésorerie ». « Regroupée par racine » : une ligne par racine de 2, 3 ou 4 chiffres (2 par défaut), sans le détail des comptes. Une longueur de racine hors balance regroupée : 400. |
| **Totaux inchangés** | Sous-totaux et regroupements additionnent les soldes débiteurs d'un côté et créditeurs de l'autre, sans compensation dans la racine, comme le total général : le total et l'équilibre sont les mêmes à tous les niveaux. |
| **Intitulés** | Classe : intitulé SYSCOHADA. Racine : intitulé du compte du plan qui porte ce numéro ou ce numéro complété de zéros (52 → 520000), sinon « Comptes 52 ». |
| **Comptes sans mouvement** (`sansMouvement=true`) | Case décochée par défaut. Cochée : les comptes **actifs** du plan sans écriture jusqu'à la fin de la période s'ajoutent à zéro, dans la classe choisie ; un compte désactivé n'apparaît que s'il a des mouvements. |
| **Grand livre par racine** (`racine=401`) | Tous les comptes qui commencent par ces chiffres, puis une dernière ligne « Total de la racine » (report, période, solde). Remplace la plage de comptes : les deux ensemble, 400 ; à l'écran, les champs de la plage se grisent. |
| **Exports** | CSV, PDF et Excel tirés du même tableau : sous-totaux en gras et **hors du report de page** du PDF ; « Comptes avec sous-totaux », « Regroupée par racine de 3 chiffres », « Comptes sans mouvement compris » ou « Racine 52 (…) » dans l'en-tête ; niveau, longueur, case ou racine dans la ligne d'audit « EXPORT ». |
| **Droits** | Aucun droit nouveau, aucune table nouvelle, aucune migration : `finance.report.read` pour lire, `finance.report.export` pour exporter, périmètre des sociétés (G-a) inchangé. |

## Preuves (dossier de travail, 2026-12-21)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **163 / 163**, dont 3 nouveaux : balance (comptes sans mouvement, compte désactivé absent, sous-totaux et leurs intitulés, regroupée à 3 et 2 chiffres, totaux inchangés, 400 sur les valeurs refusées) ; grand livre par racine (comptes, total, intitulé tiré du plan, 400 avec une plage) ; exports (ligne de sous-total du CSV, total de racine, en-tête du classeur, audit). |
| Unitaires | Domaine : sous-totaux égaux à leurs comptes, totaux inchangés, regroupée équilibrée à 2, 3 et 4 chiffres, comptes sans mouvement, total de racine ; tableaux : sous-totaux hors du report de page, regroupements comptés, total de racine en dernière ligne ; écran (Vitest) : adresse de chaque édition, racine à la place de la plage, case et niveau. |
| Mutants | **9 / 9 tués** (`scripts/mutants/fin-r1g-editions.py`) : sous-total compensé, comptes sans mouvement toujours montrés, comptes fermés montrés, racine et plage acceptées ensemble, niveau absent de l'audit, regroupement à deux chiffres quelle que soit la longueur, sous-total compté dans le report de page, racine non envoyée par l'écran, plage envoyée avec la racine. |
| Navigateur (pile jetable, ports décalés de 200, écritures fictives semées en base) | Avec `comptable@` : balance avec sous-totaux (« Total 40 : Fournisseurs et comptes rattachés » tiré du compte 400000, « Total 52 : Comptes 52 », sous-totaux de classe en gras, total général inchangé à 8 350 000) ; balance regroupée à 3 chiffres avec les comptes sans mouvement (racines 443, 552, 571, 622 à zéro, compte fermé 609000 absent, « Balance équilibré(e) ») ; grand livre racine 40 (trois comptes, « Total de la racine 40 (…) : … solde 450 000 C », plage de comptes grisée). Captures non conservées. |
| PDF | Balance avec sous-totaux de 60 comptes fictifs générée par le code compilé et relue à l'œil : sous-totaux en gras, « À reporter » en pied de page qui ne compte que les comptes (435 000), trois pages. Les exports CSV et Excel sont vérifiés par l'intégration, pas ouverts à l'œil. |
| Qualité et non-régression | `pnpm run ci` : types, architecture (dependency-cruiser), mise en forme et ESLint **verts** ; tests verts dans tous les paquets (`finance-api` 219, `finance-web` 92, `comptes-api` 496, `rh-api` 249, `web` 864, `acces` 58, `hr-web`, `admin-web`), sauf `apps/api` dont Jest ne trouve aucun test dans ce dossier de travail (chemin contenant `.claude`, défaut connu), paquet non modifié par le lot ; la CI GitHub le joue. |
| Accessibilité | Non rejouée par axe-core : deux listes de choix, une case et un champ ajoutés, tous nommés par leur étiquette ; l'aide de la racine est liée au champ (`aria-describedby`). |

## Limites connues
- Dans un plan à six chiffres, une racine de trois chiffres prend l'intitulé du compte complété de zéros : la racine 521 s'appelle « Banque locale » (compte 521000 du plan du RAF) alors qu'elle regroupe toutes les banques locales. Règle par défaut à confirmer par le RAF (D133, point 3).
- Le total de racine du grand livre donne le solde **net** de la racine ; les sous-totaux de la balance gardent les soldes débiteurs et créditeurs séparés (point 2 et point 5 de D133).
- Les intitulés des racines à deux chiffres dépendent du plan : le plan du RAF, à six chiffres, n'a pas toujours de compte 520000 ; la ligne s'appelle alors « Comptes 52 ». Une table des intitulés SYSCOHADA à deux chiffres serait à fournir par le RAF si ce libellé ne suffit pas.
- La balance regroupée n'a pas de sous-total de classe (un seul niveau de regroupement).
- Le grand livre par racine n'a pas de sous-total par racine intermédiaire (par exemple 4011 dans 401) : seulement le total de la racine demandée.

## Reconstruction
Aucune migration. Recompiler l'API et l'écran Finance ; une pile locale existante suffit.

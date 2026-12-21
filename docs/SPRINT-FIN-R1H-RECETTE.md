# R1h — Tableau de bord : recette

*Branche `sprint/fin-r1h-tableau-de-bord` · 2026-12-21 · valeurs par défaut D134 (à confirmer par la direction produit et le RAF) · en application de D114 · lot précédent : [compléments d'éditions](SPRINT-FIN-R1G-RECETTE.md) (`r1g-validated`)*

L'arbitrage D114 met dans R1 un tableau de bord inspiré de l'application du RAF : indicateurs, points d'attention, échéances. Le RAF n'a pas encore dit quels chiffres il regarde chaque semaine (question posée pour la séance de recette) : le lot applique des valeurs par défaut, toutes tirées des écritures déjà tenues, sans table nouvelle. Les échéances demandent les tiers et les factures : elles attendent R2.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Écran « Tableau de bord »** (rubrique Consultation) | Une société, un exercice et une date (aujourd'hui par défaut, bornée par l'exercice). Trois indicateurs : trésorerie à la date, résultat du mois avec son cumul, TVA du mois. Tableau produits, charges et résultat (mois et cumul). Trésorerie par compte. Points d'attention. Mention « Pièces validées seulement » et nombre de brouillons de l'exercice non compris. En vue « Groupe Investally », l'écran demande de choisir une société. |
| **Route** `GET /dossiers/:id/editions/tableau-de-bord?exercice=&au=` | Pièces validées de l'exercice jusqu'à la date ; mois = du premier jour du mois de la date (ou du début de l'exercice) à la date. Date hors de l'exercice ou mal formée : 400. Exercice d'un autre dossier ou dossier inconnu : 404. Société hors périmètre : 404 (route ajoutée au balayage du groupe). |
| **Indicateurs** | Trésorerie : solde net de la classe 5, et chaque compte non soldé. Produits (classe 7) et charges (classe 6), mois et cumul ; résultat des activités ordinaires = produits moins charges (classe 8 non comprise). TVA du mois : collectée (443), déductible (445), solde à payer ou crédit de TVA. |
| **Points d'attention** | Caisse (57) créditrice ; compte d'attente (471) non soldé. Une banque créditrice (découvert) n'est pas signalée. |
| **Droits** | Ceux des éditions : `finance.report.read`, huit rôles Finance. Aucun droit nouveau, aucune table, aucune migration, aucun export. |

## Preuves (dossier de travail, 2026-12-21)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **165 / 165**, dont 2 nouveaux : chiffres d'un mois réel (trésorerie, produits, charges, résultat, TVA, deux points d'attention, brouillon exclu et compté, pièce postérieure non comptée, mois précédent) ; droits et erreurs (huit rôles, 400 date hors exercice ou invalide, 404 exercice d'un autre dossier ou dossier inconnu, 401, 403 sans rôle Finance). Le balayage du périmètre du groupe couvre la nouvelle route. |
| Unitaires | Domaine (6 tests) : trésorerie, produits et charges, TVA du mois seulement, points d'attention, découvert non signalé, début du mois borné par l'exercice. Écran (Vitest) : menu, adresse, phrases de la TVA et des alertes, mentions de l'écran. |
| Mutants | **8 / 8 tués** (`scripts/mutants/fin-r1h-tableau-de-bord.py`) : TVA cumulée au lieu du mois, banque créditrice signalée, compte d'attente soldé signalé, produits de signe inversé, date hors exercice acceptée, exercice d'un autre dossier accepté, route sans contrôle de droit, crédit de TVA annoncé à payer. |
| Qualité | Types, architecture, mise en forme et ESLint **verts** (`pnpm run typecheck`, `pnpm arch`, `pnpm lint`, Prettier) ; tests unitaires `finance-api` 225 et `finance-web` 96 verts. Les autres paquets ne sont pas touchés par le lot. |
| Navigateur | **Non fait** : l'écran n'a pas encore été ouvert sur une pile locale. |
| Accessibilité | Non rejouée par axe-core : formulaire à deux champs nommés, chiffres annoncés à la mise à jour (`aria-live`), tableaux avec en-têtes. |

## Limites connues
- Les chiffres retenus sont des valeurs par défaut : le RAF dira à la séance de recette lesquels il regarde (point 6 de l'ordre du jour).
- Le résultat ne comprend pas la classe 8 (hors activités ordinaires, impôt sur le résultat) : c'est un résultat des activités ordinaires, pas le résultat net.
- La TVA du mois lit les comptes 443 et 445 : une TVA passée sur un autre compte n'y figure pas. Ce n'est pas la déclaration de TVA (R4).
- « Compte d'attente » = comptes 471. Une autre racine (par exemple 472 ou 47 en entier) est à confirmer par le RAF.
- Pas d'échéances (R2), pas de comparaison avec le budget ou l'année précédente (R8), pas d'export.

## Reconstruction
Aucune migration. Recompiler l'API et l'écran Finance ; une pile locale existante suffit.

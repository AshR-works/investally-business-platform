# R1d — Éditions comptables : recette

*Branche `sprint/fin-r1d-editions` · 2026-12-14 · exigences FIN-EDI-01 et FIN-EDI-03 · format D111 · lot précédent : [R1c-2](SPRINT-FIN-R1C2-RECETTE.md)*

Dernier lot fonctionnel de R1 avant les taxes : la **balance générale**, le **grand livre** et le **journal** d'une période. Ils sont calculés sur les seules pièces validées, affichés à l'écran, exportés en CSV et imprimés par le navigateur. Les exports **PDF et Excel natifs** demandent une bibliothèque : ils attendent votre décision ([arbitrage](cadrages/finance/ARBITRAGE-FINANCE-EXPORTS-PDF-EXCEL.md)).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Module `editions`** (`apps/finance-api`) | Calculs dans le domaine, purs, à partir de requêtes SQL qui ne lisent que les pièces **validées** de l'exercice. **Balance générale**, au format de D111 : par compte mouvementé, mouvements antérieurs à la période dans l'exercice, mouvements de la période, solde débiteur ou créditeur ; au total, les deux totaux de soldes et le solde net ; filtre par classe. **Grand livre** : par compte, le report des mouvements antérieurs, puis chaque ligne (date, pièce, libellé, débit, crédit) avec le solde progressif ; plage de comptes par préfixe. **Journal** : pièces par journal et numéro, avec leurs lignes, les totaux par journal et le total général ; filtre par journal. Chaque édition vérifie son **équilibre**, et l'écran signale un déséquilibre. Au-delà de 20 000 lignes, il faut restreindre la période (pas de pagination). |
| **Routes** | `GET /dossiers/:id/editions/{balance, grand-livre, journal}?exercice&du&au[&classe\|compteDe&compteA\|journal]` (droit `finance.report.read`) ; `GET …/{édition}/csv` (droit `finance.report.export`). La période doit rester dans l'exercice (400 sinon). Un exercice d'un autre dossier est « introuvable » (404). |
| **Export CSV** | Pour tableur français : séparateur « ; », UTF-8 avec marque d'ordre des octets, fins de ligne CRLF. Une cellule qui commence par `=`, `+`, `-` ou `@` est neutralisée par une apostrophe, pour qu'un tableur ne l'exécute pas comme une formule. Lignes de total incluses ; nom de fichier daté par la période. **Chaque export écrit une ligne d'audit « EXPORT »** : qui, quelle édition, quelle période, quels filtres, combien de lignes. L'utilitaire CSV du CRM est déplacé dans le paquet commun `@investally/noyau`, qui a maintenant deux utilisateurs ; le CRM le reprend sans changement. |
| **Droits** (valeurs par défaut **à confirmer**) | `finance.report.read` pour les huit rôles Finance ; `finance.report.export` pour le comptable, le responsable financier et le contrôleur. |
| **Écran « Éditions »** (`apps/finance-web`) | Choix de l'édition, de l'exercice (l'exercice ouvert en cours par défaut) et de la période (du début de l'exercice à aujourd'hui par défaut), puis du filtre propre à l'édition. Tableaux avec pied de totaux, montants alignés, tableaux défilants accessibles au clavier. « Exporter en CSV » n'apparaît qu'avec le droit d'export. « Imprimer » n'imprime que l'édition, en noir sur blanc, et le navigateur propose « Enregistrer en PDF ». |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types, architecture, mise en forme, ESLint | aucune violation d'architecture (1 055 modules) ; Prettier et ESLint propres. Les styles d'impression vivent dans les styles communs de `packages/ui` : la feuille globale reste identique d'une plateforme à l'autre (D219, test bloquant). |
| Unitaires de l'API Finance | **7** nouveaux : période, balance (soldes, totaux, équilibre), grand livre (report, ordre, solde progressif), journal |
| Intégration de l'API Finance (base jetable) | `editions` **6 / 6** : balance avec l'antérieur, la période, la classe et le brouillon exclu ; grand livre avec le report, l'ordre et la plage de comptes ; journal avec ses filtres ; trois exports CSV (en-têtes, marque d'ordre des octets, formule neutralisée, totaux, audit) ; droits des huit rôles ; 400, 404, 401, 403. Intégration complète de l'API Finance : **79 / 79**. Unitaires : finance-api 80, accès 56, comptes 496, RH 249, CRM API 1 533 (1 ignoré), CRM web 864, hr-web 47, admin-web 26. |
| `finance-web` | **30 / 30**, dont 4 nouveaux : période par défaut, adresse et filtres, solde signé, écran (droit d'export, impression). Le menu est mis à jour. |
| **Mutants** | `scripts/mutants/fin-r1d-editions.py` : **13 / 13 tués** (domaine 4, requêtes et service 6, droits et écran 3) |
| **Essai sur une pile jetable neuve** (plan reçu, ports décalés de 100) | Les 20 pièces du jeu d'essai sont saisies par `saisie@` et validées par `comptable@`. Éditions lues par `demandeur@` (consultation). **Balance de l'exercice** : 18 comptes, **aucun écart** avec les soldes recalculés directement depuis le fichier du jeu d'essai, équilibrée ; mouvements 20 082 708 au débit et au crédit ; soldes débiteurs et créditeurs 14 517 708 chacun, net 0 ; **banque 8 175 000, caisse 680 000, résultat 1 387 292**. Balance du mois : antérieur 0, équilibrée. Grand livre du 521000 : 13 lignes, dernier solde progressif égal au solde final, 8 175 000. Journal : 20 pièces (AC 1, BQ1 13, CA 3, OD 1, VE 2), équilibré. Export CSV : accepté pour `comptable@` (200, 21 lignes), refusé pour `demandeur@` (403). **L'écran n'a pas été ouvert dans le navigateur** : fiche 76 à jouer. |

## Limites et écarts
- **PDF et Excel natifs : non livrés.** Ils attendent la décision sur l'[arbitrage](cadrages/finance/ARBITRAGE-FINANCE-EXPORTS-PDF-EXCEL.md) (recommandation : B, en lot R1d-2). L'impression du navigateur n'a ni report de page ni numéros de page fiables.
- **Pas de balance auxiliaire (des tiers)** : les tiers arrivent avec l'étape 2. Son format est déjà retenu (D111).
- **Pas de pagination** : au-delà de 20 000 lignes, il faut restreindre la période ou les comptes.
- **Une seule période dans un exercice.** Une édition à cheval sur deux exercices n'existe pas ; les à-nouveaux attendent la clôture (V2).

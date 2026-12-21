# Guide : la pile de recette de la Finance (séance avec le RAF)

*D132 · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-PILE-DE-RECETTE.md) · à jouer sur le poste de la direction produit, la veille de la séance*

La pile de recette est une base neuve, installée **par les gestes d'une mise en production**, sans aucune donnée fictive. Le RAF y travaille sur ses propres données ; une commande compare ensuite la balance obtenue à la sienne, compte par compte, au franc près. Elle contient des **données réelles** : elle vit hors du dépôt et s'efface après la séance.

## Ce que la séance prouve, et ce qu'elle ne prouve pas
| Prouvé | Pas prouvé (reste avant la mise en production) |
|---|---|
| Installation d'une société par les commandes de production (société de tête, exercice, plan, journaux, codes de taxe) | E-mail d'alerte d'intégrité (D105) |
| Comptes nominatifs créés depuis l'Administration, second facteur | Antivirus des pièces jointes |
| Saisie, validation par une autre personne, correction, modèles d'écritures | Serveur, sous-domaines et certificats (PP-Q2, PP-Q5) |
| Justesse de la balance sur les données du RAF, au franc près | Sauvegardes et restauration |
| Éditions et exports | Rôle d'exécution des API (D220) et API en mode production : la pile locale les lance en mode développement, en HTTP sur 127.0.0.1 |

## 1. Préparer les fichiers (hors du dépôt)
Dans un dossier réservé, par exemple `C:\investally\confidentiel\recette-finance\` :
- `plan-de-comptes.csv` : le plan validé par le RAF (format de `importer-plan`) ;
- `codes-de-taxe.csv` : le classeur des taxes relu par le RAF (format de `importer-taxes`) ;
- `ecritures.csv` : les écritures du RAF, `piece;date;journal;libelle;compte;debit;credit` (une ligne par ligne d'écriture, francs entiers, une pièce = les lignes de même numéro) ; à défaut, le jeu provisoire de novembre ;
> **À régler avant la séance (répétition du 2026-12-21)** : le fichier des 25 codes de taxe provisoires de l'équipe est **refusé** par l'import, à juste titre. Ses titres de colonnes ne sont pas ceux de l'import (« Taux principal », « Centimes additionnels », « Compte de taxe » : une colonne `taux` serait lue comme le taux appliqué, 17,5 % au lieu de 19,25 %), et, une fois les titres corrigés : deux codes sans compte de taxe, huit rubriques de plus de 30 caractères, un sens « ACOMPTE » que l'application ne connaît pas (vente, achat, pour compte ou retenue). Ces trois points sont à trancher avec le RAF (questions T1 et T7 de l'ordre du jour), puis le classeur relu est exporté au format de l'import.

- `balance-attendue.csv` : la balance du RAF, `compte;debit;credit` ; en **mouvements** (total des débits et des crédits depuis le début de l'exercice) par défaut, ou en **soldes** avec `--mode=soldes`.

## 2. Monter la pile (une dizaine de minutes la première fois)
```powershell
$env:INVESTALLY_PLATEFORMES_HOME = 'C:\investally\confidentiel\recette-finance\pile'
$env:FINANCE_PLAN_FICHIER = 'C:\investally\confidentiel\recette-finance\plan-de-comptes.csv'
$env:FINANCE_TAXES_FICHIER = 'C:\investally\confidentiel\recette-finance\codes-de-taxe.csv'
node scripts/plateformes-local.mjs --seed=recette --societe="Investally" --exercice=2026
```
La pile refuse un dossier dans le dépôt, un dossier qui contient déjà une pile de démonstration, et l'absence du plan ou des taxes. Elle enchaîne, en s'arrêtant à la première erreur : migrations, `installer-societe`, `importer-plan`, `installer-journaux`, `importer-taxes`, contrôle d'intégrité, administrateur local. La pile de démonstration et la pile de recette ne tournent pas en même temps (mêmes ports, sauf `INVESTALLY_PLATEFORMES_PORT_DECALAGE`).

## 3. Créer les comptes nominatifs
Dans l'Administration, avec l'administrateur (mot de passe dans `administrateur.json` du dossier de la pile) : un compte par participant avec son rôle Finance (RAF, comptable, contrôle…). Chacun active son compte par le lien d'invitation (dans `logs\comptes-api.log` : aucun e-mail réel n'est envoyé) et enrôle son second facteur.

## 4. Pendant la séance
- Le RAF saisit ses cinq écritures représentatives à l'écran ; une autre personne les valide.
- Le reste des écritures est chargé en **brouillons** du compte choisi (une autre personne les validera, ou la balance provisoire les compte) :
```powershell
node scripts/plateformes-local.mjs recette charger --fichier=C:\investally\confidentiel\recette-finance\ecritures.csv --auteur=<e-mail du compte>
```
- La balance est comparée à celle du RAF ; le rapport CSV remplit l'annexe B :
```powershell
node scripts/plateformes-local.mjs recette comparer --attendu=C:\investally\confidentiel\recette-finance\balance-attendue.csv --au=2026-11-30 --brouillons --sortie=C:\investally\confidentiel\recette-finance\rapport-balance.csv
```
Sans `--brouillons`, seules les pièces validées comptent. Code de sortie : 0 si identique, 2 s'il y a un écart. La console n'affiche jamais de libellé (il peut nommer un tiers) ; le rapport, si.

Les commandes `recette` demandent le même `INVESTALLY_PLATEFORMES_HOME` (et le même décalage de ports) que la pile, dans un second terminal.

## 5. Après la séance
1. Garder le rapport de comparaison (dans `C:\investally\confidentiel\`).
2. Arrêter la pile (Ctrl+C), puis l'effacer : `node scripts/plateformes-local.mjs reset`, avec le même `INVESTALLY_PLATEFORMES_HOME` (confirmation « OUI »).

# Finance — 11. Contrôle du plan de comptes reçu (pièce P1)

*2026-12-11 · Lot R0. Contrôle par l'équipe technique d'un fichier tableur intitulé « plan comptable SYSCOHADA révisé 2017 », reçu le 2026-12-11 comme candidat à la pièce P1 ([FINANCE-07](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) § pièces). Le fichier lui-même n'est pas versé au dépôt (documents bruts hors du dépôt public). Le même jour, une seconde copie du cahier de paramétrage du RAF a été reçue : elle est **identique** (même empreinte) à la version 1.1 déjà synthétisée dans FINANCE-07, qui reste à jour.*

> **Mise à jour du 2026-12-11 (D99)** : la Direction produit a désigné ce plan et le cahier de paramétrage comme les deux références, et retenu l'**option C** : l'équipe technique a préparé un plan rapproché (224 comptes : 176 repris du fichier, 6 concordants, 17 corrigés selon le cahier, 16 ajoutés depuis le cahier, 9 déplacés, 1 écarté ; 35 à vérifier), conservé hors du dépôt avec un journal des modifications. Le RAF y remplit les rubriques et vérifie les lignes signalées ; l'expert-comptable le valide ; il devient alors la pièce P1. Le compte des comptes indispensables du cahier est **38** (et non 37, erreur corrigée).

## 1. Verdict
**Le fichier ne peut pas servir de plan de comptes initial en l'état.** Il est utile comme liste de libellés, mais :
1. **Il contredit le cahier de paramétrage du RAF** sur 16 des 38 comptes que celui-ci déclare indispensables (§ 3) : même numéro avec un autre sens, ou compte absent.
2. **Sa numérotation suit en plusieurs endroits le plan comptable général français** et non le SYSCOHADA révisé (§ 4).
3. **Il n'a pas de rubrique des états financiers**, exigée pour chaque compte des classes 1 à 8 (RG-PC-06) : sans elle, ni bilan ni compte de résultat.
4. **Il est partiel** : 210 comptes (8 à 2 chiffres, 184 à 3, 18 à 4), alors que le cahier prévoit le plan révisé complet ; la longueur de 6 chiffres retenue par le cahier se règle par complément de zéros (H1).

Contrôles techniques passés : aucun numéro en double, aucun libellé vide, classe cohérente avec le premier chiffre pour les 210 comptes.

## 2. Ce que l'application fera de ce plan
Rien tant que la pièce P1 conforme n'est pas reçue. À la release R1, l'import du plan de comptes (RG-PC-01 à 08) refusera un compte sans rubrique au moment d'éditer les états, signalera les doublons et complétera les numéros à la longueur du dossier. Un fichier comme celui-ci produirait un plan **faux sans erreur visible à l'import** (exemple : 131 serait une subvention, alors que la clôture y verse le résultat) : c'est pourquoi la recette de R1 compare le plan importé aux comptes du cahier.

## 3. Écarts avec les comptes indispensables du cahier (§ 4.3 du cahier)
| Compte du cahier | Sens dans le cahier | Dans le fichier reçu | Écart |
|---|---|---|---|
| 121 | Report à nouveau créditeur | absent (report à nouveau en 107) | Numéro |
| 129 | Report à nouveau débiteur | absent (en 108) | Numéro |
| 130 | Résultat en instance d'affectation | absent | Manquant |
| 131 | Résultat net : bénéfice | **Subventions d'équipement** | **Sens contraire** |
| 139 | Résultat net : perte | absent (en 119) | Numéro |
| 422 | Personnel, rémunérations dues | Personnel, acomptes et avances (dues en 421) | Sens |
| 4432 | TVA facturée sur prestations de services | TVA facturée sur encaissements | Sens |
| 4449 | État, crédit de TVA à reporter | absent (en 4442) | Numéro |
| 4454 | TVA récupérable sur services extérieurs | absent | Manquant |
| 462 | Associés, comptes courants | Associés, dividendes à payer (comptes courants en 465) | Inversé |
| 4812 | Fournisseurs d'investissements corporels | 481 « Créances hors activités ordinaires » | Sens |
| 5521 | Monnaie électronique (téléphone portable) | absent (551 « Crédits de trésorerie ») | **Mobile money absent** |
| 571 | Caisse siège | absent (caisse en 531) | Numéro |
| 585 | Virements de fonds | absent (en 581 et 473) | Numéro |
| 674 | Autres intérêts | Pertes de change | Sens |
| 891 | Impôts sur les bénéfices | « Solde des charges et revenus HAO » (impôt en 871) | Sens |

Concordants (racine et sens) : 101, 244, 401, 411, 431 (libellé différent), 441, 4431, 4441, 4451, 4452, 471, 521, 601, 605, 628, 631, 632, 701, 706. Le compte 465 est utilisé par le cahier pour les dividendes (affectation du résultat) ; le fichier y place les comptes courants d'associés.

## 4. Autres numérotations à vérifier
Écarts relevés par l'équipe technique au regard du SYSCOHADA révisé, **à confirmer par le RAF et l'expert-comptable sur le texte officiel** : 512 « Banque » en plus de 521 ; 531 « Caisse » ; 541 « Régie d'avances » ; 164 « Dettes de location-financement » ; 106 « Réserves » et 1061 à 1065 ; 201 et 213 (immobilisations incorporelles) ; 447 « Taxes parafiscales » (le cahier y comptabilise les retenues à la source) ; 608, 611, 633 ; 691 « Valeurs comptables des cessions » et 791 « Produits des cessions » (cessions classées hors activités ordinaires en classe 8 dans le SYSCOHADA) ; 781 « Reprises d'amortissements » ; 871 et 881 (impôt et participation des travailleurs).

## 5. Suite proposée
| # | Action | Qui |
|---|---|---|
| 1 | ~~Demander le plan de comptes issu de l'outil actuel~~ Remplacé par D99 : remettre au RAF le plan rapproché, à compléter (rubriques, lignes à vérifier, sous-comptes) | Direction produit → RAF |
| 2 | Plan rapproché préparé le 2026-12-11 (fait) | Équipe technique |
| 3 | Faire valider le plan retenu par l'expert-comptable avant la recette de R1 (ADR-0023) | RAF |

La pièce P1 reste **non reçue** ; R1 reste bloquée par P1 à P4.

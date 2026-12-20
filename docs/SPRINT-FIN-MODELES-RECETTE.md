# Modèles d'écritures partagés par société : recette

*Branche `sprint/fin-modeles-ecritures` · 2026-12-20 · décision D130 (option B), valeurs par défaut D131 · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-MODELES-ECRITURES.md) · [DDR-0030](design/decisions/DDR-0030-modeles-ecritures.md) · lot précédent : [G-c](SPRINT-FIN-GC-RECETTE.md) (`gc-validated`)*

Les pièces qui reviennent chaque mois (loyer, abonnements, salaires, frais bancaires) se ressaisissaient de zéro. Ce lot donne à chaque société une liste de **modèles d'écritures**, tenue par le RAF et le comptable, que tous ceux qui saisissent peuvent utiliser. Un modèle **ne passe aucune écriture** : il pré-remplit un brouillon, qui suit le circuit habituel (enregistrement, validation par une autre personne).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Droit `finance.templates.manage`** (catalogue commun) | Tenir les modèles : RAF (`FIN_MANAGER`) et comptable (`FIN_ACCOUNTANT`), D130 (1a). |
| **Base** (migration `20261224000000_modeles_ecritures`) | Tables `comptabilite.modele_ecriture` et `comptabilite.ligne_modele`. Garanties : **M1** un modèle ne se supprime pas (il se désactive) et ne change pas de société ; **M2** journal, comptes et codes de taxe de la même société (clés étrangères composées) ; **M3** ligne de taxe = code et base, sans montant ; montant fixe positif ou vide ; **M4** nom unique dans la société sans tenir compte de la casse ; **M5** version augmentée d'un pas à chaque changement. |
| **API** | `GET /dossiers/:id/modeles` (modèles actifs, pour qui saisit : `finance.entry.create` ; `?inactifs=true` pour la tenue) ; `POST /dossiers/:id/modeles`, `PUT …/modeles/:modele` (avec la version lue : 409 si périmée) et `PUT …/modeles/:modele/etat` (désactiver ou réactiver), sous `finance.templates.manage`. Règles lisibles : nom unique, journal de saisie actif, au moins deux lignes, comptes actifs et non collectifs, montants entiers, ligne de taxe avec code actif et base, équilibre quand toutes les lignes sont fixes et sans taxe. Chaque changement audité (avant et après). Périmètre de la société (D124) : hors périmètre, introuvable. |
| **Copie à la création d'une société** (G-b) | Les modèles **actifs** de la société source sont copiés, avec le journal, les comptes et les codes de taxe de la nouvelle société repris par leur code ou leur numéro ; le résumé de la création annonce « N modèles d’écriture ». |
| **Écran « Modèles d’écritures »** (Paramétrage) | Liste (nom, journal, libellé, résumé des lignes, état), création et modification dans une fenêtre (une ligne par bloc : compte cherché au clavier, sens, montant fixe ou à saisir, taxe et base), désactivation et réactivation avec confirmation. |
| **« Depuis un modèle »** (écran « Écritures ») | Pour qui saisit, s'il existe des modèles actifs : choix du modèle, puis nouvelle pièce pré-remplie à la date du jour (montants fixes, taxe calculée au taux du jour, montants à saisir vides) ; annonce des points d'attention (journal fermé, taux absent, montants à saisir). |

## Valeurs par défaut appliquées (D131, à confirmer)
Voir le registre des décisions : contenu et limites, ligne de taxe à base fixe, équilibre, lecture par ceux qui saisissent, utilisation à la date du jour, remplacement du contenu à la modification, copie des seuls modèles actifs, aucun modèle de démonstration dans la pile locale.

## Tests exécutés
| Contrôle | Résultat |
|---|---|
| Domaine (`modele.spec.ts`) | 7 tests verts |
| Catalogue des droits (`packages/acces`) | verts ; titulaires de `finance.templates.manage` : comptable et RAF |
| Intégration (`modeles.integration.spec.ts`, base jetable) | tests verts : création et lecture, droits des huit rôles, 401, 403, refus, modification et 409, état, périmètre 404, garanties M1 à M5 en base, copie |
| Écran (Vitest, `modeles.test.ts`, menu) | verts |
| Mutants (`scripts/mutants/fin-modeles-ecritures.py`) | 18 / 18 tués |
| Navigateur (pile jetable, axe-core) | parcours complet vert (RAF : création, désactivation, réactivation ; saisie : « Depuis un modèle ») ; axe-core : 0 violation sur quatre vues ; captures hors dépôt |

## Hors lot
Modèles personnels (option D), répartition en pourcentage, génération automatique périodique, modèles de démonstration dans la pile.

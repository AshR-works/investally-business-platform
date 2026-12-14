# Arbitrage : exports PDF et Excel des éditions comptables (R1d)

*2026-12-14 · **décidé : option B (D112)** · exigence FIN-EDI-03 (« export de toute liste en PDF, Excel et CSV ») · lot R1d*

## Contexte
Le lot R1d livre la balance générale, le grand livre et le journal à l'écran, avec deux sorties :
- un **export CSV** pour tableur français (séparateur « ; », accents lisibles, formules neutralisées, tracé dans l'audit) ;
- une **impression par le navigateur**, qui propose aussi « Enregistrer en PDF ».

Aucune bibliothèque n'a été ajoutée. FIN-EDI-03 demande aussi le **PDF** et l'**Excel**. Le format de balance retenu par D111, celui de Sage, comporte un **report de page** : le total d'une page reporté en tête de la suivante. Une impression par le navigateur ne sait pas le calculer. Produire un vrai PDF ou un vrai fichier Excel demande une **bibliothèque à installer**, ce qui exige votre accord.

## Options
| | Option | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A** | **Statu quo** : CSV et impression du navigateur | Rien à installer ; déjà livré et testé ; le CSV s'ouvre dans Excel | PDF sans numéro de page fiable, sans report de page, mise en page selon le navigateur ; le CSV n'a ni largeur de colonne, ni format de nombre, ni totaux mis en forme ; FIN-EDI-03 n'est rempli qu'en partie | Totale |
| **B** | **PDF et Excel produits par l'API Finance** : une bibliothèque PDF (pdfkit) et une bibliothèque Excel (exceljs) | Mise en page identique pour tous ; en-tête (dossier, période, date d'édition), numéros de page, **report de page** comme Sage ; vrai classeur Excel (nombres typés, colonnes, totaux) ; même contrôle de droit et même audit que le CSV | Deux dépendances à surveiller. exceljs évolue lentement (dernière version majeure en 2023). La mise en page des PDF prend du temps (3 à 5 jours pour les trois éditions). Le fichier de l'API grossit. | Bonne : derrière un port « générateur de document », la bibliothèque se remplace sans toucher aux éditions |
| **C** | **Excel produit par l'API, PDF par le navigateur amélioré** (styles d'impression : en-tête, numéros de page) | Une seule dépendance ; Excel complet | Toujours pas de report de page ; la mise en page du PDF dépend du navigateur | Bonne |
| **D** | PDF produit par un navigateur sans interface sur le serveur (Chromium) | Rendu fidèle à l'écran | Très lourd (plus de 100 Mo), surface d'attaque, mémoire ; difficile à déployer sur le serveur Finance | Moyenne |

## Grille pondérée
Notes de 1 à 5 ; total = somme des poids × notes ; maximum 90.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Conformité à FIN-EDI-03 et au format D111 (report de page) | 5 | 2 | 5 | 4 | 4 |
| Qualité de présentation pour le RAF et l'expert-comptable | 4 | 2 | 5 | 3 | 5 |
| Sécurité et dépendances | 4 | 5 | 3 | 4 | 1 |
| Coût et délai | 3 | 5 | 2 | 4 | 1 |
| Réversibilité | 2 | 5 | 4 | 5 | 3 |
| **Total** | | **63** | **71** | **70** | **53** |

Calcul :
- A : 10 + 8 + 20 + 15 + 10 = 63
- B : 25 + 20 + 12 + 6 + 8 = 71
- C : 20 + 12 + 16 + 12 + 10 = 70
- D : 20 + 20 + 4 + 3 + 6 = 53

## Risques et dette de l'option recommandée
- **Dépendances** : deux bibliothèques de plus dans l'API Finance. Leurs versions sont figées, elles sont surveillées par l'audit des dépendances et leurs scripts d'installation sont déclarés (pnpm 12).
- **exceljs** évolue lentement. Si elle n'est plus maintenue, le port permet de la remplacer, par exemple par un classeur écrit directement (le format est du XML compressé).
- **Polices** : le PDF embarque une police libre (accents, espace fine). Elle est à choisir avec le design.
- **Délai** : un lot R1d-2 de 3 à 5 jours, après les retours du RAF sur les éditions à l'écran.

## Recommandation
**B**, en lot R1d-2. B et C sont presque à égalité, mais seul B tient le format retenu par D111 (report de page et totaux par page) : c'est ce que le RAF et l'expert-comptable attendent d'un grand livre ou d'une balance imprimés. En attendant, le CSV et l'impression du navigateur suffisent pour les essais.

## Décision attendue
« B », « C » ou « statu quo ».

Sous-décision, si B ou C : donnez-vous votre accord pour installer `pdfkit` et `exceljs` (versions figées) dans l'API Finance ?

## Décision
**B**, décidée par la Direction produit le 2026-12-14 (D112) : lot R1d-2. Installation de `pdfkit` et `exceljs` accordée le même jour (D113) ; livré au lot R1d-2 ([recette](../../SPRINT-FIN-R1D2-RECETTE.md)).

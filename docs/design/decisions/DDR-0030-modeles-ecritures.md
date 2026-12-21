# DDR-0030 — Modèles d'écritures : écran de tenue et « Depuis un modèle » dans la saisie

| | |
|---|---|
| **Statut** | Acceptée (réalisée dans l'application Finance) ; prototype à mettre à jour |
| **Date** | 2026-12-20 |
| **Version du design** | 0.4.1 (pas de changement de version : composants et jetons existants) |
| **Lié à** | D130 (option B), D114 ; valeurs par défaut D131 ; DDR-0029 (rubriques du menu) |

## Contexte
D130 donne à chaque société une liste de modèles d'écritures, tenue par le RAF et le comptable et utilisée par tous ceux qui saisissent. Il faut un écran de tenue et un point d'entrée dans la saisie, sans laisser croire qu'un modèle passe une écriture.

## Décisions
1. **Écran « Modèles d’écritures »** dans la rubrique Paramétrage du menu, pour les seuls détenteurs du droit de tenue. Un tableau : nom, journal, libellé de la pièce, résumé des lignes (« 3 lignes, dont 1 à saisir et 1 de taxe »), état (pastille « Actif » ou « Désactivé »), boutons « Modifier » et « Désactiver » ou « Réactiver ». Un texte d'aide rappelle que la pièce préparée suit le circuit habituel.
2. **Fenêtre de création et de modification**, large : nom, journal, libellé, puis une ligne par bloc (groupe nommé « Ligne N ») : compte cherché par numéro ou libellé (même champ que la saisie rapide), libellé, sens, montant (indice « à saisir » quand il est vide), taxe facultative avec sa base ; le montant d'une ligne de taxe est grisé avec l'indice « calculé ». « Ajouter une ligne » et « Retirer » (au moins deux lignes).
3. **Désactiver et réactiver** passent par une confirmation qui dit l'effet (« il ne sera plus proposé dans la saisie ») ; rien ne se supprime.
4. **Dans « Écritures »**, un bouton secondaire « Depuis un modèle », à côté de « Nouvelle pièce », pour qui saisit et seulement s'il y a des modèles actifs. Il ouvre une fenêtre qui liste les modèles (nom, journal, libellé, résumé) ; le choix ouvre la fenêtre de saisie habituelle, pré-remplie, avec une annonce : « rien n’est enregistré avant « Enregistrer le brouillon » », plus les points d'attention (montants à saisir, journal fermé, taux absent).

## Motif
Même patron que les codes de taxe (liste, détail, confirmation, aucune suppression), et réutilisation de la fenêtre de saisie : la personne ne découvre pas un deuxième formulaire de pièce et la pièce reste soumise aux mêmes contrôles.

## Accessibilité
Lignes en groupes nommés ; champ de compte au motif « combobox » ; annonces en `role="status"` ; erreurs en `role="alert"`. Audit axe-core sans violation sur la pile locale.

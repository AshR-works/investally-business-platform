# DDR-0029 — Patron d'accueil commun des plateformes séparées, accueil Finance et choix de la société dans l'en-tête

| | |
|---|---|
| **Statut** | Acceptée (réalisée dans l'application Finance) ; RH et Administration après leur préproduction ; prototype à mettre à jour |
| **Date** | 2026-12-20 |
| **Version du design** | 0.4.1 (pas de changement de version : composants et jetons existants) |
| **Lié à** | Lot G-c ; D125 (option C), D124 (G-9) ; EXD-05 (étendue aux plateformes séparées) ; CAD-H1-3 ; valeurs par défaut D129 |

## Contexte
Les quatre points d'entrée des plateformes différaient : une vraie vue d'ensemble dans le CRM, aucun accueil en RH et en Administration, un accueil technique périmé dans la Finance (liste brute des droits, feuille de route R1 à R5). La Finance tient désormais plusieurs sociétés du groupe Investally (D124) : il faut choisir la société avant de saisir ou de lire, sans risque de se tromper.

## Décisions
1. **Patron d'accueil commun** dans `packages/ui` (`components/accueil.tsx`), repris de la vue d'ensemble du CRM : en-tête (domaine, « Bonjour {prénom} », contexte), zone **« À faire »** à chiffres réels (une carte par chiffre, chacune vers sa liste), **modules en tuiles par rubrique**, **« À venir »** grisé (bordure pointillée, « Bientôt disponible »). Générique : aucun mot métier ; chaque plateforme fournit ses rubriques, ses tuiles et ses compteurs.
2. **Accueil Finance** : « Bonjour {prénom} », puis la société choisie et son exercice en cours. « À faire » : mes brouillons à terminer, pièces à valider (pour qui valide ; en orange s'il y en a), intégrité des écritures (pour qui la lit ; rouge en défaut ou sans contrôle récent, vert si conforme). Rubriques **Saisie** (Écritures), **Consultation** (Éditions), **Paramétrage** (Société et exercices, Plan de comptes, Codes de taxe, Sociétés du groupe). « À venir » : Tiers et facturation, Dépenses, Trésorerie. Aucun code d'étape (R2 à R5) ni numéro de décision à l'écran.
3. **Vue « Groupe Investally »** (portée groupe seulement) : une carte par société (tête de groupe ou rattachée, mes brouillons, pièces à valider, intégrité) avec un bouton « Ouvrir » qui choisit la société. La balance combinée viendra avec G-d.
4. **Choix de la société dans l'en-tête**, à droite du nom de la plateforme : liste « Société », absente pour qui n'a qu'une société ; « Groupe Investally » en tête pour la portée groupe. Gardé pendant la session de l'onglet.
5. **Écran d'une société en vue groupe** : il est remplacé par « Choisissez une société », avec un bouton par société, pour ne jamais lire ni saisir dans la mauvaise. L'accueil, « Mon compte » et « Sociétés du groupe » restent utilisables.
6. **Menu par rubriques** : l'accueil, puis les mêmes trois rubriques que les tuiles, titrées en petites capitales (comme les domaines du hub du CRM).
7. **En-tête** : le rôle principal seul (le premier détenu dans l'ordre RAF, contrôle, comptable…), suivi de « (+N) » s'il y en a d'autres ; la liste complète au survol et dans « Mon compte ».
8. **« Mon compte »** reçoit un bloc propre à la plateforme : la Finance y montre la liste des droits, qui quitte l'accueil.

## Motif
Harmonie réelle et durable (un seul code d'accueil), sans remuer la RH et l'Administration prêtes pour la préproduction (D125). Le choix de la société au même endroit que le sélecteur « Investally Group » de la maquette du CRM ; la garde en vue groupe évite les saisies dans la mauvaise société.

## Accessibilité
Titres hiérarchisés (h1 « Bonjour… », h2 par zone, h3 par rubrique) ; rubriques du menu en groupes nommés (`role="group"`) ; choix de la société étiqueté « Société » ; état et erreurs annoncés ; couleur jamais seule (la valeur est écrite : « En défaut », « Conforme »). Audit axe-core sans violation sur la pile locale.

# Arbitrage : modèles d'écritures de la Finance

*2026-12-20 · **décidé : option B avec les sous-décisions recommandées (D130)** · en application de D114 (ergonomie de saisie inspirée de l'application du RAF) · lots précédents : R1f-1 (saisie rapide, duplication, D123), G-c (société choisie, D129)*

## Contexte
D114 a placé les **modèles d'écritures** dans R1, avec le reste de l'ergonomie de saisie. Un modèle est une pièce type que l'on rappelle pour ne pas ressaisir les mêmes comptes chaque mois : loyer, salaires, abonnements, frais bancaires, dotations. R1f-1 a déjà livré la **duplication** d'une pièce existante, qui couvre une partie du besoin.

Le principe est décidé. Ce qui reste à trancher touche au **modèle de données** (une table nouvelle par société) et aux **droits** (qui crée et modifie les modèles) : ce sont des décisions structurantes.

### Contraintes déjà décidées
- Un modèle **ne fait que pré-remplir** un brouillon : la pièce suit le circuit habituel, sans exception. Elle est enregistrée en brouillon par la personne qui saisit et validée par **une autre personne** (G9, D128). Elle reçoit son numéro et entre dans la chaîne à la validation seulement. Une pièce validée reste intangible.
- Chaque société a sa comptabilité (D124) : un modèle appartient à **une société**, avec ses comptes, ses journaux et ses codes de taxe (clés composées, comme les journaux).
- La création d'une société copie le paramétrage d'une société du groupe (G-b, D127).
- La taxe d'une ligne prend la version en vigueur **à la date de la pièce** (D120) : un modèle ne fige pas de taux.
- Rien ne se supprime dans la Finance : on désactive (codes de taxe, comptes).
- Le dépôt est public : aucun modèle réel du RAF n'y entre ; la pile locale n'a que des modèles fictifs.

## Options

**A. Statu quo : la duplication suffit.**
On duplique une pièce passée (R1f-1).
- Avantages : rien à construire ; aucune table, aucun droit.
- Inconvénients : il faut retrouver une pièce semblable, puis effacer ses montants et ses justificatifs. Une pièce erronée se recopie. Il n'y a pas de liste des écritures types de la société. D114 n'est pas tenue.
- Impacts : aucun.
- Réversibilité : totale.

**B. Modèles partagés par société, tenus par le RAF et le comptable** (recommandée).
- **Contenu d'un modèle** :
  - un nom unique dans la société ;
  - le journal et le libellé de la pièce ;
  - des lignes avec compte, libellé, sens, et un montant **fixe** ou **à saisir** ;
  - une taxe facultative, par code et non par taux.
- **Usage** : tous ceux qui saisissent choisissent « Depuis un modèle » dans la saisie ; le formulaire se remplit ; ils complètent et enregistrent le brouillon.
- **Tenue** : la création, la modification et la désactivation sont auditées, sous un droit nouveau `finance.templates.manage` (RAF et comptable).
- Avantages : une seule liste par société, relue par ceux qui en répondent ; un modèle faux se corrige une fois pour tous ; même logique que les codes de taxe (R1e-3).
- Inconvénients : une table et ses garanties en base, un droit nouveau, un écran de tenue.
- Impacts : base (une table de modèles, une table de lignes), API, écran de saisie, catalogue des droits, copie à la création d'une société.
- Réversibilité : bonne. Des modèles personnels peuvent s'ajouter plus tard (option D) sans rien défaire.

**C. Modèles personnels seulement.**
Chacun se fait ses modèles, que lui seul voit ; aucun droit nouveau.
- Avantages : simple à expliquer ; aucun circuit de tenue.
- Inconvénients : chacun refait les siens. Un modèle faux reste invisible du RAF. À l'arrivée d'une nouvelle personne, rien n'est transmis. Ses modèles deviennent inutilisables quand elle part.
- Impacts : base, API, écran ; pas de droit.
- Réversibilité : moyenne. Passer ensuite au partage demande de choisir quels modèles personnels garder.

**D. Modèles partagés et personnels** (B + C).
- Avantages : couvre tous les usages.
- Inconvénients : deux listes dans la saisie, plus de règles (qui voit quoi, que devient un modèle personnel au départ de son auteur), plus de tests. C'est plus que ce que demande D114 pour R1.
- Impacts : ceux de B, plus la portée personnelle.
- Réversibilité : bonne, mais difficile de revenir en arrière une fois des modèles personnels créés.

## Grille pondérée
Notes de 1 à 5. Poids de 1 à 5. Maximum : 80.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Temps gagné à la saisie du RAF et du comptable | 5 | 2 | 4 | 3 | 5 |
| Contrôle interne et cohérence des écritures | 4 | 3 | 5 | 2 | 4 |
| Simplicité et délai | 3 | 5 | 3 | 4 | 2 |
| Évolutivité, réversibilité | 2 | 4 | 4 | 3 | 4 |
| Coût de tenue dans la durée | 2 | 5 | 4 | 4 | 3 |
| **Total** | | **55** | **65** | **49** | **61** |

Calculs :
- A = 10 + 12 + 15 + 8 + 10 = 55
- B = 20 + 20 + 9 + 8 + 8 = 65
- C = 15 + 8 + 12 + 6 + 8 = 49
- D = 25 + 16 + 6 + 8 + 6 = 61

## Risques et dette de l'option recommandée (B)
- **Un modèle faux** (mauvais compte) se répand sur toutes les pièces qui l'utilisent. Deux parades : la tenue est réservée à deux rôles, et chaque pièce reste relue et validée par une autre personne.
- **Un compte, un journal ou un code de taxe désactivé** après la création du modèle. Le modèle reste lisible mais signale la ligne en cause ; la pièce ne peut pas être enregistrée avec un compte inactif, comme aujourd'hui.
- **Dette** : aucun modèle personnel ; pas de répartition en pourcentage d'un total (voir la sous-décision 2) ; pas de génération automatique chaque mois (abonnements), qui relève d'un lot ultérieur si le RAF la demande.

## Recommandation
**Option B.** C'est la seule qui tient D114 sans affaiblir le contrôle interne : une liste par société, tenue par ceux qui répondent du plan, utilisée par tous ceux qui saisissent. Elle reprend la logique des codes de taxe. La grille la place en tête (65 sur 80). L'option D, deuxième, peut venir plus tard sans rien défaire.

## Sous-décisions (valeurs recommandées en premier)
1. **Tenue des modèles** :
   - (a) un droit nouveau `finance.templates.manage`, donné au RAF (`FIN_MANAGER`) et au comptable (`FIN_ACCOUNTANT`) ;
   - (b) ou le droit de saisie suffit (`finance.entry.create`, qu'a aussi la saisie).
2. **Montants** :
   - (a) fixe ou à saisir ;
   - (b) en plus, une **répartition en pourcentage** d'un total demandé au moment d'appliquer le modèle. Le pourcentage est calculé au franc, l'écart d'arrondi va sur la dernière ligne.
3. **Taxe dans le modèle** :
   - (a) oui, par code : le taux est celui en vigueur à la date de la pièce, comme dans la saisie ;
   - (b) non, la taxe s'ajoute à la main.
4. **Copie à la création d'une société** (G-b) :
   - (a) oui, les modèles actifs sont copiés avec le plan, les journaux et les codes de taxe ;
   - (b) non, chaque société crée les siens.
5. **Fin de vie** :
   - (a) un modèle se désactive et se réactive, jamais supprimé ; chaque changement est audité (ancienne et nouvelle valeur) ;
   - (b) suppression possible d'un modèle jamais utilisé.

## Décision
**Décidé le 2026-12-20 par la direction produit : « B, recommandations »** (D130), soit B avec 1a, 2a, 3a, 4a et 5a.

Question posée : « **B** » avec les sous-décisions recommandées (1a, 2a, 3a, 4a, 5a), ou une autre combinaison (« A », « C », « D », « B avec 2b »…).

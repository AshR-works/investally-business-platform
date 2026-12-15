# Arbitrage : s'inspirer de l'application comptable du RAF

*2026-12-15 · **décidé : option B, et plan de comptes enrichi (D114)** · demande du responsable des affaires financières (RAF)*

## Contexte
Le RAF a transmis une application comptable de société de bourse (SYSCOHADA révisé, règles de la COSUMAF) et demande que la plateforme Finance s'en inspire. Le fichier est un document tiers : il reste **hors du dépôt**, qui est public. Il a été lu, pas exécuté.

Il s'agit d'une page web unique, dont les données restent dans le navigateur d'un poste. Elle couvre :
- la saisie, avec des raccourcis de productivité ;
- la consultation : journal, grand livre, balance, lettrage, rapprochement bancaire, TVA ;
- les états : bilan, compte de résultat, contrôle prudentiel, rapports COSUMAF ;
- les réglages : plan de comptes, période verrouillée, import d'écritures, clôture avec à-nouveaux.

Elle n'a ni comptes d'utilisateur, ni droits, ni journal d'audit. Ses écritures restent modifiables et supprimables.

Investally travaille comme si l'agrément COSUMAF était acquis (réponse du 2026-12-07, [référentiel réglementaire](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md)).

## Comparaison avec la Finance

| Domaine | Application du RAF | Finance au 2026-12-15 | Plan avant cet arbitrage |
|---|---|---|---|
| Contrôle interne | aucun | droits par rôle, séparation saisie et validation, pièce validée intangible, numéros sans trou, chaîne contrôlée chaque nuit | en place |
| Saisie rapide : compte cherché par numéro ou libellé, calculs et abréviations dans les montants, solde automatique, raccourcis clavier, libellé reporté, modèles d'écritures, duplication | oui | liste de comptes, bouton d'équilibrage, contrepassation | rien |
| Assistant TVA | oui | non | avec les codes de taxe (R1) |
| Tableau de bord : indicateurs, points d'attention, échéances | oui | accueil sans chiffres | rien |
| Balance regroupée ou par classe, comptes sans mouvement, grand livre par racine | oui | balance, grand livre, journal, exports | rien |
| Lettrage, rapprochement, déclaration de TVA | oui | non | R2, R4 |
| Bilan, compte de résultat, clôture | oui | non | V2 (D96) |
| Comptes de société de bourse (fonds des clients, compte cantonné, titres en classe 9) | oui | non | rien |
| Contrôle prudentiel et rapports COSUMAF | oui | non | rien |

## Options
- **A. Statu quo** : on garde R1 à R5 ; l'application sert de référence.
- **B. Deux temps.**
  - Tout de suite, dans R1 : l'ergonomie de saisie, les compléments de balance et de grand livre, puis un tableau de bord.
  - Ensuite, un lot « Société de bourse » : comptes des clients, contrôle prudentiel, calendrier des rapports COSUMAF ; bilan et compte de résultat avancés si le RAF le demande.
- **C. Tout recaler sur l'application du RAF** : états, prudentiel, lettrage et TVA passent avant les dépenses (R3).
- **D. Utiliser l'application du RAF en attendant la Finance** : données sur un seul poste, sans audit ni validation par l'expert-comptable.

## Grille pondérée
Notes de 1 à 5 ; total = somme des poids × notes ; maximum 90.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Valeur pour le RAF | 5 | 2 | 4 | 5 | 4 |
| Contrôle interne et sécurité | 5 | 5 | 5 | 4 | 1 |
| Délai et effort | 3 | 5 | 4 | 2 | 5 |
| Cohérence avec le plan validé et les pièces du RAF | 3 | 5 | 4 | 2 | 1 |
| Réversibilité | 2 | 5 | 4 | 3 | 4 |
| **Total** | | **75** | **77** | **63** | **51** |

## Risques et dette de l'option B
- R1 s'allonge de quelques lots.
- Les calculs dans les montants doivent être interprétés par un analyseur sûr (quatre opérations, pourcentage, « k » et « m »), jamais par l'exécution de code.
- Les seuils prudentiels de l'application du RAF citent des articles du Règlement général de la COSUMAF ; l'application signale elle-même que certains textes n'ont pas pu être consultés. Ils sont à confirmer par le RCCI et le commissaire aux comptes avant tout calcul.

## Plan de comptes
Le plan de la V1 (D110, D111) et le plan de base de l'application du RAF sont **identiques** : 210 comptes, aucun libellé différent. L'application en ajoute **58**, propres à une société de bourse :
- capital libéré et provisions pour risques de marché ;
- participations obligatoires (BVMAC, Dépositaire central) et dépôts de garantie ;
- fonds de la clientèle séparés et comptes de règlement-livraison ;
- comptes bancaires distincts : propre, cantonné de la clientèle, centralisateur des souscriptions, règlement ;
- portefeuille propre de titres ;
- charges et produits par activité : commissions, redevances COSUMAF ;
- comptabilité des titres en classe 9.

Ils sont ajoutés à notre plan, au format à six chiffres (numéro complété par des zéros).

**Un seul conflit, réglé en gardant notre sens.** Le compte 447100 porte déjà l'AIR retenu à la source (codes de taxe provisoires et journaux, D111), alors que l'application du RAF y place la redevance COSUMAF. La redevance est placée en **447500**, numéro à confirmer par le RAF.

Le plan reste **hors du dépôt** (D109). L'import ajoute les comptes et ne supprime rien. Essai sur une pile jetable qui avait déjà le plan de la V1 : 58 comptes créés, aucun compte existant modifié.

## Décision (D114)
**Option B**, et **notre plan enrichi des comptes de société de bourse** de l'application du RAF.

Questions au RAF :
1. Confirmer le numéro 447500 pour la redevance COSUMAF.
2. Indiquer les seuils prudentiels qu'il a vérifiés dans les textes.
3. Dire s'il veut le bilan et le compte de résultat avant la V2.

## Réponses du 2026-12-15 (D115)
1. Redevance COSUMAF en 447500 : retenue par défaut.
2. Seuils prudentiels : à confirmer par le RAF ou le RCCI, avant le lot « Société de bourse ».
3. Bilan et compte de résultat : **oui**, en V1, à une date et sans clôture.

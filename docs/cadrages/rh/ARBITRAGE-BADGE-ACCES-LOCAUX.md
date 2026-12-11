# Arbitrage : badge de traçage des entrées et sorties des locaux (BAD-1)

**Date** : 2026-11-05 · **Demandeur** : DevOps Investally (Henri Bebey) · **Décision** : **option B**, par la direction produit, le 2026-11-05 · **Méthode** : [METHODE-D-ARBITRAGE.md](../../METHODE-D-ARBITRAGE.md)

> **Périmètre** : ce système est **physique et indépendant de la plateforme** (lecteurs, badges, logiciel d'historique). Il ne modifie ni le code ni l'architecture de la plateforme ; aucun ADR n'est ouvert à ce stade. Un ADR sera ouvert si l'historique des présences est un jour relié à la plateforme (voir « Dette »).

## Contexte
Tracer qui entre et sort des locaux d'Investally, en prévision de la croissance (≈ 10 employés aujourd'hui, décision n° 17). **Finalité retenue : attester la présence des employés dans les locaux**, dans leur intérêt comme dans celui de l'entreprise.

## Options
| | Description | Réversibilité |
|---|---|---|
| **A. Statu quo** | Registre papier ou accueil, pas de traçage systématique | Totale |
| **B. Pointage par badge** | Badges RFID/NFC, lecteurs « entrée » et « sortie », historique ; portes non verrouillées | Bonne |
| **C. Contrôle d'accès complet** | Lecteurs + serrures ou portillons, droits par zone | Moyenne |
| **D. Badge virtuel** | QR code ou NFC sur téléphone, sans matériel dédié | Bonne |

## Grille pondérée (maximum 90)
| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Fiabilité de la traçabilité | 5 | 1 | 4 | 5 | 3 |
| Coût et délai | 4 | 5 | 3 | 1 | 4 |
| Conformité données personnelles | 4 | 5 | 3 | 3 | 2 |
| Évolutivité | 3 | 1 | 4 | 5 | 3 |
| Charge d'exploitation | 2 | 5 | 3 | 2 | 4 |
| **Total** | | **58** | **62** | **60** | **56** |

Écarts faibles : les notes sont des hypothèses, à réviser avec le nombre de portes et le devis.

## Décision
**B, avec matériel compatible C** (même badge, mêmes lecteurs, ajout de serrures possible plus tard). Décidée le 2026-11-05 par la direction produit, motif : *le badge atteste la présence de l'employé, il a donc intérêt à badger*.

## Conséquences de la finalité « attestation de présence »
- L'employé doit pouvoir **consulter son propre historique** : c'est ce qui rend le badge utile pour lui.
- L'intérêt de badger à l'entrée est acquis ; celui de badger **à la sortie** l'est moins. Règle proposée : une sortie non badgée est **signalée et régularisée par la RH avec justification**, jamais corrigée en silence.
- Une même donnée sert à attester et à contrôler. Elle relève donc du même point de vigilance que D14 : **validation juridique et RH** avant la mise en service (voir D11).

## Risques et dette
- **Contournement** (passage sans badger, badge prêté) : règle d'usage écrite, révocation rapide d'un badge perdu.
- **Données personnelles** : finalité, durée de conservation, droit d'accès, information écrite des salariés. Durée de conservation proposée : **12 mois**, à valider.
- **Dépendance au fabricant** : exiger un export des données et une API.
- **Dette** : si l'historique est relié à la plateforme (module RH, rapports), il faudra un port d'import et un ADR.

## Valeurs par défaut appliquées (à confirmer)
| Réf. | Point | Valeur par défaut |
|---|---|---|
| BAD-2 | Population | **Employés d'Investally seulement** ; visiteurs et apprenants Investudy hors périmètre de la première version |
| BAD-3 | Sites et portes | **Renseigné le 2026-11-05** : **2 portes**, une par étage, donnant sur l'extérieur (palier). **Décidé le 2026-11-05 : 4 lecteurs** (un « entrée » et un « sortie » par porte), sens certain ; variante à 2 lecteurs écartée. Reste à vérifier : ces deux portes sont-elles les seuls accès, et le palier est-il partagé avec d'autres occupants ? |
| BAD-7 | Caméras de surveillance | **Existantes, réservées aux incidents** (2026-11-05). Les images ne servent pas à vérifier la présence au quotidien ; leur croisement avec l'historique des badges n'est permis qu'en cas d'incident. Durée de conservation des images et information du personnel à valider avec le juridique (même passage que BAD-6) |
| BAD-4 | Qui lit l'historique | L'employé lit le sien ; la RH et la Direction lisent tout, chaque lecture étant tracée |
| BAD-5 | Conservation | 12 mois, puis suppression ou anonymisation |
| BAD-6 | Validation juridique et RH | Obligatoire avant mise en service |

## Récupération des données (proposé le 2026-11-05, à décider)
Chaîne : lecteurs → boîtier de contrôle → logiciel d'historique → consultation et export.
- **Exigences au fournisseur** : lecteurs qui **mémorisent les passages en cas de coupure** de réseau ou de courant ; consultation par interface web ; **export CSV/Excel** ; **API ou export planifié** documenté ; données exportables si l'on change de fournisseur.
- **Première version** : consultation dans le logiciel du fabricant et export mensuel pour la RH. Aucun lien avec la plateforme.
- **Hébergement du logiciel** : local (poste ou petit serveur à maintenir) ou chez le fabricant (données hors des locaux). À trancher avec le juridique (BAD-6).
- **Plus tard** : import de l'historique dans la plateforme par un port dédié, avec ADR.

## Prochaine étape
Cahier des charges (4 lecteurs, logiciel d'historique, exigences de données, critères de choix du fournisseur) après confirmation de BAD-2 (population) et des deux points restants de BAD-3.

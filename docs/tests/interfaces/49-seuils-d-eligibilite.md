# Fiche de test — Seuils d'éligibilité

| | |
|---|---|
| **Route** | `/training/thresholds` |
| **Livrée par** | S5.3b (D75, D31, [ADR-0017](../../adr/0017-evaluations-et-seuils-d-eligibilite.md)) |
| **Accès** | Écran réservé à qui détient `training.evaluation.manage` **en portée Tous** : Responsable Investudy et Super administrateur. Menu Investudy › Seuils d'éligibilité. |
| **Droits** | **Lire** les seuils (API `GET /training/thresholds`) : `training.evaluation.read` (Responsable Investudy, Direction, Super administrateur). **Modifier** (`PUT`) : `training.evaluation.manage` seulement, avec verrou optimiste ; chaque changement est audité. La Direction lit par l'API mais l'écran lui affiche le message de restriction. |
| **Rôles de test** | inv, sa, dir, cc |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; seuils à leurs valeurs de départ (80 % de présence, 10 sur 20, « à confirmer »). Pour vérifier l'effet : une session avec un inscrit confirmé évalué (voir [fiche 23](23-fiche-session.md)).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir** | Responsable Investudy : Investudy › Seuils d'éligibilité. | En-tête « Seuils d'éligibilité » et description (jamais de délivrance automatique ; valeurs de départ à confirmer ; changements audités) ; deux champs préremplis « Taux de présence minimal (%) » et « Note minimale pour un certificat (sur 20) » ; rappel de la règle (aucune suggestion / attestation / certificat) ; bouton « Enregistrer les seuils ». | ☐ | |
| 2 | **Enregistrer** | Saisir 75 et 12,5 ; « Enregistrer les seuils ». | Message « Les seuils sont enregistrés. » ; les champs gardent 75 et 12.5. La virgule est acceptée. | ☐ | |
| 3 | **Valeurs hors bornes** | Saisir 101 (ou vide) et 21 (ou 12,345) ; enregistrer. | Rien n'est envoyé ; messages « Indiquez un taux entre 0 et 100 (deux décimales au plus). » et « Indiquez une note entre 0 et 20 (deux décimales au plus). » sous les champs. | ☐ | |
| 4 | **Version périmée** | Ouvrir la page dans deux onglets ; enregistrer dans le premier, puis dans le second. | Le second est refusé : « Les seuils d'éligibilité ont été modifiés par un autre utilisateur : rechargez-les » (409) ; la page affiche l'erreur à la place du formulaire. | ☐ | |
| 5 | **Effet sur la suggestion** | Relever un inscrit juste au-dessus des seuils ; relever le seuil de note au-dessus de sa note ; rouvrir la fiche de session. | La suggestion passe de « certificat » à « attestation » (présence seule atteinte) ; rien n'est délivré. | ☐ | |
| 6 | **Trace d'audit** | Après un enregistrement, consulter le journal d'audit (Super administrateur). | Une ligne « TrainingThresholds » avec l'avant et l'après. | ☐ | |
| 7 | **Direction** | Se connecter en Direction ; ouvrir `/training/thresholds`. | Pas d'entrée de menu ; message « Les seuils de certificat et d'attestation sont réservés au responsable Investudy et au Super administrateur. » | ☐ | |
| 8 | **Autre rôle** | Se connecter en chargé de compte ; ouvrir l'adresse. | Même message de restriction ; l'API refuse la lecture et la modification (403). | ☐ | |
| 9 | **Bouton occupé** | Cliquer deux fois vite sur « Enregistrer les seuils ». | Le bouton est désactivé pendant l'envoi ; un seul enregistrement. | ☐ | |

## Accessibilité
- ☐ Clavier seul : deux champs puis le bouton, dans l'ordre ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ Chaque champ a un libellé relié ; un champ non conforme porte un message écrit relié (`aria-describedby`), pas la couleur seule.
- ☐ Message de succès annoncé (`role=status`) ; erreur annoncée (`role=alert`) ; « Chargement… » annoncé (`aria-live`).
- ☐ Les champs ouvrent le pavé décimal sur mobile (`inputMode="decimal"`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `sessions-http.integration` (« seuils d'éligibilité (S5.3b, D31) : calcul et suggestion… », « garanties de la base (une seule ligne) », droits de lecture et de gestion distincts), `evaluation-use-cases.spec` (verrou optimiste), `evaluation.spec`, `roles.spec` (action « gérer les seuils » au catalogue)
- Web : `n1-navigation` (module « training-thresholds » rangé sous Investudy) ; aucun test dédié à la page
- Mutants : S5.3b, 35 tués sur 36, survivant `R3` expliqué (double vérification du droit) ; Newman : parcours 90.7 (lecture des seuils de départ)
- Audit navigateur : non rejoué

## Limites connues
- Valeurs de départ (80 %, 10/20) « à confirmer » par la Direction produit (D31).
- Après un conflit de version, l'écran n'affiche plus que l'erreur : il faut recharger la page pour retrouver le formulaire.
- La Direction, qui lit les seuils par l'API, ne les voit pas à l'écran (l'écran exige la gestion) : comportement voulu ou non, **à confirmer**.
- L'effet d'un changement de seuils sur une session déjà clôturée ou sur une délivrance existante n'est pas décrit dans la recette : **à confirmer**.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Seuils d'éligibilité (Responsable Investudy)](../../accessibilite/s53b-captures/seuils-d-eligibilite.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

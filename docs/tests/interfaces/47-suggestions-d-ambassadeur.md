# Fiche de test — Suggestions d'ambassadeur

| | |
|---|---|
| **Route** | `/ambassadors/suggestions` |
| **Livrée par** | S5.3c (CU-I-62, D77, [ADR-0018](../../adr/0018-certifications-et-suggestion-d-ambassadeur.md)) |
| **Accès** | Utilisateur avec `bd.ambassador.read` : chargé de compte (suggestions des entreprises dont il est responsable), Responsable commercial, Direction, Responsable Investudy et Super administrateur (toutes). Menu CRM › Suggestions d'ambassadeur. |
| **Droits** | **Créer un ambassadeur** depuis une suggestion : `bd.ambassador.create` (chargé de compte, Responsable commercial, Super administrateur). Direction et Responsable Investudy lisent sans créer. **Aucune donnée de certification** n'est affichée (S8) : le chargé de compte ne lit pas les certifications. |
| **Rôles de test** | cc, rc, inv, dir, sup |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; le jeu ne contient **aucune session clôturée** : clôturer une session et délivrer un certificat ou une attestation à un apprenant **d'une entreprise** (voir [fiche 23](23-fiche-session.md)), et à un étudiant sans entreprise pour le contre-exemple.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Liste vide** | Avant toute délivrance, ouvrir la page. | En-tête « Suggestions d'ambassadeur » et sa description ; « Aucune suggestion pour le moment. » | ☐ | |
| 2 | **Suggestion créée par la délivrance** | Délivrer un certificat à un apprenant d'entreprise ; rouvrir la page. | Une ligne : nom de l'apprenant, entreprise (lien vers sa fiche), « suggéré le <date> » ; plus récentes d'abord. | ☐ | |
| 3 | **Jamais pour un étudiant ou un particulier** | Délivrer à un apprenant sans entreprise. | Aucune nouvelle suggestion. | ☐ | |
| 4 | **Aucune donnée de certification** | Lire une ligne. | Ni type (certificat ou attestation), ni référence `CERT-…`, ni note, ni présence. | ☐ | |
| 5 | **Créer un ambassadeur** | Responsable commercial : « Créer un ambassadeur ». | Fenêtre « Nouvel ambassadeur » préremplie : origine Apprenant, entreprise de la suggestion, prénom (premier mot du nom) et nom, date de nomination du jour ; rien n'est créé avant « Enregistrer ». | ☐ | |
| 6 | **Enregistrer** | Compléter si besoin (e-mail…), « Enregistrer ». | L'ambassadeur apparaît dans `/ambassadors` ; la liste des suggestions est rechargée. | ☐ | |
| 7 | **Portée du chargé de compte** | Se connecter en chargé de compte responsable de l'entreprise, puis en chargé de compte d'une autre équipe. | Le premier voit la suggestion et le bouton ; le second ne la voit pas. | ☐ | |
| 8 | **Lecture sans création** | Se connecter en Responsable Investudy, puis en Direction. | Toutes les suggestions visibles ; aucun bouton « Créer un ambassadeur ». | ☐ | |
| 9 | **Sans accès** | Se connecter en Support. | Pas d'entrée de menu ; « Votre profil n'a pas accès aux suggestions d'ambassadeur. » ; l'API répond 403. | ☐ | |

## Accessibilité
- ☐ Clavier seul : liens d'entreprise, boutons et fenêtre atteignables ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ « Chargement… » annoncé (`aria-live`), erreur annoncée (`role=alert`).
- ☐ Chaque bouton « Créer un ambassadeur » est identifiable hors contexte (nom de l'apprenant) : **à confirmer**, le libellé est identique sur chaque ligne.
- ☐ Fenêtre « Nouvel ambassadeur » : focus entrant, Échap ferme, retour du focus ; erreurs de saisie reliées aux champs.
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `sessions-http.integration` (« suggestions d'ambassadeur (CU-I-62, S8) : lecture scindée des droits sur les certifications »), `certification-use-cases.spec`, `certification.spec`, `roles.spec`
- Web : `n1-navigation` (module « ambassador-suggestions » rangé dans le domaine CRM) ; aucun test dédié à la page
- Mutants : S5.3c, 31 tués sur 31 (dont `G5`, clé de l'inscription d'une suggestion) ; Newman : parcours 90.8 (lecture des suggestions ; aucune suggestion créée, l'apprenant du parcours étant sans entreprise)
- Audit navigateur : non rejoué

## Limites connues
- Une suggestion reste-t-elle listée après la création de l'ambassadeur ? Le code recharge la liste sans marquer la suggestion : **à confirmer** (pas de lien de consommation visible dans le code de la page).
- Prénom et nom sont découpés au premier espace : un prénom composé séparé par une espace est mal réparti (à corriger dans la fenêtre avant d'enregistrer).
- Le message de refus côté API pour un chargé de compte sans aucune entreprise est « Vous n'avez pas le droit de voir les suggestions d'ambassadeur » : cas limite non rejoué à l'écran.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Suggestions d'ambassadeur (Responsable commercial)](../../accessibilite/s53c-captures/suggestions-d-ambassadeur.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

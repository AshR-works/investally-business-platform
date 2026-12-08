# Fiche de test — Fiche d'un agrément

| | |
|---|---|
| **Route** | `/approvals/[id]` |
| **Livrée par** | N4 |
| **Accès** | Utilisateur avec `bd.approval.read` : chargé de compte (les siens), Responsable commercial (son équipe), Direction, Finance et Super administrateur (tous). On y arrive par le titre d'un agrément (liste Agréments, fiche entreprise). |
| **Droits** | Fiche en **lecture seule** : le cycle (déclarer reçu, honorer, déclarer expiré, annuler) se pilote depuis la [liste des agréments](44-agrements.md). L'opportunité n'est un lien qu'avec `bd.opportunity.read` (sinon texte simple, par exemple pour la Finance) ; « Inscriptions aux sessions » n'apparaît qu'avec `training.enrollment.read`. |
| **Rôles de test** | cc, cc (autre équipe), rc, fin, dir |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; un agrément « Reçu », un « Demandé » avec payeur tiers, un « Annulé » ou « Expiré » avec motif, un dont la validité est dépassée ; un second chargé de compte d'une autre équipe.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis la liste** | Agréments : cliquer le titre d'un agrément. | Surtitre « Business Development · Agrément », titre = le titre de l'opportunité, phrase « Promesse de paiement signée par le client… » ; lien « ← Tous les agréments ». | ☐ | |
| 2 | **Faits** | Lire la grille d'un agrément reçu. | État (pastille), Entreprise (lien), Opportunité, Couvre (montant et/ou places), Payeur (« Le client » ou « Nom (Type) »), Reçu le, Valide jusqu'au (« — » si absente), Créé le. | ☐ | |
| 3 | **Demandé** | Ouvrir un agrément « Demandé » avec payeur tiers. | « Reçu le » vaut « — » ; payeur « Nom (Employeur / Organisme / Bailleur) ». | ☐ | |
| 4 | **Clôturé** | Ouvrir un agrément annulé ou expiré. | En plus : « Clôturé le » et « Motif ». | ☐ | |
| 5 | **Validité dépassée** | Ouvrir un agrément reçu dont la fin de validité est passée. | Pastille « Validité dépassée » à côté de l'état. | ☐ | |
| 6 | **Liens** | Cliquer l'entreprise, l'opportunité, « Autres agréments de … ». | Fiche entreprise ; fiche opportunité ; liste des agréments filtrée sur l'entreprise (`?companyId=`). | ☐ | |
| 7 | **Finance** | Se connecter en Finance ; ouvrir un agrément. | Fiche lisible ; l'opportunité est affichée en texte, sans lien ; « Inscriptions aux sessions » proposé (lecture des inscriptions). | ☐ | |
| 8 | **Inscriptions** | Cliquer « Inscriptions aux sessions ». | La liste générale des inscriptions s'ouvre (non filtrée sur l'agrément). | ☐ | |
| 9 | **Aucune action** | Parcourir la fiche. | Aucun bouton de cycle ni d'enregistrement. | ☐ | |
| 10 | **Hors portée** | En chargé de compte d'une autre équipe, coller l'adresse. | « Fiche introuvable » avec le message du serveur (même réponse qu'un identifiant inexistant) et « ← Tous les agréments ». | ☐ | |

## Accessibilité
- ☐ Clavier seul : liens atteignables ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ Faits en liste de définitions ; état et « Validité dépassée » dits en texte.
- ☐ Navigation nommée « Autour de <entreprise> » ; les liens disent où ils mènent.
- ☐ Chargement annoncé (`role=status`), introuvable annoncé (`role=alert`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `approvals-http.integration` (lecture, portée : le collègue reçoit « introuvable »), `approval-use-cases.spec`, `idor-contract.integration`
- Web : `n3-sheets` (« sa fiche suit la coque commune » ; la fiche entreprise renvoie vers la fiche de chaque agrément)
- Mutants : non lancés pour N4 ; audit navigateur : non rejoué (recette N)

## Limites connues
- Pas de lien vers les inscriptions qui consomment l'agrément : la liste des inscriptions n'a pas de filtre par agrément (réserve de la recette N).
- Le document signé ne se consulte pas depuis la fiche : passer par le menu de ligne de la liste ou par la fiche entreprise.
- Fiche en lecture seule (D53).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'un agrément (Responsable commercial)](../../accessibilite/n-captures/fiche-agrement.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

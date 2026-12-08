# Fiche de test — Fiche d'un contact

| | |
|---|---|
| **Route** | `/contacts/[id]` |
| **Livrée par** | N3 (fiches dédiées, D53) |
| **Accès** | Utilisateur avec `bd.contact.read` : chargé de compte (contacts de ses entreprises), Responsable commercial (son équipe), Direction, Responsable Investudy, Support et Super administrateur (tous). Pas d'entrée de menu : on y arrive par le nom d'un contact (liste Contacts, fiche entreprise). |
| **Droits** | Fiche en **lecture seule** : aucune modification ici (elle se fait depuis la liste des contacts ou la fiche de l'entreprise). Les liens « autour de l'entreprise » n'apparaissent que si le profil lit la liste visée (`bd.offer.read`, `bd.opportunity.read`, `bd.appointment.read`, `bd.contact.read`). |
| **Rôles de test** | cc, cc (autre équipe), rc, dir, sup |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; un contact d'une entreprise du chargé de compte (`compte1@…`) ; un second chargé de compte d'une autre équipe pour le refus.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis la liste** | Contacts : cliquer le nom d'un contact. | La fiche s'ouvre : surtitre « Business Development · Contact », titre « Prénom Nom », phrase « Interlocuteur d'une entreprise. Modifiez-le depuis la liste des contacts ou la fiche de son entreprise. » | ☐ | |
| 2 | **Faits affichés** | Lire la grille. | Fonction (pastille), Entreprise (lien), E-mail (lien de messagerie), Téléphone (« — » s'il manque), Créé le. | ☐ | |
| 3 | **Lien vers l'entreprise** | Cliquer le nom de l'entreprise. | La fiche de l'entreprise s'ouvre. | ☐ | |
| 4 | **Retour à la liste** | Cliquer « ← Tous les contacts ». | Retour à `/contacts`. | ☐ | |
| 5 | **Listes de l'entreprise** | En chargé de compte, cliquer tour à tour « Offres de … », « Opportunités de … », « Agenda de … », « Autres contacts de … ». | Chaque liste s'ouvre **déjà filtrée** sur l'entreprise (`?companyId=` dans l'adresse, bandeau de contexte, D52). | ☐ | |
| 6 | **Liens selon les droits** | Se connecter en Support ; ouvrir la fiche d'un contact. | Seul « Autres contacts de … » est proposé (le Support ne lit ni offres, ni opportunités, ni agenda). | ☐ | |
| 7 | **Aucune modification** | Parcourir la fiche. | Aucun bouton de modification ni de suppression. | ☐ | |
| 8 | **Hors portée** | En chargé de compte d'une autre équipe, coller l'adresse de la fiche. | « Fiche introuvable » avec le message du serveur (même réponse qu'un identifiant inexistant, anti-IDOR) et le lien « ← Tous les contacts ». | ☐ | |
| 9 | **Identifiant mal écrit** | Ouvrir `/contacts/abc`. | « Fiche introuvable » avec le message d'erreur du serveur (identifiant refusé). | ☐ | |
| 10 | **Portée large** | Se connecter en Direction puis en Responsable commercial. | Direction : fiche de n'importe quel contact ; Responsable commercial : contacts des entreprises de son équipe. | ☐ | |

## Accessibilité
- ☐ Clavier seul : tous les liens de la fiche sont atteignables dans un ordre logique ; focus toujours visible.
- ☐ Un seul titre de niveau 1 (le nom du contact).
- ☐ Les faits sont une liste de définitions (`dl`, `dt`, `dd`) : chaque valeur est annoncée avec son libellé.
- ☐ Le lien d'entreprise dit où il mène (nom accessible du composant `EntityLink`).
- ☐ Le bloc de liens est une navigation nommée « Autour de <entreprise> ».
- ☐ « Chargement de la fiche de le contact… » est annoncé (`role=status`) ; l'erreur « introuvable » aussi (`role=alert`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `contacts-http.integration` (portée : un autre chargé de compte reçoit 404 ; le Support lit sans créer), `contact-use-cases.spec`, `idor-contract.integration`
- Web : `n3-sheets` (adresses des fiches, coque commune en lecture seule, introuvable en alerte, liens filtrés par entreprise), `n2-context` (filtre d'entreprise porté par l'adresse)
- Mutants : non lancés pour N3 ; audit navigateur : non rejoué (recette N)

## Limites connues
- Fiche en lecture seule par décision (D53) : la modification passe par la liste ou la fiche entreprise.
- Le message de chargement est construit à partir d'un article (« de le contact ») : formulation à confirmer à l'écoute.
- Pour un profil sans `bd.contact.read`, la page n'a pas de garde côté interface : elle affiche « Fiche introuvable » avec le refus du serveur (texte exact à confirmer).
- Recette N : écran **non vu** dans un navigateur au moment de la livraison (D160) ; seule la capture du 2026-12-08 l'atteste.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'un contact (Responsable commercial)](../../accessibilite/n-captures/fiche-contact.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

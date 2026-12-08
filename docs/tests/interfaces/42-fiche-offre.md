# Fiche de test — Fiche d'une offre

| | |
|---|---|
| **Route** | `/offers/[id]` |
| **Livrée par** | N3 (fiche), N5b (clonage), export selon la charte graphique (commit `66a4a69`) |
| **Accès** | Utilisateur avec `bd.offer.read` : chargé de compte (ses offres), Responsable commercial (son équipe), Direction et Super administrateur (toutes). Pas d'entrée de menu : on y arrive par la référence d'une offre (liste Offres, fiche entreprise) ou après un clonage. |
| **Droits** | **Exporter l'offre** : quiconque voit l'offre (`bd.offer.read`), export tracé dans l'audit. **Cloner en nouveau brouillon** : `bd.offer.create` (chargé de compte, Responsable commercial, Super administrateur), pour tout état de l'offre ; la Direction ne clone pas. **Relances de l'offre** : affichées avec `bd.followup.read`. Le cycle de vie de l'offre (dépôt, acceptation…) reste dans la liste. |
| **Rôles de test** | cc, cc (autre équipe), rc, dir |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; une offre déposée avec au moins une relance ; une offre retirée (motif) si possible ; un second chargé de compte d'une autre équipe. Navigateur autorisant les fenêtres surgissantes pour l'export.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis la liste** | Offres : cliquer la référence d'une offre. | Surtitre « Business Development · Offre », titre = la référence (OFF-AAAA-NNNN), description = l'objet de l'offre ; lien « ← Toutes les offres ». | ☐ | |
| 2 | **Faits affichés** | Lire la grille. | État (pastille), Entreprise (lien), Montant, Déposée le, Décision le, Créée le ; « Motif du retrait » et « Note » seulement s'ils existent ; dates absentes : « — ». | ☐ | |
| 3 | **Relances de l'offre** | Sur une offre avec relances. | Bloc « Relances de l'offre » : date, pastille (« À faire », « Terminée », « Annulée » ou « En retard »), note ; lien « Ouvrir dans les relances » vers `/followups?offerId=…` ; sans relance : « Aucune relance pour cette offre. » | ☐ | |
| 4 | **Exporter l'offre** | Cliquer « Exporter l'offre ». | Une nouvelle fenêtre affiche le document de la charte (titre OFFRE, numéro, tableau, total, cadre « Bon pour accord », pied de page légal), puis la boîte d'impression s'ouvre (« Enregistrer au format PDF ») ; aucune TVA ni TTC. | ☐ | |
| 5 | **Export tracé** | Après l'export, consulter le journal d'audit (Super administrateur). | Une ligne « Export » sur l'offre : auteur, session, adresse ; le contenu du document n'y est pas recopié. | ☐ | |
| 6 | **Fenêtre bloquée** | Bloquer les fenêtres surgissantes ; cliquer « Exporter l'offre ». | Message annoncé : « Le navigateur a bloqué la nouvelle fenêtre : autorisez les fenêtres pour ce site, puis recommencez. » | ☐ | |
| 7 | **Cloner** | Chargé de compte, sur une offre déposée : « Cloner en nouveau brouillon ». | Fenêtre « Cloner l'offre » : explique qu'un **brouillon** sera créé pour la même entreprise (même objet, montant, note ; ni état, ni dates, ni décharge, ni relances) et que l'original ne change pas ; boutons « Retour » et « Créer le brouillon ». | ☐ | |
| 8 | **Arrivée sur le brouillon** | « Créer le brouillon ». | La fiche du nouveau brouillon s'ouvre : nouvelle référence, état « Brouillon », même entreprise ; l'offre d'origine est inchangée. | ☐ | |
| 9 | **Pas de clonage sans droit** | Se connecter en Direction ; ouvrir une offre. | « Exporter l'offre » présent, « Cloner en nouveau brouillon » absent. | ☐ | |
| 10 | **Listes de l'entreprise** | Cliquer « Contacts de … », « Opportunités de … », « Autres offres de … ». | Listes filtrées sur l'entreprise (`?companyId=`, D52). | ☐ | |
| 11 | **Hors portée** | En chargé de compte d'une autre équipe, coller l'adresse de la fiche. | « Fiche introuvable » avec le message du serveur ; l'export et le clonage de cette offre répondent aussi « introuvable » (404). | ☐ | |

## Accessibilité
- ☐ Clavier seul : boutons d'action, liens et fenêtre de clonage atteignables ; focus visible.
- ☐ Un seul titre de niveau 1 (la référence) ; « Relances de l'offre » en niveau 2.
- ☐ Fenêtre « Cloner l'offre » : le focus entre dans la fenêtre, Échap la ferme, le focus revient au bouton d'origine.
- ☐ L'erreur d'export et l'erreur de clonage sont annoncées (`role=alert`) ; « Chargement… » des relances annoncé (`role=status`).
- ☐ Les pastilles d'état disent leur état en texte, pas seulement par la couleur.
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `offers-http.integration` (portée et droits ; « N5 clonage : nouveau brouillon, nouvelle référence, original intact ; hors portée = 404 ; sans droit de création refusé »), `offer-use-cases.spec`, `offer.spec`, `export-offer-sheet.spec` (formalisme de la charte, aucune taxe, échappement, aucune ressource externe, export tracé), `idor-contract.integration` (sondes `POST /offers/:id/clone` et export)
- Web : `n3-sheets` (relances appelées seulement avec le droit, liens filtrés), `n5-ambassadors` (bloc « N5 : clonage d'offre » : proposé avec le droit de créer, appel de `POST /offers/:id/clone`, ouverture du brouillon), `exports-charte` (« Exporter l'offre » via la route d'export tracée, erreur annoncée)
- Mutants : non lancés pour N5b ; audit navigateur : non rejoué (recette N)

## Limites connues
- Clonage vers la **même entreprise** seulement (réserve de la recette N).
- Fiche en lecture seule (D53) : le cycle de vie se pilote depuis la liste des offres.
- Le jeu de démonstration ne contient aucun exemple de clonage.
- Le document exporté est un HTML imprimé par le navigateur (pas de PDF produit par le serveur) ; le rendu PDF dépend du navigateur.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'une offre (Responsable commercial)](../../accessibilite/n-captures/fiche-offre.png)
- [Fenêtre « Cloner l'offre » (N5b)](../../accessibilite/n-captures/offre-dialogue-cloner.png)
- [Document produit par « Exporter l'offre »](../../accessibilite/exports-charte-captures/export-offre-charte.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

# Fiche de test — Fiche d'une opportunité

| | |
|---|---|
| **Route** | `/opportunities/[id]` |
| **Livrée par** | N3 (fiches dédiées, D53) |
| **Accès** | Utilisateur avec `bd.opportunity.read` : chargé de compte (les siennes), Responsable commercial, Direction, Responsable Investudy et Super administrateur (toutes). Pas d'entrée de menu : on y arrive par le titre d'une opportunité (pipeline, fiche entreprise, fiche d'agrément). |
| **Droits** | Fiche en **lecture seule** : avancer, clôturer ou demander une dérogation se fait depuis le pipeline. Les liens « autour de l'entreprise » suivent `bd.contact.read`, `bd.offer.read`, `bd.appointment.read`. |
| **Rôles de test** | cc, cc (autre équipe), rc, dir, inv |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; une opportunité ouverte, une opportunité perdue (motif, note de clôture) et, si possible, une opportunité avec dérogation ; un second chargé de compte d'une autre équipe.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis le pipeline** | Opportunités : cliquer le titre d'une opportunité. | Surtitre « Business Development · Opportunité », titre = le titre de l'opportunité, phrase « Opportunité commerciale. Avancez-la, clôturez-la ou demandez une dérogation depuis le pipeline. » ; lien « ← Tout le pipeline ». | ☐ | |
| 2 | **Faits d'une opportunité ouverte** | Lire la grille. | Étape (pastille), État (pastille), Entreprise (lien), Montant estimé, Source, Dernière activité, Créée le. | ☐ | |
| 3 | **Opportunité clôturée** | Ouvrir une opportunité perdue. | En plus : « Clôturée le », « Motif de perte » (libellé de la liste fermée), « Note de clôture » s'il y en a une. | ☐ | |
| 4 | **Dérogation** | Ouvrir une opportunité qui a reçu une dérogation. | Ligne « Dérogation » : date et motif. | ☐ | |
| 5 | **Listes de l'entreprise** | Cliquer « Contacts de … », « Offres de … », « Agenda de … ». | Listes filtrées sur l'entreprise (`?companyId=`, D52). | ☐ | |
| 6 | **Liens selon les droits** | Se connecter en Responsable Investudy ; ouvrir une opportunité. | Fiche lisible ; seul « Contacts de … » est proposé (ni offres ni agenda pour ce rôle). | ☐ | |
| 7 | **Aucune action** | Parcourir la fiche. | Aucun bouton d'avancement, de clôture ni de dérogation. | ☐ | |
| 8 | **Hors portée** | En chargé de compte d'une autre équipe, coller l'adresse de la fiche. | « Fiche introuvable » avec le message du serveur et le lien « ← Tout le pipeline ». | ☐ | |
| 9 | **Direction** | Se connecter en Direction. | Toute opportunité est lisible. | ☐ | |

## Accessibilité
- ☐ Clavier seul : liens atteignables dans un ordre logique ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ Faits en liste de définitions (`dl`) ; les pastilles d'étape et d'état disent leur valeur en texte.
- ☐ Navigation nommée « Autour de <entreprise> » ; le lien d'entreprise dit où il mène.
- ☐ Chargement annoncé (`role=status`), introuvable annoncé (`role=alert`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `opportunities-http.integration`, `opportunity-use-cases.spec`, `opportunity.spec`, `idor-contract.integration`
- Web : `n3-sheets` (coque commune, liens vers les fiches depuis les listes et panneaux, filtre d'entreprise), `n2-context`
- Mutants : non lancés pour N3 ; audit navigateur : non rejoué (recette N)

## Limites connues
- Fiche en lecture seule (D53) ; pas de liste des offres ni de l'agrément de l'opportunité sur la fiche, seulement des liens vers les listes de l'entreprise.
- Le Responsable commercial lit toutes les opportunités (portée Tous, RBAC) mais n'agit que sur son équipe : vérifier dans le pipeline, pas ici.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'une opportunité (Responsable commercial)](../../accessibilite/n-captures/fiche-opportunite.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

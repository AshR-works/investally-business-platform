# Fiche de test — Agréments

| | |
|---|---|
| **Route** | `/approvals` (filtre d'entreprise : `/approvals?companyId=…`) |
| **Livrée par** | N4 ; cycle de l'agrément : S4.4a, S4.4a-bis |
| **Accès** | Utilisateur avec `bd.approval.read` : chargé de compte (les siens), Responsable commercial (son équipe), Direction, Finance et Super administrateur (tous). Menu CRM › Agréments. |
| **Droits** | **Document signé** : proposé sur chaque ligne. **Déclarer reçu** (agrément demandé) : `bd.approval.create` (chargé de compte, Responsable commercial). **Honorer** (agrément reçu) : `bd.approval.honor` (**Finance**, Super administrateur). **Déclarer expiré** et **Annuler l'agrément** : `bd.approval.cancel` (Responsable commercial, Super administrateur). La Direction lit seulement. L'**enregistrement** d'un agrément reste sur la fiche de l'entreprise. |
| **Rôles de test** | cc, rc, fin, dir |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration (agréments dans les états Demandé, Reçu, Honoré, Expiré, Annulé ; certains avec un payeur tiers) ; comptes chargé de compte, Responsable commercial, Finance, Direction.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Liste** | Ouvrir CRM › Agréments. | Nombre annoncé (« N agréments ») ; colonnes Agrément (titre de l'opportunité, lien vers la fiche), Entreprise (lien), Couvre (montant et/ou places), Payeur (« Le client » ou « Nom (Type) »), Valide jusqu'au, État ; pastille « Validité dépassée » si la date est passée. | ☐ | |
| 2 | **Filtre par état** | Choisir tour à tour Tous, Demandé, Reçu, Honoré, Expiré, Annulé. | Liste et compteur suivent ; retour à la page 1 ; filtre vide : « Aucun agrément dans cet état. » | ☐ | |
| 3 | **Contexte d'entreprise** | Depuis la fiche d'une entreprise, ouvrir ses agréments (ou `?companyId=` dans l'adresse) ; retirer la pastille. | Bandeau de contexte « Entreprises › Nom › Agréments » ; seuls ses agréments ; pastille retirée : toute la portée. | ☐ | |
| 4 | **Portée** | Comparer chargé de compte, Responsable commercial, Direction. | Chargé de compte : les siens ; Responsable commercial : son équipe ; Direction et Finance : tous. | ☐ | |
| 5 | **Document signé** | Menu de ligne : « Document signé ». | Fenêtre « Document signé de l'agrément » : titre et couverture, liste des pièces (téléchargement) et ajout. | ☐ | |
| 6 | **Déclarer reçu** | Chargé de compte, ligne « Demandé » : « Déclarer reçu » ; date de réception (aujourd'hui par défaut) ; confirmer. | L'agrément passe « Reçu » ; l'entreprise devient « Cliente » ; une date future est refusée. | ☐ | |
| 7 | **Honorer (Finance)** | Compte Finance, ligne « Reçu » : « Honorer » ; confirmer. | Fenêtre sans motif, phrase « …sera constaté comme honoré… Cette action est définitive et enregistrée dans l'audit. » ; l'agrément passe « Honoré ». | ☐ | |
| 8 | **Déclarer expiré, annuler** | Responsable commercial, ligne « Reçu » : « Déclarer expiré » puis, sur une autre, « Annuler l'agrément » ; confirmer sans motif, puis avec un motif. | Sans motif (moins de 3 caractères) : « Le motif est obligatoire. », focus sur le champ ; avec motif : état « Expiré » ou « Annulé », définitif. | ☐ | |
| 9 | **Actions selon l'état** | Ouvrir le menu d'une ligne Honoré, Expiré, Annulé. | Seul « Document signé » ; aucune action de cycle. Ligne « Demandé » : « Déclarer reçu » et « Annuler l'agrément » selon les droits, jamais « Honorer » ni « Déclarer expiré ». | ☐ | |
| 10 | **Actions selon le rôle** | Responsable commercial sur une ligne « Reçu » ; Finance ; chargé de compte ; Direction. | Responsable commercial : « Déclarer expiré », « Annuler l'agrément », pas « Honorer » ; Finance : « Honorer » seulement ; chargé de compte et Direction : aucune action de clôture. | ☐ | |
| 11 | **Version périmée** | Ouvrir la même action dans deux onglets, confirmer dans l'un puis l'autre. | Le second est refusé avec le message du serveur (conflit) ; la fenêtre reste ouverte. | ☐ | |
| 12 | **Pagination** | Plus de 20 agréments dans la portée. | Pages de 20, « Précédent » / « Suivant ». | ☐ | |
| 13 | **Sans accès** | Se connecter en Support ou RH ; ouvrir `/approvals`. | Pas d'entrée de menu ; « Votre profil n'a pas accès aux agréments. » | ☐ | |

## Accessibilité
- ☐ Clavier seul : filtres, liens, menus de ligne et fenêtres atteignables ; focus visible ; pas de piège hors fenêtre.
- ☐ Un seul titre de niveau 1.
- ☐ Le tableau a un titre (caption « Agréments ») ; le menu d'une ligne porte « Actions pour l'agrément <titre> ».
- ☐ Le nombre d'agréments est annoncé (`aria-live`) ; les erreurs de chargement ou d'action le sont aussi (`role=alert`).
- ☐ Fenêtres : focus entrant, Échap ferme, retour du focus ; le champ « Motif » en erreur porte un message écrit relié.
- ☐ Les états et « Validité dépassée » sont dits en texte, pas seulement par la couleur.
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `approvals-http.integration` (cycle, honoré par la Finance, portée et droits, document signé dans la portée, entreprise archivée), `approval-use-cases.spec`, `approval.spec`, `idor-contract.integration`, `rbac-http.integration`
- Web : `n3-sheets` (bloc « N4 : agréments » : module CRM lu avec `bd.approval.read`, filtre par état et par entreprise, cycle selon l'état et les droits), `n2-context`
- Mutants : ceux de S4.4a (18) et S4.4a-bis (23) portent sur le cycle et les droits ; aucun pour la page N4 ; audit navigateur : non rejoué pour cette page (recette N)

## Limites connues
- L'enregistrement d'un agrément ne se fait pas ici, mais depuis la fiche de l'entreprise (une entreprise et une opportunité précises).
- Pas d'export ni de rappel d'expiration : l'expiration reste déclarée à la main (D116, S4.4a).
- Cette page donne à la Finance la vue d'ensemble demandée par D128 (filtre « Reçu ») ; D116 et D128 figurent pourtant encore ouvertes dans `docs/TECH-DEBT.md` : leur solde est **à confirmer**.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Liste des agréments (Responsable commercial)](../../accessibilite/n-captures/agrements-liste.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

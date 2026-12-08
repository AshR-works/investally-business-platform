# Fiche de test — Droits

| | |
|---|---|
| **Route** | `/admin/rights` |
| **Livrée par** | N6 |
| **Accès** | Utilisateur avec `iam.role.read` : le **Super administrateur** seul. Menu Administration › Droits. |
| **Droits** | **Lecture seule** : aucune modification possible ici ; la matrice est lue depuis `GET /admin/roles` (droits tels qu'enregistrés en base). Tout autre rôle : pas d'entrée de menu, message de refus, API 403. |
| **Rôles de test** | sa, dir, rh, cc |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration ; compte Super administrateur ; un compte d'un autre rôle pour le refus. Garder `docs/RBAC.md` ouvert pour comparer.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir** | Super administrateur : Administration › Droits. | En-tête « Droits », phrase « Qui peut faire quoi, par rôle. Lecture seule… » ; légende : « Tous », « Équipe », « Propre », « — : aucun droit » ; nombre de permissions annoncé. | ☐ | |
| 2 | **Matrice** | Lire le tableau. | Une ligne par permission (action en français, domaine · ressource, code) ; une colonne par rôle (onze rôles, D84) avec le nombre de droits du rôle ; chaque case : pastille Propre / Équipe / Tous ou « — ». | ☐ | |
| 3 | **Concordance avec le RBAC** | Vérifier quelques lignes : `bd.approval.honor`, `bd.ambassador.update`, `training.evaluation.manage`, `iam.role.read`. | Honorer : Finance (Tous) et Super administrateur ; modifier un ambassadeur : Responsable commercial (Équipe) et Super administrateur ; gérer les seuils : Responsable Investudy et Super administrateur ; lire les rôles : Super administrateur seul. Conforme à `docs/RBAC.md`. | ☐ | |
| 4 | **Filtre par domaine** | Liste « Domaine » : choisir « CRM ». | Seules les permissions `bd.*` ; le compteur suit. | ☐ | |
| 5 | **Recherche** | Rechercher « archiver », puis `bd.offer`. | Recherche sur le code et sur le libellé français : les lignes correspondantes seulement ; sans résultat : « Aucune permission ne correspond à ces critères. » | ☐ | |
| 6 | **Aucune écriture** | Parcourir la page ; cliquer une pastille. | Aucun bouton, aucune case à cocher ; rien ne change. | ☐ | |
| 7 | **Info-bulle de rôle** | Survoler l'en-tête d'une colonne. | La description du rôle s'affiche (attribut `title`). | ☐ | |
| 8 | **Refus aux autres** | Se connecter en Direction, RH, chargé de compte ; ouvrir `/admin/rights`. | Pas d'entrée « Droits » ; « Votre profil n'a pas accès aux droits. » ; l'API répond 403. | ☐ | |
| 9 | **Défilement** | À 1440 px puis à 375 px. | Le tableau (onze colonnes de rôles) défile horizontalement dans son cadre, sans défilement horizontal de la page. | ☐ | |

## Accessibilité
- ☐ Clavier seul : liste « Domaine », champ de recherche, puis le tableau défilant ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ Le tableau a un titre (caption masquée « Permissions par rôle ») ; en-têtes de colonne (`scope=col`) et de ligne (`scope=row`).
- ☐ Une case vide est lue « Aucun droit » (texte masqué), le tiret étant caché aux lecteurs d'écran.
- ☐ La portée est dite en texte (Propre, Équipe, Tous), pas seulement par la couleur.
- ☐ Le nombre de permissions est annoncé au filtrage (`aria-live`) ; la légende est une liste nommée « Légende des portées ».
- ☐ Lisible à 200 % de zoom.

## Tests automatisés qui couvrent cet écran
- API : `rbac-http.integration` (droits par rôle, dont `GET /admin/roles`), `route-protection.spec` (route protégée), `roles.spec` (matrice des rôles)
- Web : `n6-rights-catalogue` (bloc « page Droits : matrice en lecture seule » : construction, filtre par domaine et par texte, comptage par rôle, module d'Administration avec `iam.role.read` seulement, aucune écriture)
- Mutants : non lancés pour N6 ; audit navigateur : non rejoué (recette N)

## Limites connues
- Lecture seule par conception : les droits suivent la configuration livrée avec l'application ; `GET /access/matrix` prévu au cadrage n'a pas été créé (écart assumé de la recette N).
- Libellés incomplets : l'action `release` s'affiche en anglais (« release », visible sur la capture) ; le domaine `hr` n'a pas de libellé français dans le code (`MODULE_LABEL`) : affichage « hr » dans la liste « Domaine » et les lignes **à confirmer** à l'écran.
- La matrice ne dit pas sur quoi porte « Équipe » pour le Manager d'équipe (organigramme RH, D84) ni pour les autres rôles (hiérarchie des comptes) : la légende donne une seule définition.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Matrice des droits (Super administrateur)](../../accessibilite/n-captures/administration-droits.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

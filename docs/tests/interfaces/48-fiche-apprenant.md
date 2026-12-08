# Fiche de test — Fiche d'un apprenant

| | |
|---|---|
| **Route** | `/training/learners/[id]` |
| **Livrée par** | N5b ; apprenant sans entreprise : Lot B (D65, [ADR-0011](../../adr/0011-apprenant-sans-entreprise-et-payeur-designe.md)) |
| **Accès** | Utilisateur avec `training.learner.read` : chargé de compte (apprenants de ses entreprises), Responsable commercial (son équipe), Responsable Investudy, Direction, Support et Super administrateur (tous). On y arrive par le nom d'un apprenant dans la [liste des apprenants](21-apprenants.md). Un étudiant ou un particulier (sans entreprise) n'est visible qu'en portée Tous. |
| **Droits** | Fiche en **lecture seule** (modification depuis la liste). Bloc « Inscriptions » affiché avec `training.enrollment.read` ; l'entreprise n'est un lien qu'avec `bd.company.read`. |
| **Rôles de test** | inv, cc, cc (autre équipe), rc, sup |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration : apprenants d'entreprise avec inscriptions, et le bloc « particuliers » du Lot B (2 étudiants, 1 particulier, 3 inscriptions) ; un second chargé de compte d'une autre équipe.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis la liste** | Apprenants : cliquer un nom. | Surtitre « Investudy · Apprenant », titre « Prénom Nom » ; lien « ← Tous les apprenants ». | ☐ | |
| 2 | **Faits d'un apprenant d'entreprise** | Lire la grille. | Entreprise (lien vers sa fiche), E-mail, Téléphone (« — » s'il manque), Créé le. | ☐ | |
| 3 | **Inscriptions** | Lire le bloc « Inscriptions ». | Une ligne par inscription : formation (lien vers la fiche de session), dates « début → fin », pastille d'état ; sans inscription : « Aucune inscription pour cet apprenant. » ; lien « Toutes les inscriptions ». | ☐ | |
| 4 | **Étudiant ou particulier** | Responsable Investudy : ouvrir un étudiant, puis un particulier. | Entreprise : « Aucune (étudiant) » ou « Aucune (particulier) » ; ses inscriptions sont listées. | ☐ | |
| 5 | **Lien vers la session** | Cliquer le titre d'une formation. | La fiche de la session s'ouvre. | ☐ | |
| 6 | **Portée du chargé de compte** | Chargé de compte : ouvrir un apprenant d'une de ses entreprises, puis coller l'adresse d'un apprenant d'une autre équipe. | Le premier s'affiche ; le second : « Fiche introuvable » avec le message du serveur. | ☐ | |
| 7 | **Sans entreprise hors portée Tous** | Chargé de compte ou Responsable commercial : coller l'adresse d'un étudiant. | « Fiche introuvable » (Lot B : aucun propriétaire, visible en portée Tous seulement). | ☐ | |
| 8 | **Support** | Se connecter en Support ; ouvrir un apprenant. | Fiche lisible, entreprise en lien, bloc « Inscriptions » présent ; aucune action. | ☐ | |
| 9 | **Aucune action** | Parcourir la fiche. | Ni modification, ni suppression, ni inscription. | ☐ | |

## Accessibilité
- ☐ Clavier seul : liens atteignables ; focus visible.
- ☐ Un seul titre de niveau 1 ; « Inscriptions » en niveau 2.
- ☐ Faits en liste de définitions ; états d'inscription dits en texte.
- ☐ « Chargement… » des inscriptions annoncé (`role=status`) ; introuvable annoncé (`role=alert`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `enrollments-http.integration`, `particuliers-http.integration` (portée par rôle des apprenants sans entreprise), `learner-individual.spec`, `idor-contract.integration` (routes « objet » des apprenants)
- Web : `n5-ambassadors` (« la fiche apprenant lit l'apprenant et ses inscriptions (si le droit existe) ; la liste y mène »), `lot-b-particuliers`
- Mutants : aucun (ni N5b ni Lot B) ; audit navigateur : non rejoué

## Limites connues
- La description reste « Personne inscrite aux formations d'une entreprise. » même pour un étudiant ou un particulier (texte fixe dans le code).
- Le bloc « Inscriptions » ne montre ni le payeur ni l'agrément de chaque inscription.
- Le formateur détient `training.learner.read` en portée Propre sans lire les inscriptions : ce qu'il voit sur cette fiche est **à confirmer** (aucun compte formateur n'est retenu, S1/ADR-0016).
- Durée de conservation des données des apprenants non fixée (D11, D65).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'un apprenant (Responsable Investudy)](../../accessibilite/n-captures/fiche-apprenant.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

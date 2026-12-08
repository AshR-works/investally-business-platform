# Fiche de test — Fiche d'un ambassadeur

| | |
|---|---|
| **Route** | `/ambassadors/[id]` |
| **Livrée par** | N3 (fiche), N5a (archivage réversible) |
| **Accès** | Utilisateur avec `bd.ambassador.read` : chargé de compte (les siens), Responsable commercial, Direction, Responsable Investudy et Super administrateur (tous). On y arrive par le nom d'un ambassadeur dans la [liste](17-ambassadeurs.md). |
| **Droits** | Fiche en **lecture seule**. **Archiver** et **Réactiver** sont dans le menu de ligne de `/ambassadors`, avec `bd.ambassador.update` : Responsable commercial (son équipe) et Super administrateur ; le chargé de compte, la Direction et le Responsable Investudy n'archivent pas. |
| **Rôles de test** | cc, cc (autre équipe), rc, dir |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration (aucun ambassadeur archivé dans le jeu : en archiver un pendant le test) ; un ambassadeur client avec entreprise, un ambassadeur apprenant sans entreprise ; un second chargé de compte d'une autre équipe.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir depuis la liste** | Ambassadeurs : cliquer un nom. | Surtitre « Business Development · Ambassadeur », titre « Prénom Nom », phrase « Client ou apprenant devenu relais commercial. Un ambassadeur archivé est gelé jusqu'à sa réactivation ; rien n'est jamais supprimé. » ; lien « ← Tous les ambassadeurs ». | ☐ | |
| 2 | **Faits d'un actif** | Lire la grille. | État « Actif », Origine (pastille), Entreprise (lien, ou « — »), Ambassadeur (mois/année de nomination), E-mail, Téléphone (« — » s'il manque), Créé le ; « Note » si elle existe. | ☐ | |
| 3 | **Sans entreprise** | Ouvrir un apprenant sans entreprise. | Entreprise « — » ; pas de bloc « Autres ambassadeurs de … ». | ☐ | |
| 4 | **Archiver (depuis la liste)** | Responsable commercial, `/ambassadors` : menu de la ligne, « Archiver » ; saisir un motif ; « Archiver ». | Fenêtre « Archiver l'ambassadeur » : « … sera archivé : il quitte la liste courante et n'est plus modifiable. Rien n'est supprimé… » ; champ « Motif (facultatif) » ; l'ambassadeur quitte le filtre « Actifs » et apparaît dans « Archivés ». | ☐ | |
| 5 | **Fiche d'un archivé** | Ouvrir sa fiche. | État « Archivé », « Archivé le » et « Motif d'archivage » ; l'e-mail est conservé. | ☐ | |
| 6 | **Archiver sans motif** | Archiver un autre ambassadeur sans motif. | Accepté ; la fiche montre « Archivé le » sans ligne « Motif d'archivage ». | ☐ | |
| 7 | **Gel** | Sur la ligne d'un archivé, ouvrir le menu. | Seul « Réactiver » ; plus de « Modifier ». | ☐ | |
| 8 | **Réactiver** | « Réactiver » ; confirmer. | Fenêtre « Réactiver l'ambassadeur » ; la fiche revient à « Actif », sans date ni motif d'archivage. | ☐ | |
| 9 | **Sans droit d'archiver** | Se connecter en chargé de compte puis en Direction. | Aucun menu d'actions de ligne (ni « Archiver » ni « Réactiver ») ; la fiche reste lisible. | ☐ | |
| 10 | **Autres ambassadeurs** | Cliquer « Autres ambassadeurs de … ». | Liste filtrée sur l'entreprise (`?companyId=`). | ☐ | |
| 11 | **Hors portée** | En chargé de compte d'une autre équipe, coller l'adresse. | « Fiche introuvable » avec le message du serveur et « ← Tous les ambassadeurs ». | ☐ | |

## Accessibilité
- ☐ Clavier seul : liens de la fiche ; dans la liste, menu de ligne et fenêtre d'archivage ; focus visible.
- ☐ Un seul titre de niveau 1.
- ☐ L'état « Actif » / « Archivé » est dit en texte.
- ☐ Fenêtre d'archivage : focus entrant, Échap ferme, retour du focus ; un motif de plus de 500 caractères est signalé par un message écrit relié.
- ☐ Chargement annoncé (`role=status`), introuvable annoncé (`role=alert`).
- ☐ Lisible à 200 % de zoom et à 375 px de large, sans défilement horizontal de la page.

## Tests automatisés qui couvrent cet écran
- API : `ambassadors-http.integration` (« N5 archivage réversible », filtres par état et entreprise, droits et règles de la base, audit), `ambassador-use-cases.spec`, `ambassador.spec`, `idor-contract.integration` (sonde `POST /ambassadors/:id/status`)
- Web : `n5-ambassadors` (actions selon l'état et le droit, jamais de suppression, motif facultatif, version envoyée, fiche via la coque commune)
- Mutants : non lancés pour N5a (réserve de la recette N) ; audit navigateur : non rejoué

## Limites connues
- Archiver est réservé au Responsable commercial et au Super administrateur ; un droit dédié au chargé de compte reste possible (réserve de la recette N).
- Le jeu de démonstration ne contient aucun ambassadeur archivé.
- Fiche en lecture seule (D53) : les actions sont dans la liste.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fiche d'un ambassadeur (Responsable commercial)](../../accessibilite/n-captures/fiche-ambassadeur.png)
- [Fenêtre « Archiver l'ambassadeur » (N5a)](../../accessibilite/n-captures/ambassadeur-dialogue-archiver.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

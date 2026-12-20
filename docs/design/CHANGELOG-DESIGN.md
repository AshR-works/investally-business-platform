# Journal des modifications du design

Format : une section par version, du plus récent au plus ancien. Chaque ligne renvoie à une exigence (EXD), une décision (DEC/DDR) ou une demande.

## Saisie rapide des pièces de la Finance (2026-12-20, R1f-1, D114, D123), sans changement de version
Dans la fenêtre de saisie d'une pièce, le compte de chaque ligne devient un **champ de recherche** (« combobox » ARIA 1.2) au lieu d'une liste déroulante : filigrane « Numéro ou libellé », liste de propositions sous le champ (`bg-surface`, `border-line`, ombre `--shadow-2`, proposition active sur `bg-selected` en gras), message « Aucun compte ouvert à la saisie ne correspond » ; colonne d'au moins 17 rem. Les cases débit et crédit acceptent des calculs, lus à la sortie de la case ; une erreur s'affiche sous le tableau dans le bloc d'erreur habituel et marque la case (`aria-invalid`). Le libellé de la pièce apparaît en filigrane des libellés de ligne. Une phrase d'aide rappelle les calculs et le clavier. Bouton secondaire « Dupliquer » dans le pied de la fenêtre d'une pièce existante. Dans l'assistant de taxe, champ « Montant saisi » (Hors taxe, Toutes taxes comprises) pour une vente ou un achat. Aucun nouveau jeton, aucun nouveau composant commun.

## Tenue des codes de taxe par le responsable financier (2026-12-20, R1e-3, D121, D122), sans changement de version
Écran « Codes de taxe » : bouton principal « Nouveau code » dans l'en-tête (détenteurs de `finance.taxes.manage` seulement) ; fenêtre « Nouveau code de taxe » (champs étiquetés sur deux colonnes, taux daté dans un `fieldset` encadré `border-line`) ; dans le détail d'un code, boutons secondaires « Désactiver le code » ou « Réactiver le code » (confirmation par la fenêtre commune `ConfirmDialog`) et « Nouveau taux daté » ; sous la liste, une carte « Tolérance de la taxe » (`Card` avec marge haute et rembourrage `px-4 py-3`, comme les cartes des exercices) avec la valeur en gras et, pour le responsable financier, un champ et un bouton secondaire « Régler la tolérance ». **Composants et jetons existants seulement** : aucun jeton ni composant nouveau. axe-core : aucune violation (pile jetable, 2026-12-20).

## Saisie de la ligne de taxe dans les écritures de la Finance (2026-12-20, R1e-2b, D120), sans changement de version
Dans la fenêtre de saisie d'une pièce : bouton secondaire « Ajouter une taxe » après « Ajouter une ligne », puis un panneau encadré (`fieldset` à bordure `border-line`, légende « Ajouter une taxe ») avec quatre champs étiquetés sur la grille de l'en-tête (code, base hors taxe, compte si le code a un compte d'attente, côté), une ligne d'aide annoncée et les boutons « Annuler » et « Ajouter la ligne de taxe ». Sous le libellé d'une ligne de taxe : badge neutre « Taxe CODE », le calcul « 19,25 % sur 100 000 F = 19 250 F » en texte secondaire et un bouton secondaire « Retirer la taxe ». **Composants et jetons existants seulement** (badge, boutons, champs, `text-ink-2`, `border-line`) : aucun jeton ni composant nouveau. axe-core : aucune violation (pile jetable, 2026-12-20).

## Écran « Codes de taxe » de la Finance (2026-12-18, R1e-1b, D118), sans changement de version
Nouvel écran `/taxes` de l'application Finance, en lecture seule, construit **uniquement avec les composants communs** de `packages/ui` (en-tête de page, cadre, barres d'outils, filtres rapides, champ de recherche, tableau, badges, fenêtre) : **aucun nouveau jeton**. Tableau aux **largeurs minimales** par colonne (code, sens, taux, compte, état, bouton « Détail » à en-tête masqué) pour qu'aucune colonne ne soit coupée ; sur téléphone, le tableau défile dans sa zone, comme les autres écrans. **Fenêtre de détail** « Code X » : liste de définitions sur deux colonnes, puis un tableau des versions datées avec un badge « En vigueur au JJ/MM/AAAA » ; Échap la ferme et rend le focus au bouton « Détail ». Entrée de menu « Codes de taxe » avec l'icône `card`, après « Plan de comptes ». axe-core (WCAG 2.0 à 2.2 A et AA) : aucune violation sur la liste à 1280 et 375 px ni sur la fenêtre (pile jetable, 2026-12-18).

## « Nouveau compte » du plan de comptes de la Finance (2026-12-15, D116), sans changement de version
Bouton « Nouveau compte » dans l'en-tête de l'écran « Plan de comptes », visible seulement avec le droit `finance.accounts.create` (administrateur des comptes, compte de secours), et fenêtre « Nouveau compte » sur le composant commun `Modal` : numéro, libellé, cases « collectif » et « lettrable », erreurs en tête (`role="alert"`), création annoncée (`role="status"`). L'encadré « plan provisoire » est retiré : le plan du RAF est validé (D116). Aucun nouveau composant, jeton ni couleur.

## Corrections d'affichage de l'application Finance (2026-12-15), sans changement de version
Défauts relevés sur les captures de toutes les vues de la Finance (pile jetable) : contenu collé au bord des cadres de l'accueil et des éditions (le cadre commun n'a pas de marge intérieure : contenu placé dans `px-4 py-3`, comme les autres écrans) ; boutons « Modifier » (écritures) et « Révoquer » (« Mon compte », commun aux plateformes) coupés en deux lignes ; pastille « Contrepassation » débordant sur le libellé ; montants et date de l'exercice coupés. Correction par les largeurs minimales de colonnes déjà prévues par le tableau commun (lot A). Aucun nouveau jeton, aucun nouveau composant.

## « Mon compte » des plateformes séparées (2026-12-14, D107), sans changement de version
Page « Mon compte » commune à la RH, à l'Administration et à la Finance (`/compte`), **reprise de la page du CRM** (H1b) : mêmes panneaux (profil, mot de passe, codes de secours), même tableau de sessions avec une colonne **Plateforme** en plus, même historique. Lien « Mon compte » (pictogramme « user ») en bas du menu, au-dessus de « Se déconnecter ». Les révocations passent par la fenêtre de confirmation commune (EXD-13). Aucun nouveau jeton, aucun nouveau composant.

## Bandeau d'intégrité de l'application Finance (2026-12-12, D223, D104), sans changement de version
Bandeau rouge d'alerte en haut des pages de l'application Finance, **repris du bandeau du compte de secours de l'Administration** (D93) : même boîte (`role="alert"`, bordure et fond « mauvais », titre de niveau 2, une ligne par élément), sans bouton d'acquittement (seul un contrôle conforme le lève). Aucun nouveau jeton, aucun nouveau composant partagé.

## Écrans de l'application réelle par version (2026-11-09), sans changement de version du design
Sur demande de la Direction produit : **à chaque changement majeur de l'application, un dossier d'écrans** est ajouté dans `docs/design/screens/app/AAAA-MM-JJ-<lot>-<sujet>/` (captures numérotées dans l'ordre du parcours, thème clair, et sombre si concerné, + un `README.md` : écrans, rôle utilisé, état des données, commit). Convention et index : `docs/design/screens/app/README.md`. Dossiers créés : `2026-11-05-s5.1-catalogue` (5 captures reprises de l'audit du lot), `2026-11-07-s5.2a-sessions` et `2026-11-09-s5.2b-inscriptions` (**captures à produire** : l'audit navigateur n'a pas pu tourner, dette D160). Les rendus du prototype restent à la racine de `screens/` (version 0.4.1).

## Implémentation dans l'application — session H1 (2026-10-21), sans changement de version
Le design 0.4.1 est installé dans l'application réelle (`apps/web`) : jetons (copie contrôlée par test), polices et logos hébergés, Tailwind v4, coque (navigation complète sur le hub, rail compact ailleurs, panneau centré, bouton-pictogramme), hub réel, recherche globale, thème clair/sombre. **Écarts assumés avec le prototype** (CAD-H1-3) : le hub n'affiche **aucun chiffre ni donnée fictive** (les indicateurs reviendront avec leur source) ; les modules non livrés apparaissent « À venir » et inactifs ; la liste des entreprises passe de `/` à `/companies`. Preuves : `docs/SPRINT-H1-RECETTE.md`.

**H1b (même jour)** : composants de données du design dans l'application — en-tête de page, tableau avec sélection persistante (EXD-02), badges de statut, barre d'outils (filtres rapides, recherche), pagination, menu d'actions de ligne, cellule « entité » — appliqués à Entreprises, Utilisateurs et sessions de Mon compte, **avec les seules données réelles** (écarts : `docs/cadrages/socle-et-ux/ECART-MOCKUP-VS-REEL.md`). **Arbitrage D21** : Pays et « Créée le » ajoutés au tableau Entreprises ; responsable, filtres et compteurs viendront avec S4.1 après le cadrage UX.

**S3.6 (2026-10-22)** : première **fiche entreprise** (`/companies/{id}`, version minimale : identité et documents) et panneau **Documents** réutilisable (liste, envoi en fenêtre, nouvelle version, historique des versions avec empreinte SHA-256, téléchargement, archivage ; avertissement « non analysé » tant que l'antivirus n'existe pas). Le nom d'une entreprise dans la liste devient un lien vers sa fiche. **Écarts** : la fiche n'a ni contacts, ni offres, ni rendez-vous (S4.1).

**H2b (2026-10-22)** : sessions actives, historique des connexions et révocation (S01 à S03) réalisés dans une page « Sessions et connexions » (`/account/sessions`), sous-page de Mon compte ; **EXD-06 complète**. Niveau de risque des sessions affiché en texte et teinte ; confirmations en fenêtre modale ; historique visible par l'intéressé seulement.

**H2a (2026-10-22)** : les écrans d'accès A01 à A15 sont réalisés dans l'application au gabarit du prototype (carte d'accueil sombre, indicateur d'étape, notices, règles du mot de passe en direct, introduction du MFA en trois étapes, compte à rebours après trop de tentatives). Code à 6 chiffres en **six cases**, conforme au prototype (DDR-0009, qui remplace DDR-0008 sur demande de la direction produit) ; champ unique conservé pour les codes de secours. **Écart assumé** : nombre de codes de secours restants non affiché (l'API ne le fournit pas, dette D39).

**S3.7 (2026-10-22), sans changement de version** : trois composants réalisés dans l'application d'après les retours de tests locaux (DDR-0010) : champ mot de passe avec œil (`PasswordField`, EXD-12), fenêtre de confirmation `danger` (`ConfirmDialog`, EXD-13) et codes de secours à affichage unique (`SecretCodesPanel`, EXD-13). Deux icônes (`eye`, `eye-off`) et un pictogramme d'alerte ajoutés au jeu. **Prototype 0.4.1 non encore mis à jour** : ces composants seront ajoutés à la version 0.5.0 (nouveaux composants, MINEUR). Rôles et permissions (UX-02, option B+C) : lot distinct, à venir.

**S3.8 (2026-10-28), sans changement de version** : sélecteur de rôles par familles et aperçu des droits effectifs réalisés dans l'application d'après le retour de tests UX-02 (option B+C, DDR-0011, EXD-14) : composants `RolePicker` et `RightsPreview`, fenêtres larges (`Modal size="wide"`). **Prototype 0.4.1 non encore mis à jour** : ces composants seront ajoutés à la version 0.5.0 avec ceux de S3.7.

**S4.0 (2026-10-28), sans changement de version** : fiche de création d'entreprise complétée d'après la demande de la direction produit (coordonnées, mise en relation par un facilitateur, méthode de contact, commission) et bloc « Mise en relation » dans la fiche entreprise (DDR-0012). Composants `CreateCompanyDialog` et `FacilitationPanel`. Correction du 2026-10-29 : devise de la commission préremplie « XAF » (FCFA). **Prototype 0.4.1 non encore mis à jour** : à ajouter à la version 0.5.0.

**S4.0, retours de tests (2026-10-29), sans changement de version** : croix de fermeture en haut à droite de chaque fenêtre (le bouton « Fermer » du bas disparaît), largeur minimale des fenêtres, champs non conformes en surbrillance avec message écrit, zones de texte à taille fixe, champ « Pays » (DDR-0013, EXD-15 et EXD-16). **Prototype 0.4.1 non encore mis à jour** : à ajouter à la version 0.5.0.

**S4.0 (2026-10-30), sans changement de version** : boutons « Modifier » et « Exporter la fiche » sur la fiche d'entreprise ; la fenêtre de création sert aussi à la modification (DDR-0014). **Prototype 0.4.1 non encore mis à jour** : à ajouter à la version 0.5.0.

**Wireframes (2026-10-30), sans changement de version** : dossier `docs/design/wireframe/` avec 45 écrans (10 réalisés repris pour référence, 35 proposés), galerie et catalogue ; générés par `build.mjs`. Propositions à valider ; base de travail pour les maquettes haute fidélité (Figma) et pour les cas d'usage et les workflows.

**S4.1a (2026-10-30), sans changement de version** : panneau « Contacts » dans la fiche entreprise, page « Contacts » et fenêtre de contact (création, modification, doublon probable) ; composant de champ de formulaire réutilisable (DDR-0015). **Prototype 0.4.1 non encore mis à jour** : à ajouter à la version 0.5.0.

**S4.1b (2026-10-30), sans changement de version** : **tableau des entreprises** complété dans l'application (DDR-0016) : filtre par statut avec **effectifs** (boutons à bascule), filtres **Pays** et **Secteur** (valeurs réellement présentes dans la portée), **tri par colonne** (en-têtes-boutons, sens annoncé par `aria-sort`), menu **Colonnes** (e-mail et téléphone proposés, choix mémorisé dans le navigateur), bouton « Réinitialiser les filtres », compteur annoncé. Le tableau reste un tableau ; les **cartes** (EXD-04, DEC-003) concernent les Opportunités (S4.3). Prototype à mettre à jour (D49).

**S4.2a (2026-10-30), sans changement de version** : **offres** réalisées dans l'application (DDR-0017) : panneau « Offres » dans la fiche entreprise et page « Offres » (nouveau module, filtre par état, recherche, sélection persistante) ; fenêtre de création et de modification d'un brouillon avec champs non conformes en surbrillance (EXD-16) ; menu d'actions selon l'état et les droits ; fenêtres de confirmation pour déposer, enregistrer l'acceptation ou le refus, et retirer (motif obligatoire, EXD-13). Prototype à mettre à jour (D49).

**S4.2b (2026-11-02), sans changement de version** : **décharges signées** réalisées dans l'application (DDR-0018) : action « Décharge signée » dans le menu d'une offre, fenêtre large pour enregistrer (date, personne, fichier signé obligatoire), consulter (avec les documents joints) et annuler (motif obligatoire, historique conservé) ; action « Documents de l'offre ». Prototype à mettre à jour (D49).

**S4.2c (2026-11-03), sans changement de version** : **relances** réalisées dans l'application (DDR-0019) : page « Relances » (nouveau module) avec filtres rapides À faire, En retard, Aujourd'hui, À venir, Terminées, Annulées ; fenêtres de planification et de modification (champs non conformes en surbrillance, EXD-16), de clôture avec résultat obligatoire et d'annulation avec motif obligatoire ; action « Relances » dans le menu d'une offre ; colonne « Prochaine relance » dans les offres ; signal « En retard ». Prototype à mettre à jour (D49).

**S4.2d (2026-11-04), sans changement de version** : **agenda** réalisé dans l'application (DDR-0020) : page « Agenda » (module du hub livré) en vues Jour, Semaine et Mois avec navigation et filtre par type ; fenêtres de planification et de modification (champs non conformes en surbrillance, EXD-16), de report (nouvelle heure + motif obligatoire), de tenue (compte rendu obligatoire) et d'annulation (motif obligatoire) ; fiche du rendez-vous ; avertissement de conflit d'horaire ; signal « Compte rendu attendu » ; action « Planifier un rendez-vous » dans le menu d'une offre et sur la fiche de l'entreprise. Prototype à mettre à jour (D49).

**S4.4c (2026-11-10), sans changement de version** : **commissions des facilitateurs à verser** réalisées dans l'application (DDR-0027) : page « Commissions » (tableau : facilitateur, entreprise, montant, commission figée, état avec motif, date de versement ; filtre par état), actions selon l'état et les droits (débloquer, mettre en attente, constater le versement avec justificatif, annuler, fixer le montant). Le prototype et le wireframe 25 ne montrent pas encore ces écrans (D49).

**S4.4a-bis (2026-11-09), sans changement de version** : correctifs décidés par D41 réalisés dans l'application (DDR-0026) : agrément « demandé » (case « La promesse n'est pas encore signée », sans date ni document, puis action « Déclarer reçu »), colonne et champs « Payeur » (client par défaut, ou tiers avec nom et type), « Honorer » réservé à la Finance (le DAF), second facteur récent demandé avant de changer le responsable d'une entreprise. Le prototype et les wireframes ne montrent pas encore ces écrans (D49).

**S4.4b (2026-11-08), sans changement de version** : **ambassadeurs** réalisés dans l'application (DDR-0025) : page « Ambassadeurs » (tableau : ambassadeur, origine, entreprise, depuis, e-mail, téléphone ; recherche, filtre par origine), fenêtre « Nouvel ambassadeur » (origine client ou apprenant, entreprise obligatoire pour un client, e-mail unique) et « Modifier » (origine non modifiable) ; le bandeau de suggestions du wireframe 24 n'est pas construit (D118). Prototype à mettre à jour (D49).

**S4.4a (2026-11-08), sans changement de version** : **agréments** réalisés dans l'application (DDR-0024) : sur la fiche de l'entreprise, un panneau « Agréments » (opportunité, ce qui est couvert, dates, état) et la fenêtre « Enregistrer un agrément » (opportunité à l'accord de principe, montant et/ou places, devise, validité, document signé) ; fenêtres pour honorer, déclarer expiré (motif) ou annuler (motif) ; l'entreprise passe à « Cliente ». Prototype à mettre à jour (D49).

**S4.3c (2026-11-07), sans changement de version** : **colonne « Valeur » et rendez-vous lié à une opportunité** réalisés dans l'application (DDR-0023) : au tableau des entreprises, une colonne « Valeur » (nombre et valeur des opportunités ouvertes, par devise) ; dans la fenêtre de planification, un choix « Opportunité liée » avec son aide écrite ; l'opportunité liée est rappelée dans la fiche du rendez-vous. Prototype à mettre à jour (D49).

**S4.3b (2026-11-06), sans changement de version** : **statuts d'entreprise, responsable et fiche 360°** réalisés dans l'application (DDR-0022) : sur la fiche, boutons de changement de statut d'un cran (confirmation) et « Changer de responsable » (liste des personnes de la portée, case de confirmation) ; le responsable est nommé sur la fiche et dans une colonne du tableau ; panneaux « Opportunités » et « Rendez-vous » en lecture. Prototype à mettre à jour (D49).

**S4.3a (2026-11-05), sans changement de version** : **opportunités** réalisées dans l'application (DDR-0021) : page « Opportunités » (module du hub livré) en cartes par lignes de six ou par étape (bascule), filtres d'état, recherche, totaux ; fenêtres de saisie (champs non conformes en surbrillance, EXD-16), de passage d'étape (menu « Déplacer vers… »), de dérogation (justification obligatoire), de clôture perdue (motif de liste fermée) et gagnée ; bouton « Nouvelle opportunité » sur la fiche d'une entreprise. Prototype à mettre à jour (D49).

## 0.4.1 — 2026-10-21 — *Validée*
- **EXD-10 / DEC-007 / DDR-0007** : panneau principal **centré sur la fenêtre** (option B) ; repli automatique en centrage dans l'espace restant quand la fenêtre est étroite ; largeur du panneau 1 440 px au plus ; la largeur maximale du contenu (1 320 px) est supprimée.
- **EXD-11** : bouton de dépliage en **pictogramme seul** (44 px, nom accessible, info-bulle, état annoncé) ; pictogramme provisoire à confirmer.
- Constat consigné : défilement horizontal entre 901 et 1 100 px avec la navigation dépliée, antérieur à cette version.

## 0.4.0 — 2026-10-21 — *En revue*
**Décisions appliquées** (la direction produit a demandé d'appliquer les décisions recommandées) : DEC-001 à DEC-006.
- **Navigation B+** (DEC-002, DDR-0004, EXD-05) : le **hub** (Vue d'ensemble) affiche la navigation complète, la **recherche globale** (8 types, groupés, limités aux droits) et les **tuiles de modules** ; ailleurs, **rail compact** (icônes, info-bulles, bouton « Déplier » mémorisé) et lien « ← Vue d'ensemble » dans le fil d'Ariane ; tiroir sur mobile ; raccourci ⌘K.
- **Opportunités hybrides** (DEC-003, DDR-0005, EXD-04) : bandeau d'étapes cliquable (nombre et montant par étape), tri (prochaine action, montant, étape), cartes par lignes de 6, bascule « Par étape » ; **la sélection survit au tri et au filtre**.
- Menu : ajout de **Stocks** et **Reporting** (modules à venir, DEC-004, EXD-07/08) ; symbole Investally isolé pour le rail.
- **Gouvernance** (DEC-001, DDR-0006) : dossiers `releases/`, `decisions/`, `exigences/`, `outils/`, README, VERSION, ce journal ; versions 0.1.0 à 0.3.0 **reconstituées**.
- **Correctif** : initialisation de la navigation (accès avant initialisation détecté à la recette).

## 0.3.0 — 2026-10-21 — *Proposée (reconstituée)*
- **EXD-01** : zone principale en panneau sur fond global plus foncé (DDR-0003).
- **EXD-02** : sélection persistante des lignes et des cartes, barre d'actions (DDR-0003).
- **EXD-03** : pastille Investudy retirée de la barre latérale.
- **EXD-04** : « Développement » devient « Opportunités », cartes par lignes de 6.

## 0.2.0 — 2026-10-21 — *Proposée (reconstituée)*
- **Espace agenda** : vues semaine et mois, filtres par type, mini-calendrier, fenêtre « Nouvel événement ».
- Captures de **tous les écrans en thème sombre**.
- Correctifs : mise en évidence du jour courant, hauteur de deux événements.

## 0.1.0 — 2026-10-21 — *Proposée (reconstituée)*
- Direction artistique, design system, prototype de 7 écrans (clair et sombre), jetons, polices hébergées.
- Logos fournis (Investally rectangle et carré, Investudy rectangle) (DDR-0002).
- Contrastes WCAG mesurés ; bordures de champs corrigées (DDR-0001).

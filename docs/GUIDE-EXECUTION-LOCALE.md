# Guide pratique : exécuter Investally en local

*Deux piles locales, tout sur `127.0.0.1`, sans Docker : l'**application d'origine** (CRM, Investudy, RH intégrée : interface 3000 → API 3001 → PostgreSQL embarqué), lancée par `scripts/local-stack.mjs`, et les **plateformes séparées** (service des comptes, RH, Administration, Finance), lancées par `scripts/plateformes-local.mjs` (voir plus bas). Elles partagent le port 3001 : l'une ou l'autre, pas les deux. Aide-mémoire d'une page : [TESTER-EN-LOCAL](TESTER-EN-LOCAL.md). Stratégie et justification : `docs/EXECUTION-LOCALE.md`.*

## Démarrer
Dans **PowerShell**, une commande par ligne :

```powershell
cd C:\dev\investally\investally-platform
git checkout main
git pull
pnpm.cmd install --frozen-lockfile
pnpm.cmd --filter @investally/crm-api prisma:generate
node scripts/local-stack.mjs --seed=demo --rebuild
```

- `pnpm install` : une seule fois, puis après chaque mise à jour des dépendances. `prisma:generate` : sur un clone neuf (et pour chaque API : voir TESTER-EN-LOCAL). La dernière ligne lance l'application d'origine ; pour les plateformes séparées, voir plus bas.
- **`pnpm.cmd` et non `pnpm`** : Windows PowerShell refuse d'exécuter `pnpm.ps1` (« l'exécution de scripts est désactivée sur ce système »). `pnpm.cmd` fait la même chose sans changer la stratégie d'exécution du poste. De même, `&&` n'existe pas dans Windows PowerShell 5.1 : une commande par ligne.
- **`git pull` refusé** (« untracked working tree files would be overwritten by merge ») : un fichier non suivi porte le nom d'un fichier arrivé dans `main`. Afficher la version de `main` avec `git show origin/main:<fichier>` et la comparer au fichier local, puis le **déplacer** hors du dépôt (ne pas le supprimer sans l'avoir relu) et relancer `git pull`.
`--rebuild` (application d'origine) est nécessaire après chaque mise à jour du code : il recompile l'API et l'interface, et les nouvelles migrations sont appliquées au démarrage.
Prérequis : Node 22 LTS, pnpm 12, une application TOTP (téléphone ou extension navigateur).

## Un seul environnement, un seed nommé
Décision D71 ([ARBITRAGE-ENVIRONNEMENTS-DE-TEST](cadrages/socle-et-ux/ARBITRAGE-ENVIRONNEMENTS-DE-TEST.md)) : il n'y a qu'**un seul** environnement local (ce dossier, ces ports) ; on choisit son contenu avec `--seed=<nom>` au lieu d'ouvrir un dossier différent par usage.

| Seed | Contenu | Remplace l'ancien dossier |
|---|---|---|
| *(aucun)* | Base migrée, rôles et permissions, aucune donnée métier | — |
| `demo` (alias historique : `--demo`) | Jeu de démonstration fictif complet (§ ci-dessous), un compte par rôle | `investally-local` (déjà en place) |
| `organisation` | Les 10 fiches réelles du personnel d'Investally et leur hiérarchie ; administrateur `h.bebey@investally.test` **lié à sa fiche** | `investally-local-api-backend` |
| `organisation-complete` | `organisation` + le vrai catalogue de formation + les comptes des personas liés aux fiches (DG, DGA, responsable commercial…) | `investally-local-demo-dg` |

**Toujours `reset` avant de changer de seed** (jamais charger un seed par-dessus un autre, au risque de mélanger les données) :
```bash
node scripts/local-stack.mjs reset              # tapez OUI
node scripts/local-stack.mjs --seed=organisation-complete
```

`--sans-interface` démarre la base et l'API, **sans l'interface** (remplace `investally-local-api-backend` / `lancer-api-seule.mjs`) — se combine avec n'importe quel seed :
```bash
node scripts/local-stack.mjs --seed=organisation --sans-interface
```

`--db-only` reste inchangé (base seule, comme en production, sans compte ni donnée — remplace `investally-local-v1-prod`).

### Jet RH : version V1 et application RH séparée (`--version-rh`, `--avec-rh`)
Deux options servent à présenter le jet RH aux Ressources humaines ([arbitrage](cadrages/rh/ARBITRAGE-JET-RH.md), décision « A et D » du 2026-12-03 ; déroulé : [JET-RH-PRESENTATION.md](cadrages/rh/JET-RH-PRESENTATION.md)). Elles ne modifient ni l'API ni la base.

| Option | Effet | Option de l'arbitrage |
|---|---|---|
| `--version-rh` | L'API est lancée avec `RELEASED_DOMAINS=iam,hr` : seuls la connexion et la RH sont publiés ; les autres domaines répondent « introuvable » et disparaissent de l'interface | D (statu quo en mode V1) |
| `--avec-rh` | Compile (si besoin) et démarre **aussi** l'application RH `apps/hr-web` sur `http://127.0.0.1:3002` ; ses origines sont ajoutées à `ALLOWED_ORIGINS` de l'API | A (application RH séparée sur l'API actuelle) |

```bash
node scripts/local-stack.mjs --seed=demo --version-rh             # D : l'application actuelle en mode V1 (port 3000)
node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh   # A : en plus, l'application RH (port 3002)
```

- Les deux options se combinent entre elles et avec n'importe quel seed ; `--avec-rh` est refusée avec `--sans-interface` et `--db-only`.
- **Seed `demo` uniquement pour une présentation** : les seeds `organisation` contiennent les vraies fiches du personnel.
- **Même compte, même écran de connexion** sur les deux applications. En local, les deux sont servies par le même hôte (`127.0.0.1`) : le cookie de session ne distingue pas les ports, donc **se connecter sur l'une remplace la session de l'autre**. Pour montrer les deux à la fois, utiliser deux navigateurs (ou une fenêtre privée). Ce n'est pas encore « une session par plateforme » (dette du jet, voir l'arbitrage).
- Port de l'application RH : variable `LOCAL_HR_PORT` (défaut 3002). Journal : `..\investally-local\logs\hr-web.log`.
- Après la mise à jour du code qui crée `packages/ui` et `apps/hr-web` : relancer avec `--rebuild`.

Les données réelles de l'organisation (noms, hiérarchie) restent **hors du dépôt**, lues depuis `ORGANISATION_DATA_DIR` (par défaut, le dossier `investally-local-demo-dg` existant, qui garde son rôle de porte-données mais n'a plus besoin d'être lancé pour lui-même).

### Plateformes séparées : service des comptes, RH, Administration et Finance (CPT-3, D100)
La nouvelle architecture (D82, ADR-0021) a sa propre pile, sans l'ancienne API :

```
node scripts/plateformes-local.mjs --seed=demo
```

- Service des comptes `http://127.0.0.1:3001` (connexion, second facteur, sessions), API RH `http://127.0.0.1:3011`, application RH `http://127.0.0.1:3002`, application Administration `http://127.0.0.1:3003` (CPT-3b), API Finance `http://127.0.0.1:3014` et application Finance `http://127.0.0.1:3004`, base sur le port 54340 (une base par service).
- Administration : se connecter avec l'administrateur local (adresse et mot de passe dans `administrateur.json` du dossier de la pile). Seul un **administrateur des comptes** y entre (D93) ; tout autre compte, Direction comprise, est refusé (réponse neutre), et un administrateur des comptes n'entre dans aucune autre plateforme. Avec `--seed=demo`, un second administrateur, `admin2@demo.investally.test`, permet d'essayer la **validation à deux** (page « Demandes ») ; `superviseur@demo.investally.test` ouvre la **supervision** en lecture seule, et `secours@demo.investally.test` est un compte de secours de démonstration : **chaque connexion** affiche le bandeau rouge chez les administrateurs et le superviseur et écrit un e-mail d'alerte dans le journal des e-mails (D93, CPT-4b).
- `--seed=demo` : un compte par rôle (mots de passe dans `demo-accounts.json` du dossier de la pile, avec pour chaque compte un champ `info` recalculé à chaque lancement : applications, adresses et type d'accès) et un organigramme fictif de 13 fiches liées à ces comptes. Jamais de données réelles dans cette pile.
- Tout vit dans `INVESTALLY_PLATEFORMES_HOME` (défaut : `investally-plateformes-local`, à côté du dépôt) ; `reset` supprime ce dossier après confirmation. Après une mise à jour du code, relancer suffit : la pile recompile ce qui a changé (empreinte du code dans `compilations.json`) et ajoute aux comptes de démonstration les rôles qui leur manquent (D227) ; `--rebuild` force la recompilation de tout.
- **Piège des dossiers de travail** : le dossier par défaut est calculé à côté du dépôt **d'où l'on lance la commande**. Lancée depuis un dossier de travail (`.claude\worktrees\…`), la commande ouvre une **autre** pile que la vôtre. Hors du dossier principal, donnez toujours le dossier explicitement : `$env:INVESTALLY_PLATEFORMES_HOME = 'C:\dev\investally\investally-plateformes-local'` (PowerShell) avant la commande.
- **Finance** (noyau comptable R1, mis à jour le 2026-12-21) : six comptes de démonstration, `finance@` (responsable administratif et financier, RAF, plus d'autres rôles cumulés, portée sur tout le groupe), `comptable@`, `controle@`, `saisie@`, `demandeur@` et `approbateur@` (ces deux derniers en lecture : leurs écrans des dépenses arrivent en R3). Écrans : accueil « À faire », écritures (saisie rapide, validation par une autre personne, contrepassation, « Corriger la pièce », modèles), éditions définitives ou provisoires avec exports, société et exercices, plan de comptes, codes de taxe, sociétés du groupe ; parcours détaillés dans les fiches d'écran 71 à 79 (`docs/tests/interfaces/`).
- **Ce que la pile charge pour la Finance** (`--seed=demo`) : un dossier fictif « Investally (démonstration) » et une société rattachée fictive. Trois fichiers **hors du dépôt**, à déposer dans le dossier de la pile, complètent la démonstration : `plan-de-comptes.csv` (plan du RAF ; sans lui, aucun compte, et les journaux ou écritures qui en dépendent ne sont pas créés), `codes-de-taxe.csv` (codes et taux ; sans lui, aucune taxe) et, en option, `jeu-essai.csv` (écritures du RAF à la place des écritures fictives). Les **écritures fictives** (25 pièces validées, 3 brouillons, 1 contrepassation) ne sont ajoutées que dans un dossier **sans aucune pièce** : pour les retrouver, repartir d'une pile neuve. Un contrôle d'intégrité tourne à chaque démarrage, pour que le bandeau rouge (D104) ne s'allume pas faute de tâche de nuit en local.
- **Pile de recette de la Finance** (D132) : `--seed=recette`, montée comme la production, sans donnée fictive, avec le plan et les codes de taxe du RAF obligatoires et la comparaison de sa balance au franc près ; mode d'emploi dans [GUIDE-PILE-DE-RECETTE-FINANCE](GUIDE-PILE-DE-RECETTE-FINANCE.md).
- **Mon compte** (D107) : lien en bas du menu de chaque application (`/compte`) : mot de passe, codes de secours, sessions de toutes les plateformes, historique des connexions ([fiche 72](tests/interfaces/72-mon-compte-plateformes.md)).
- **Une session par plateforme** : se connecter à la RH n'ouvre pas la Finance, et inversement (contrairement à `--avec-rh` de l'ancienne pile).
- Le service des comptes prend le port 3001 de l'ancienne API : cette pile et `local-stack.mjs` ne tournent pas en même temps (le script refuse de démarrer si un port est pris).
- Essayer l'avertissement d'inactivité sans attendre (3 h, ou 1 h pour la Finance) : dans la console du navigateur, `localStorage.setItem('investally:inactivite:essai-minutes', '3')` puis recharger (poste local seulement ; voir la fiche 65).
- **Seconde pile jetable à côté de la pile habituelle** (captures, essais destructifs) : `INVESTALLY_PLATEFORMES_PORT_DECALAGE=100` décale tous les ports (comptes 3101, RH 3102, Administration 3103, Finance 3104, base 54440), avec un `INVESTALLY_PLATEFORMES_HOME` distinct. La pile habituelle n'est pas touchée.
- Série de captures de référence (charte de tests, § 8) : `node scripts/captures-plateformes.mjs --partie rh`, puis `--partie administration`, sur une pile **neuve** (`--rh` et `--admin` pour d'autres adresses) ; captures dans `docs/accessibilite/cpt-*-captures/`, enrôlement du second facteur jamais capturé.
- Audit d'accessibilité : `node scripts/a11y-audit-plateformes.mjs --compte <compte de démonstration sans second facteur>` pour la RH, `node scripts/a11y-audit-plateformes.mjs --application administration` pour l'Administration (administrateur local, sur une pile neuve : le script enrôle le second facteur).

## Ce que fait la commande
1. Génère les secrets locaux (une fois) dans `C:\dev\investally\investally-local\secrets.json`.
2. Compile l'API et l'interface (long la première fois seulement).
3. Démarre PostgreSQL (données dans `..\investally-local\pgdata`), applique les migrations, crée rôles et permissions.
4. Crée `admin@investally.test` si aucun utilisateur n'existe : mot de passe aléatoire **affiché une seule fois**.
5. Avec `--demo` : un compte par rôle, puis le **jeu de données de démonstration** : 40 entreprises fictives (banques, fintechs, assurances, gestion de patrimoine, bourse, télécoms, industries, PME) réparties entre `compte1`, `compte2` et `compte3`, avec leur vie commerciale sur douze mois : contacts, facilitateurs et commissions, offres, décharges, relances (faites, à venir, en retard), rendez-vous (tenus, annulés, à venir), opportunités à toutes les étapes (perdues, gagnées, dérogations), agréments (demandé, reçu, honoré, expiré, annulé, payeur tiers) et ambassadeurs. Les données sont **entièrement fictives** et passent par les vrais cas d'usage ; le chargement est **rejouable sans doublon** (commande seule : `node apps/api/dist/src/cli/seed-demo.js` après la compilation).
6. Démarre l'API puis l'interface et affiche les adresses.

## Utiliser
- Interface : `http://127.0.0.1:3000` · API (Swagger) : `http://127.0.0.1:3001/api/docs`.
- Première connexion de **chaque** compte : scanner le QR code avec l'application TOTP (MFA obligatoire).
- Changer de rôle : se déconnecter, se reconnecter avec un autre compte.
- E-mails : aucun n'est envoyé ; les liens d'invitation et de réinitialisation sont dans `..\investally-local\logs\api.log`.

## Comptes de démonstration (domaine `demo.investally.test`)
| Rôle | Adresse |
|---|---|
| Super administrateur | `admin@investally.test` |
| Direction | `direction@` |
| Responsable commercial | `commercial@` |
| Chargés de compte (3) | `compte1@`, `compte2@`, `compte3@` (responsable : `commercial@`) |
| Responsable Investudy | `investudy@` |
| Formateur | `formateur@` (responsable : `investudy@`) |
| Support, Finance, RH, Fiscalité | `support@`, `finance@`, `rh@`, `fiscalite@` |

Mots de passe : `..\investally-local\demo-accounts.json` (local, hors dépôt, aléatoires, interdits en production).

## Commandes courantes
| Action | Commande |
|---|---|
| Arrêter (données conservées) | `Ctrl+C` dans la console |
| Relancer | même commande (rapide, sans doublon) |
| Recompiler après mise à jour du code | ajouter `--rebuild` |
| Changer de seed | `reset` (taper OUI) puis relancer avec `--seed=<nom>` |
| API seule, sans interface | ajouter `--sans-interface` |
| Interface en mode développement | ajouter `--dev` (non testé) |
| Version V1 de l'API (connexion et RH seulement) | ajouter `--version-rh` |
| Démarrer aussi l'application RH (port 3002) | ajouter `--avec-rh` |
| Tout effacer | `node scripts/local-stack.mjs reset` (taper OUI) |
| Autre dossier de données | variable `INVESTALLY_LOCAL_HOME` |
| Autres ports | `LOCAL_DB_PORT`, `LOCAL_API_PORT`, `LOCAL_WEB_PORT`, `LOCAL_HR_PORT` |
| Autre dossier pour les données réelles de l'organisation | variable `ORGANISATION_DATA_DIR` (seeds `organisation`, `organisation-complete`) |

## Valider la qualité sans la pile
```powershell
pnpm.cmd run ci                           # types, architecture, tests unitaires (« pnpm ci » sans « run » réinstalle les dépendances)
node apps/api/scripts/test-db.mjs          # intégration de l'application d'origine, base jetable (port 54329)
node apps/comptes-api/scripts/test-db.mjs  # service des comptes (54330)
node apps/rh-api/scripts/test-db.mjs       # API RH (54331)
node apps/finance-api/scripts/test-db.mjs  # API Finance (54332)
```
Si un port est occupé, définir `TEST_DB_PORT`. `pnpm run ci` contrôle aussi la mise en forme (Prettier) et ESLint (D106) ; `pnpm format` corrige la mise en forme.

## Scénarios à parcourir
1. Premier administrateur : connexion, enrôlement MFA, déconnexion, reconnexion.
2. Invitation d'un collaborateur (lien dans `api.log`), activation, droits selon le rôle.
3. Entreprises : liste ; `compte1` ne voit que les siennes, `compte2` les autres.
4. Contacts et offres : ajouter un contact à une entreprise de `compte1`, créer une offre, la déposer, enregistrer la décharge signée (PDF, PNG ou JPG), puis accepter, refuser ou retirer l'offre (motif obligatoire pour le retrait).
5. Relances : depuis le menu d'une offre déposée, planifier une relance (jamais dans le passé, trois au plus par offre), la terminer avec un résultat ; retirer l'offre annule les relances à faire.
6. Agenda : « Planifier un rendez-vous » depuis une offre ou une fiche d'entreprise ; planifier deux rendez-vous qui se chevauchent (un avertissement s'affiche, sans blocage) ; essayer les vues Jour, Semaine et Mois ; reporter, marquer tenu (une fois l'heure venue) et annuler, en laissant le texte obligatoire vide pour voir le refus.
7. Documents d'une entreprise ou d'une offre : envoi, nouvelle version, téléchargement, archivage.
8. Sessions actives : historique et révocation des autres sessions.
9. Opportunités : « Nouvelle opportunité » depuis la fiche d'une entreprise ; faire avancer d'étape en étape ; essayer l'accord de principe sans rendez-vous décideur tenu (refus, puis dérogation du Responsable commercial avec justification) ; clore perdue (motif obligatoire) ou gagnée (Responsable commercial).
10. Statut et responsable d'une entreprise : sur la fiche, marquer « contactée » puis « qualifier » (refus sans contact) ; en Responsable commercial, « Changer de responsable » (équipe seulement, confirmation) ; observer les colonnes « Responsable » et « Valeur » du tableau des entreprises.
11. Agrément : sur une opportunité à l'accord de principe, « Enregistrer un agrément » depuis la fiche (montant et/ou places, document signé) ; l'entreprise devient « Cliente » ; déclarer expiré ou annuler (motif) en Responsable commercial ; **honorer (constater le paiement) en Finance** ; case « La promesse n'est pas encore signée » pour un agrément seulement demandé (puis « Déclarer reçu »), payeur tiers facultatif ; la réattribution d'une entreprise redemande un code si le dernier a plus de 10 minutes.
12. Portée et droits : `compte2` ne voit rien de `compte1`, `commercial@` voit son équipe, `direction@` lit sans écrire ; tout accès hors périmètre répond « introuvable ».

## Limites connues
- Application d'origine : identité et accès, module commercial complet (entreprises, contacts, offres, décharges, relances, agenda, opportunités, agréments, ambassadeurs, commissions), documents, Investudy complet (catalogue, sessions, apprenants, présences, évaluations, certificats) et RH intégrée (gelée, D88). Plateformes séparées : identité commune, Administration, RH ; Finance au stade du noyau comptable (R1 presque terminé ; tiers, dépenses et trésorerie en R2 à R4). Pilotage, stocks et Assets arrivent ensuite.
- La démonstration (`--seed=demo`) de l'application d'origine charge le module commercial (voir l'étape 5), le catalogue et des sessions Investudy avec apprenants et inscriptions, et des données RH (absences, présences). **La Finance et le reporting n'y ont pas de données** : la démonstration de la Finance est dans la pile des plateformes séparées. Aucun document, contrat, attestation, facture ni fichier joint n'est généré.
- Rappels de rendez-vous : aucun envoi (ni e-mail ni notification) ; synchronisation Outlook absente.
- E-mails : aucun envoi réel, dans aucune des deux piles (journal local seulement).
- Non testé : `--dev`. L'enrôlement du second facteur dans un navigateur a été pratiqué sur la pile des plateformes séparées (recettes des lots CPT et Finance). Node 22 : testé le 2026-10-29 (183 tests d'intégration et 159 tests de l'interface réussis, voir « Node 22 » ci-dessous).
- Docker : non utilisé sur le poste local (D95). Les compositions de production (`deploy/`, `deploy/plateformes/`) sont écrites mais **jamais essayées en entier** : l'essai d'ensemble (CPT-5) attend le serveur de préproduction.

## Node 22 (sans toucher aux autres projets)
Le projet vise **Node 22 LTS** (`.nvmrc`, intégration continue). Si votre machine a une autre version (l'application affiche alors un avertissement), installez **fnm**, un gestionnaire de versions qui garde plusieurs Node côte à côte :

```bash
winget install --id Schniz.fnm -e
```

Rouvrez ensuite le terminal, puis :

```bash
fnm install 22
```

Lancer l'application avec Node 22, depuis la racine du dépôt (sans rien modifier d'autre) :

```bash
fnm exec --using=22 node scripts/local-stack.mjs
```

Les dépendances déjà installées restent valables (aucune réinstallation). Les autres projets continuent d'utiliser votre Node habituel : la version 22 ne s'applique qu'à la commande ci-dessus. Pour changer de version dans tout un terminal : `fnm use 22` (lit `.nvmrc`).

**Vérifié le 2026-10-29** sous Node 22.23 : 183 tests d'intégration (base PostgreSQL réelle, hachage des mots de passe compris) et 159 tests de l'interface réussis.


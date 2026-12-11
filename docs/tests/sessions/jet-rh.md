# Fiche de test — Jet RH — lancer les différentes versions (CRM, D, A, développement, compilation, qualité)

| | |
|---|---|
| **Session** | `jet-rh` (branche `sprint/pp-rh-jet`, PR #106) |
| **Recette de référence** | Aucune recette de lot : c'est un jet à montrer à la RH. Décision : [ARBITRAGE-JET-RH](../../cadrages/rh/ARBITRAGE-JET-RH.md) (« A et D », 2026-12-03) ; présentation : [JET-RH-PRESENTATION](../../cadrages/rh/JET-RH-PRESENTATION.md) |
| **Étiquette** | Aucune tant que le jet n'est pas validé |
| **Contexte** | D82 (connexion commune, une session par plateforme), D81 (RH V1 : organigramme et absences), D191 (contrats, parcours, présences non repris), dette D193 à D199 |
| **Écrans concernés** | Application CRM (`apps/web`, port 3000) ; application RH (`apps/hr-web`, port 3002) : connexion, MFA, annuaire, personnel, fiche employé, organigramme, absences |

*Fiche de la [charte de tests](../../CHARTE-DE-TESTS.md) pour **lancer soi-même** chaque version du jet. La colonne « Exécuté » dit ce qui a été réellement lancé le 2026-12-03 (sur un dossier de données jetable, seed `demo`, puis pile arrêtée) et ce qui est seulement écrit.*

## Avant de commencer
- Ouvrir **PowerShell à la racine du dépôt**, sur la branche du jet (ou sur `main` une fois la PR fusionnée).
- Dépendances : `pnpm install --frozen-lockfile` (obligatoire la première fois : nouveaux `packages/ui` et `apps/hr-web`).
- Node 22 recommandé (le projet le vise ; Node 26 affiche un avertissement mais fonctionne). Sans changer de version globale : préfixer les commandes `node` par `fnm exec --using=22`.
- **Seed `demo` uniquement** : il est entièrement fictif. Les seeds `organisation` contiennent les vraies fiches du personnel et ne servent pas à ce jet.
- **Reset** (`node scripts/local-stack.mjs reset`, taper OUI) : seulement si l'environnement local a déjà été chargé avec un **autre seed** que `demo`. Jamais nécessaire pour passer d'une version du jet à l'autre (même base, même seed).
- **Rebuild** : ajouter `--rebuild` **une fois**, au premier lancement après la récupération du jet. La pile ne recompile l'interface CRM d'elle-même que si l'adresse de l'API change : sans `--rebuild`, une ancienne compilation (d'avant `packages/ui`) resterait servie. L'application RH, jamais compilée, l'est automatiquement au premier `--avec-rh`.

### Adresses et ports
| Service | Adresse | Variable pour changer le port |
|---|---|---|
| Application CRM | `http://127.0.0.1:3000` | `LOCAL_WEB_PORT` |
| Application RH (`--avec-rh`) | `http://127.0.0.1:3002` | `LOCAL_HR_PORT` |
| API (documentation Swagger) | `http://127.0.0.1:3001/api/docs` | `LOCAL_API_PORT` |
| Base PostgreSQL locale | `127.0.0.1:54330` | `LOCAL_DB_PORT` |
| Journaux | `..\investally-local\logs\` (`api.log`, `web.log`, `hr-web.log`) | `INVESTALLY_LOCAL_HOME` |

### Comptes fictifs (domaine `demo.investally.test`)
| Compte | Sert à |
|---|---|
| `rh@` | Tout le volet RH : annuaire, personnel, organigramme, soldes, paramètres des congés |
| `commercial@` | Approuver les absences de ses collaborateurs directs (deux demandes attendent) |
| `compte1@` | Demander un congé en tant qu'employé |
| `direction@` | Lecture de toute l'équipe |

**Mots de passe : jamais dans le dépôt.** Ils sont affichés au premier chargement du seed et conservés dans `..\investally-local\demo-accounts.json`. Pour les lire :
```powershell
Get-Content ..\investally-local\demo-accounts.json | ConvertFrom-Json | Format-Table role, email, password
```
Première connexion de chaque compte : enrôler le second facteur (QR code dans une application d'authentification).

## Deux pièges à connaître
1. **Cookie de session partagé en local entre 3000 et 3002** (D196) : les deux applications sont servies par le même hôte `127.0.0.1`, et un cookie ne distingue pas les ports. **Se connecter (ou se déconnecter) sur l'une remplace la session de l'autre.** Pour avoir deux comptes ouverts à la fois, utiliser deux navigateurs ou une fenêtre privée. Ce n'est pas un défaut du test : c'est la limite connue du jet, qui disparaîtra avec un nom d'hôte par plateforme.
2. **`pnpm ci` n'est pas la commande qualité** (D199) : avec pnpm 12, `pnpm ci` est la commande intégrée qui **supprime et réinstalle tous les `node_modules`**. La commande qualité du dépôt est **`pnpm run ci`**.

## Cas à lancer
Chaque cas se termine par **l'arrêt de la pile** : `Ctrl+C` dans la console qui l'a lancée (les données sont conservées). Vérifier ensuite que plus rien n'écoute :
```powershell
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -in 3000,3001,3002,54330
```
(aucune ligne attendue).

| N° | Cas | Commande PowerShell (racine du dépôt) | Résultat attendu | Exécuté le 2026-12-03 | Résultat (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| 1 | **CRM seul**, comme aujourd'hui | `node scripts/local-stack.mjs --seed=demo` (premier lancement après récupération du jet : ajouter `--rebuild`) | « Prêt » ; seule l'adresse `:3000` est annoncée ; tous les modules du CRM présents dans le menu ; connexion avec MFA ; le port 3002 ne répond pas | Écrit seulement (le CRM sur 3000 a été vérifié dans les cas 3 et 4 : connexion avec MFA, accueil, approbations) | ☐ | |
| 2 | **Option D** : version V1 (`RELEASED_DOMAINS=iam,hr`) | `node scripts/local-stack.mjs --seed=demo --version-rh` | « Prêt … — version V1 (connexion et RH seulement) » ; sur `:3000`, le menu ne montre que « Ressources humaines » (contrats, parcours, présences compris : ce sont les écrans actuels) ; `/companies` affiche « Prévu pour les prochaines mises à jour » ; l'API répond 404 à `/api/v1/companies` et 401 à `/api/v1/hr/directory` sans connexion | ✔ Exécuté : menu RH seul, page « prochainement », 404 et 401 constatés | ☐ | |
| 3 | **Option A** : application RH séparée | `node scripts/local-stack.mjs --seed=demo --avec-rh` | « Prêt … — avec l'application RH » ; `:3002` titrée « Investally RH » ; menu Annuaire, Personnel (RH et Direction seulement), Organigramme, Absences et congés ; aucune autre plateforme listée ; connexion avec MFA ; organigramme de 10 personnes fictives ; « Demander une absence » enregistre la demande ; elle apparaît « En attente » chez `commercial@` (sur 3000 ou 3002) ; thèmes clair et sombre ; `:3000` fonctionne toujours | ✔ Exécuté : parcours complet sur 3002 (enrôlement puis vérification MFA, organigramme, demande de congé, thèmes) et connexion sur 3000 | ☐ | |
| 4 | **D et A ensemble** (permis) | `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` | « Prêt … — version V1 (connexion et RH seulement) — avec l'application RH » ; `:3000` en mode V1 (cas 2) et `:3002` comme au cas 3 ; c'est la combinaison prévue pour la présentation à la RH | ✔ Exécuté : 3000 et 3002 répondent, organigramme affiché sur 3002, 404 sur les entreprises et 401 sur la RH côté API | ☐ | |
| 5 | **Mode développement** (rechargement à chaud) | `node scripts/local-stack.mjs --seed=demo --dev --avec-rh` (ou `--dev` seul pour le CRM) | Aucune compilation de production ; premier affichage de chaque page plus lent (compilation à la volée) ; même comportement que les cas 1 et 3 ; petit badge « N » de Next.js en bas à gauche. **Après l'arrêt** : `next dev` modifie `next-env.d.ts` et crée un `AGENTS.md` dans chaque application, à ne pas commiter (voir ci-dessous) | ✔ Exécuté avec `--avec-rh` : 3000 et 3002 répondent, page des absences chargée sur 3002 ; `--dev` seul non lancé | ☐ | |
| 6 | **Compilation seule** de chaque application | `pnpm --filter @investally/crm-web build` puis `pnpm --filter @investally/hr-web build` | Chacune se termine par « Compiled successfully » et la liste des routes (41 pages statiques pour le CRM, 15 pour la RH), sans erreur | ✔ Exécuté : les deux compilations passent | ☐ | |
| 7 | **Qualité** (types, architecture, tests) | `pnpm run ci` | Code de sortie 0 ; « no dependency violations found » ; tests du CRM, de l'application RH et de l'API tous verts | ✔ Exécuté sur la branche du jet : vert | ☐ | |

### Après le mode développement (cas 5)
`next dev` réécrit `next-env.d.ts` et génère un fichier `AGENTS.md` dans `apps/web` et `apps/hr-web`. Pour revenir à un arbre propre :
```powershell
git checkout -- apps/web/next-env.d.ts apps/hr-web/next-env.d.ts
Remove-Item apps/web/AGENTS.md, apps/hr-web/AGENTS.md -ErrorAction SilentlyContinue
```

## Écarts constatés
| Date | Vérification | Description | Défaut ouvert (D…) |
|---|---|---|---|
| 2026-12-03 | 3 | Avant correctif, l'application RH se titrait « Investally CRM » et son fil d'Ariane renvoyait à « Vue d'ensemble » ; corrigé dans la PR (`PlatformProvider`) | — |
| 2026-12-03 | 3, 4 | Session partagée entre 3000 et 3002 en local (piège 1) | D196 |
| | | | |

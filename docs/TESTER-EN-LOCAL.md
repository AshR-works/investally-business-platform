# Tester en local : aide-mémoire

*Une page pour lancer et vérifier la plateforme sur son poste. Le détail est dans le [guide d'exécution locale](GUIDE-EXECUTION-LOCALE.md) ; la définition de « terminé » d'un lot est dans la [charte de tests](CHARTE-DE-TESTS.md).*

Toutes les commandes se lancent depuis la racine du dépôt, avec Node 22. Sur un clone neuf, ou après une mise à jour qui ajoute des applications, lancer une fois `pnpm install --frozen-lockfile`, puis générer l'accès à la base de chaque API : `pnpm --filter @investally/crm-api prisma:generate`, puis `pnpm --dir apps/comptes-api run prisma:generate`, `pnpm --dir apps/rh-api run prisma:generate` et `pnpm --dir apps/finance-api run prisma:generate`. `pnpm run typecheck` doit ensuite passer sans erreur.

## 1. Essayer les écrans (données de démonstration)
| Je veux… | Commande | Adresses |
|---|---|---|
| Les **plateformes séparées** : RH, Administration, Finance, service des comptes | `node scripts/plateformes-local.mjs --seed=demo` | RH `http://127.0.0.1:3002` · Administration `http://127.0.0.1:3003` · Finance `http://127.0.0.1:3004` |
| L'**ancien CRM complet** (commercial, Investudy, RH intégrée) | `node scripts/local-stack.mjs --seed=demo` | `http://127.0.0.1:3000` |
| Repartir de zéro | même commande suivie de `reset` (taper OUI), puis relancer | |

- Les deux piles utilisent le port 3001 : on lance **l'une ou l'autre**, pas les deux.
- **Ctrl+C** arrête tout ; les données sont gardées pour la fois suivante. Après une mise à jour du code (`git pull`), relancer la même commande suffit : la pile recompile ce qui a changé et donne aux comptes de démonstration les rôles apparus depuis (D227). `--rebuild` force la recompilation de tout.
- La première fois, la pile se crée seule (2 à 3 minutes) ; rien n'est à préparer à la main.
- **Toujours `--seed=demo`** pour essayer : les seeds `organisation` portent les vraies fiches du personnel.

## 2. Se connecter
Les mots de passe sont générés par la pile, **jamais écrits dans le dépôt** : ils sont dans le dossier de la pile (`investally-plateformes-local`, à côté du dépôt, pour les plateformes séparées), fichiers `administrateur.json` (administrateur local) et `demo-accounts.json` (un compte par rôle). Dans ce dernier, chaque compte porte un champ `info` : les applications où il entre, leur adresse et ce qu'il peut y faire. La pile le recalcule à chaque lancement à partir du catalogue des droits, sans changer les mots de passe ; il revient donc tout seul après un `reset`. À la première connexion, chaque compte enrôle une application d'authentification (second facteur).

| Compte (`@demo.investally.test`) | Pour essayer |
|---|---|
| administrateur local, `admin2@` | Administration : comptes, droits, exports, validation à deux (page « Demandes ») |
| `superviseur@` | Supervision en lecture seule |
| `secours@` | Compte de secours : sa connexion déclenche le bandeau rouge et l'e-mail d'alerte |
| `direction@`, `rh@`, `commercial@` (manager d'équipe), `compte1@`… | RH : annuaire, organigramme, absences, présences |
| `finance@`, `comptable@`, `controle@`, `saisie@`, `demandeur@`, `approbateur@` | Finance : connexion, accueil, rôles (voir ci-dessous) |

Les e-mails ne partent pas : ils sont écrits dans le journal du service des comptes (dossier `logs` de la pile).

### Ce qu'on peut essayer dans la Finance
L'application Finance n'est encore qu'un **squelette** (D100) : **aucun écran comptable** (pièces, journaux, dépenses), en attente des pièces P1 à P4 du responsable des affaires financières. Il n'y a donc pas de parcours métier à y faire. On peut vérifier, en suivant la [fiche d'écran 71](tests/interfaces/71-accueil-finance.md) :
- la **connexion** (avec second facteur), l'**accueil**, les rôles et droits affichés, pour chacun des six comptes ci-dessus (`finance@` cumule plusieurs rôles) ;
- le **refus d'entrée** : un compte sans rôle Finance (`rh@`, `compte1@`…) ne peut pas y entrer ;
- la **séparation des sessions** : se connecter à la Finance n'ouvre pas la RH, et inversement ;
- l'**inactivité** : avertissement puis déconnexion, comme dans les autres applications ;
- **Mon compte** (lien en bas du menu, dans les trois applications) : mot de passe, codes de secours, sessions de toutes les plateformes ([fiche 72](tests/interfaces/72-mon-compte-plateformes.md)).

Une pile créée **avant le 2026-12-12** (Finance, D100) n'a pas les comptes Finance et `finance@` y est refusé (« Identifiants invalides »). Mettre le code à jour puis relancer la même commande : depuis la correction D227, la pile recompile et complète les comptes (rôles ajoutés, tracés dans l'audit), sans `reset` ni perte des enrôlements du second facteur.

Le **bandeau rouge d'intégrité** (D104) ne s'affiche pas sur la pile de démonstration : il porte sur les dossiers comptables, et aucun écran ne permet encore d'en créer ; la tâche de nuit qui contrôle la chaîne ne tourne pas non plus en local (elle est prévue sur le serveur Finance). L'équipe technique l'a vérifié en préparant un dossier directement dans la base locale (scénarios 10 à 12 de la fiche 71) ; ce n'est pas un essai à faire sans elle.

## 3. Vérifier la qualité (sans lancer la pile)
| Contrôle | Commande | Durée indicative |
|---|---|---|
| Types, architecture et tous les tests unitaires | `pnpm run ci` (avec `run` : `pnpm ci` seul réinstalle les dépendances) | 5 à 10 min |
| Intégration du service des comptes | `node apps/comptes-api/scripts/test-db.mjs` | environ 10 min |
| Intégration de l'API RH | `node apps/rh-api/scripts/test-db.mjs` | quelques minutes |
| Intégration de l'API Finance | `node apps/finance-api/scripts/test-db.mjs` | quelques minutes |
| Intégration de l'ancien CRM | `node apps/api/scripts/test-db.mjs` | 15 à 20 min |
| Accessibilité d'une application (pile lancée et **neuve**) | `node scripts/a11y-audit-plateformes.mjs --application administration` (ou `rh`) | environ 8 min |
| Tests de mutation d'un lot | `python scripts/mutants/<lot>.py` | 30 min et plus |

Chaque test d'intégration crée une **base jetable**, puis l'efface : jamais la vraie base. Si un port est déjà pris, définir `TEST_DB_PORT` (ports par défaut : CRM 54329, comptes 54330, RH 54331, Finance 54332).

## 4. En cas de souci
- « port occupé » : une autre pile tourne encore ; l'arrêter (Ctrl+C dans sa fenêtre).
- Après une modification de `packages/acces`, `noyau` ou `audit` : `pnpm build:packages`, car les services lisent la version compilée.
- Un test lancé seul ne recompile pas ces paquets ; `pnpm run ci` le fait.

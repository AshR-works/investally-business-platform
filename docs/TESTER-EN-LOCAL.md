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
L'application Finance a cinq écrans comptables : **Dossier et exercices** (R1b-2), **Écritures** (saisie, validation et contrepassation, R1c, D111), **Éditions** (balance, grand livre, journal, R1d), **Plan de comptes** (R1b-1, D109, D116) et **Codes de taxe**, en lecture seule (R1e-1b, D118). Il n'y a ni clôture, ni journaux, ni dépenses, qui attendent les pièces P1 à P4 du responsable des affaires financières. On peut vérifier, en suivant la [fiche d'écran 71](tests/interfaces/71-accueil-finance.md) :
- la **connexion** (avec second facteur), l'**accueil**, les rôles et droits affichés, pour chacun des six comptes ci-dessus (`finance@` cumule plusieurs rôles) ;
- le **refus d'entrée** : un compte sans rôle Finance (`rh@`, `compte1@`…) ne peut pas y entrer ;
- la **séparation des sessions** : se connecter à la Finance n'ouvre pas la RH, et inversement ;
- l'**inactivité** : avertissement puis déconnexion, comme dans les autres applications ;
- **Mon compte** (lien en bas du menu, dans les trois applications) : mot de passe, codes de secours, sessions de toutes les plateformes ([fiche 72](tests/interfaces/72-mon-compte-plateformes.md)) ;
- le **dossier et ses exercices** (menu « Dossier et exercices ») : identité du dossier, exercice de l'année et ses douze périodes ; avec `finance@` (responsable financier), « Ouvrir l'exercice suivant » ([fiche 74](tests/interfaces/74-exercices-finance.md)). Un exercice ouvert ne se supprime pas : repartir d'une pile neuve pour rejouer l'ouverture ;
- les **écritures** (menu « Écritures ») : avec `saisie@`, `comptable@` ou `finance@` (RAF, D128), « Nouvelle pièce » dans un des journaux AC, VE, BQ1, CA, OD ; totaux et anomalies affichés pendant la saisie, bouton « Équilibrer sur 521000 » pour les journaux de trésorerie ; modification et suppression d'un brouillon. **Saisie rapide** (R1f-1) : compte cherché par numéro ou libellé, calculs dans les montants (« 250k », « 250000*19,25% »), « = » pour le solde, Entrée champ suivant, Inser nouvelle ligne, Ctrl+Entrée enregistrer, F2 nouvelle pièce depuis tout écran, « Dupliquer » une pièce, taxe depuis un montant TTC. **Validation** (R1c-2) par `comptable@` ou `finance@`, jamais par la personne qui a saisi ou modifié la pièce : la pièce reçoit son numéro (`BQ1-2026-000001`) et ne se modifie plus. **Contrepassation** d'une pièce validée par `saisie@` ou `comptable@` : un brouillon inverse, validé ensuite par une autre personne. Les autres comptes Finance consultent seulement ([fiche 75](tests/interfaces/75-ecritures-finance.md)). Une pièce validée ne se supprime pas : repartir d'une pile neuve pour rejouer le jeu d'essai ;
- **Accueil et choix de la société** (G-c, D124, D125) : la pile crée la société rattachée fictive « Investudy (démonstration) » et donne la portée groupe à `finance@` ; avec lui, la liste « Société » de l'en-tête propose « Groupe Investally » et chaque société, et l'accueil montre « À faire », les modules par rubrique et, en vue groupe, une carte par société ; `saisie@` et `comptable@` n'ont qu'Investally, donc pas de liste ([fiche 71](tests/interfaces/71-accueil-finance.md), scénarios 14 à 20).
- **Éditions provisoires** (D128, RAF-2) : écran « Éditions », cocher « Inclure les brouillons (édition provisoire) » : les brouillons du dossier entrent dans la balance, le grand livre et le journal, marqués « Brouillon » ; les exports portent « provisoire » dans leur nom et la mention « PROVISOIRE » ([fiche 76](tests/interfaces/76-editions-finance.md), scénarios 15 à 19).
- **« Corriger la pièce »** (D128) : sur une pièce validée, avec `finance@`, `saisie@` ou `comptable@` : la contrepassation et la pièce corrigée sont créées en brouillon, la seconde s'ouvre pour être modifiée ; les deux se valident par une autre personne ([fiche 75](tests/interfaces/75-ecritures-finance.md), scénarios 29 et 30). `finance@` crée aussi les comptes du plan (« Nouveau compte ») ;
- les **éditions** (menu « Éditions », les six comptes) : balance générale, grand livre et journal d'une période, sur les pièces validées ; « Exporter en CSV », « en PDF » (report de page, numéros de page) ou « en Excel » avec `comptable@` ou `finance@` ; « Imprimer » pour une impression rapide ([fiche 76](tests/interfaces/76-editions-finance.md)) ;
- les **sociétés du groupe** (G-a, G-b, D124, D126, D127) : la pile n'a qu'une société, Investally, que tous les comptes Finance gardent sans habilitation. Avec `admin2@` ou `secours@`, menu « Sociétés du groupe » : « Nouvelle société » (copie du plan, des journaux et des codes de taxe d'Investally, premier exercice ouvert), « Fiche » d'identité, « Nouvelle habilitation » (chercher `comptable` par exemple, puis une société ou tout le groupe) et « Retirer » ([fiche 78](tests/interfaces/78-societes-du-groupe-finance.md)). Une personne habilitée sur la nouvelle société n'y voit plus qu'elle ; une création ne s'annule pas : repartir d'une pile neuve pour rejouer ;
- le **plan de comptes** (menu « Plan de comptes », les six comptes) : filtre par classe, recherche par numéro ou libellé ; avec `admin2@` (administrateur des comptes, qui entre aussi dans la Finance pour cela, D116), le bouton « Nouveau compte » ([fiche 73](tests/interfaces/73-plan-comptable-finance.md)).
- les **codes de taxe** (menu « Codes de taxe ») : avec un rôle Finance (pas `admin2@`, qui n'a pas le droit `finance.taxes.read`), la liste et le taux en vigueur à une date, le filtre par sens, la recherche et le détail des versions datées ; avec `finance@` (responsable financier), la **tenue** : « Nouveau code », « Nouveau taux daté », désactiver ou réactiver un code et régler la tolérance de la taxe (R1e-3, D121, D122) ; il faut d'abord déposer un classeur `codes-de-taxe.csv` fictif dans le dossier de la pile, hors du dépôt, ou indiquer son chemin dans `FINANCE_TAXES_FICHIER` ; une cellule « Centimes additionnels » se remplit (0 plutôt que vide) ([fiche 77](tests/interfaces/77-codes-taxe-finance.md)).

**Plan de comptes du RAF, validé (D110, D116).** Avec `--seed=demo`, la pile crée un dossier fictif « Investally (démonstration) » et l'exercice de l'année ; après l'import du plan, elle ajoute les six comptes de D111 (caisse 571000, mobile money 552000, 443300, 445400, AIR retenu 447200, 447800 ; 447100 est la redevance COSUMAF du plan du RAF, D116) et les journaux AC, VE, BQ1 (sur 521000), CA (sur 571000) et OD (R1c-1). Sans plan, BQ1 attend son compte 521000 et n'est pas créé. Le plan n'est **pas** dans le dépôt (public) : le plan retenu est le **plan SYSCOHADA reçu le 11 décembre** (D110), dont les numéros sont complétés à six chiffres par des zéros (101 devient 101000, 1061 devient 106100). Il faut un fichier **CSV (séparateur point-virgule)** avec au moins les colonnes Numéro et Libellé ; Collectif, Lettrable et Actif sont lues si elles sont présentes, sinon les comptes sont non collectifs, non lettrables et actifs. Déposer le fichier sous le nom `plan-de-comptes.csv` dans le dossier de la pile, à côté de `demo-accounts.json`, ou indiquer son chemin dans `FINANCE_PLAN_FICHIER`. Relancer ensuite la même commande. L'import est tout ou rien : une erreur ne change rien et la pile démarre quand même. Un second import met à jour les libellés sans jamais supprimer de compte : une pile qui a déjà reçu un autre plan garde ses comptes en plus du nouveau. Pour repartir d'un plan propre, utiliser une pile neuve (`reset`, après accord). Un fichier placé dans le dépôt est ignoré.

**Écritures de démonstration.** Après les comptes de démonstration, la pile remplit le dossier fictif avec trois mois d'écritures **inventées** (clients A à D, montants ronds, TVA à 19,25 %) : capital, loyer, honoraires, achat d'un ordinateur, salaires, téléphone, frais bancaires, amortissement. Les pièces sont saisies par `saisie@` et validées par `comptable@`, comme à l'écran ; chaque geste est audité. On y trouve aussi une pièce saisie deux fois puis **contrepassée**, dont la contrepassation est validée par `finance@`, et trois **brouillons** à valider avec `comptable@`, dont un déséquilibré pour voir l'anomalie. Avec le plan enrichi des comptes de société de bourse (D114), la pile ajoute un dépôt et une restitution de fonds d'un client, du courtage et la redevance COSUMAF ; sans ces comptes, elle les laisse de côté. Elle n'ajoute rien à un dossier qui a déjà des pièces : pour repartir du jeu complet, créer une pile neuve.

**Jeu d'essai du RAF (D117).** Si un fichier `jeu-essai.csv` est déposé dans le dossier de la pile (ou désigné par `FINANCE_JEU_ESSAI_FICHIER`), **toujours hors du dépôt**, la pile le rejoue **à la place** des écritures de démonstration : chaque pièce est saisie par `saisie@` puis validée par `comptable@`, dans l'ordre du fichier. La pile affiche ensuite le total et vérifie que les numéros obtenus sont ceux du fichier. Format : `piece;date;journal;libelle;compte;debit;credit`, une ligne par ligne d'écriture. Le fichier est refusé en entier si une pièce est déséquilibrée ou si un compte ou un journal manque au dossier : le plan du RAF fait foi. Avec le jeu d'essai provisoire de novembre 2026 (20 pièces) : balance à comparer à celle du RAF, au franc près.

Une pile créée **avant le 2026-12-12** (Finance, D100) n'a pas les comptes Finance et `finance@` y est refusé (« Identifiants invalides »). Mettre le code à jour puis relancer la même commande : depuis la correction D227, la pile recompile et complète les comptes (rôles ajoutés, tracés dans l'audit), sans `reset` ni perte des enrôlements du second facteur.

Le **bandeau rouge d'intégrité** (D104) ne s'affiche pas sur la pile de démonstration : la tâche de nuit qui contrôle la chaîne ne tourne pas en local (elle est prévue sur le serveur Finance), et la pile lance donc un contrôle du dossier de démonstration à chaque démarrage. Le bandeau s'allumerait si la pile restait plus de 48 heures sans redémarrer. L'équipe technique l'a vérifié en préparant un dossier directement dans la base locale (scénarios 10 à 12 de la fiche 71) ; ce n'est pas un essai à faire sans elle.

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

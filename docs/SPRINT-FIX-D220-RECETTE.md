# Correction D220 — Rôle d'exécution des API : recette

*Branche `fix/d220-role-execution` · 2026-12-12 · dette [D220](TECH-DEBT.md) (soldée), nouvelle dette D222 · [gabarits des plateformes](../deploy/plateformes/README.md).*

Les garanties tenues par PostgreSQL (journal d'audit en ajout seul, garanties comptables de R1a-2) sont des déclencheurs : le propriétaire des tables ou un super-utilisateur peut les désactiver. Les gabarits de déploiement connectaient chaque API avec le propriétaire de sa base. Désormais, chaque API se connecte avec un **rôle d'exécution** qui lit et écrit des lignes, et rien d'autre.

## Ce qui change
| Élément | Contenu |
|---|---|
| `deploy/plateformes/commun/postgres/role-api.sql` | Crée ou réaligne le rôle `<base>_api` : connexion seulement, ni super-utilisateur, ni création de base ou de rôle, ni réplication, ni contournement des politiques de ligne, ni héritage, membre d'aucun rôle. Droits : `SELECT, INSERT, UPDATE, DELETE` sur les tables et usage des schémas et séquences, présents **et à venir** (privilèges par défaut du propriétaire). Ni `TRUNCATE`, ni `TRIGGER`, ni `REFERENCES`, ni `CREATE`. Idempotent ; refuse un nom invalide, un mot de passe de moins de 20 caractères et le propriétaire lui-même |
| `deploy/plateformes/commun/postgres/10-role-api.sh` | Lancé par l'image PostgreSQL à la création de la base ; mot de passe passé par variable psql, jamais en ligne de commande |
| Compositions du service des comptes, de la RH et de la Finance | Migrations (et jeu de base du service des comptes) avec le propriétaire ; API avec `comptes_api`, `rh_api`, `finance_api` ; nouvelles variables `*_API_DB_PASSWORD` dans les `.env.example` ; sonde de santé des bases en TCP (le serveur provisoire des scripts d'initialisation n'écoute que sur sa socket) |
| `.env.example` de la Finance | Ajout de `COMPTES_INTERNE_URL` et `COMPTES_SERVICE_TOKEN`, oubliés en R1a-1 |
| CI (tâche `images`) | Syntaxe des trois compositions ; pour la Finance, vraie base PostgreSQL 17, migrations, puis contrôles avec le rôle d'exécution |

## Preuves (dossier de travail, 2026-12-12)
| Contrôle | Résultat |
|---|---|
| Intégration de l'API Finance (base jetable neuve) | **40** réussis, dont **5** nouveaux (`role-execution`) : attributs du rôle après création puis après une seconde passe ; refus des paramètres invalides ; travail réel de l'API avec le rôle (paramétrage, pièce validée avec numéro et chaîne, audit, brouillon supprimé) ; tables créées après le script utilisables, sans `TRUNCATE` ni déclencheur ; quatorze contournements refusés (désactiver ou supprimer un déclencheur, remplacer sa fonction, `session_replication_role`, `TRUNCATE`, création de table ou de schéma, retrait d'une contrainte, élévation du rôle) |
| **Mutants** | `scripts/mutants/d220-role-execution.py` : **10 sur 10 tués**, script intact ensuite. R10 (droit de créer des rôles à la seule création) a imposé de contrôler les attributs juste après la création, avant la seconde passe |
| Variables | Chaque variable obligatoire des trois compositions figure dans son `.env.example` |
| Compositions | Lues avec un lecteur YAML ; **`docker compose config` et l'essai de la base Finance ne sont joués que par la CI** (Docker absent du poste, D95) |

## Limites
- **Service des comptes et RH** : même script, mais leur API n'a pas été exercée avec le rôle d'exécution (aucune requête de leur code ne demande plus que lire et écrire des lignes, d'après une recherche dans le code).
- **Base existante** : le script ne se lance seul qu'à la création ; sur une base plus ancienne, le relancer une fois en propriétaire (README).
- **V1 d'un bloc** non alignée (dette D222).
- La pile locale (`scripts/plateformes-local.mjs`) garde un seul utilisateur par base (développement).

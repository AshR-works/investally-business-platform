# Déploiement des plateformes séparées (cible)

*Créé le 2026-12-08 · décisions [D85](../../docs/QUESTIONS-ET-DECISIONS.md) (une base PostgreSQL par plateforme), D86 (interfaces et comptes), **D87** (un dépôt, boîte d'envoi, audit expurgé, hébergement C) · [ADR-0021](../../docs/adr/0021-identite-commune-et-plateformes-separees.md), [ADR-0022](../../docs/adr/0022-service-des-comptes-separe.md).*

> **État : gabarit cible, non opérationnel.** La version déployable aujourd'hui reste la V1 monolithique : [`deploy/docker-compose.prod.yml`](../docker-compose.prod.yml), voir [`docs/EXPLOITATION-V1.md`](../../docs/EXPLOITATION-V1.md). Ce dossier décrit l'arrivée ; il se remplit au fil du lot des comptes, puis du lot Finance. Rien n'a été démarré : Docker n'est pas installé sur le poste de développement, et la syntaxe a été vérifiée par lecture et analyse YAML seulement.

## Principe (hébergement C)
```
SERVEUR PARTAGÉ                                              SERVEUR FINANCE
 Internet :443                                                Internet :443
     │                                                            │
 aiguilleur (Caddy) ──┬── bord-comptes ──────── comptes-api       aiguilleur (Caddy) ── bord-finance ── finance-api, finance-web
                      ├── bord-administration ─ administration-web                                        │
                      └── bord-rh ──────────── rh-api, rh-web                                          finance-db (interne)
                                                                    /api/v1/auth/* → service des comptes, sur l'autre serveur
 echanges (API seulement, sans Internet) : comptes-api, rh-api
 interne (un par plateforme, sans Internet) : chaque API, son application web et SA base
```
- **Un projet Docker Compose par plateforme** (`name:` en tête de fichier) : chacun démarre, se met à jour et redémarre seul (`docker compose -f rh/compose.yml up -d`).
- **Une base par plateforme** (D85), sur un réseau `interne` sans accès à Internet ni aux autres plateformes.
- **Un seul point d'entrée par serveur**, l'aiguilleur : il publie les ports 80 et 443 et oriente chaque sous-domaine. Aucune API n'est exposée directement.
- **Échanges** (D87, option B) : le réseau `investally-echanges` relie les API, jamais les bases ; c'est par là que passeront la boîte d'envoi et les vérifications auprès du service des comptes.
- **Secrets séparés** (ADR-0022) : la clé privée des jetons et la clé du second facteur ne vivent que dans `comptes/.env` ; les plateformes n'ont que la clé publique.
- **Limites de ressources** par conteneur (`mem_limit`, `cpus`) : valeurs de départ à ajuster quand le serveur sera connu (PP-Q5).
- **Deux rôles par base** (D220) : le propriétaire (`POSTGRES_USER`) sert aux migrations, au jeu de base et aux sauvegardes ; l'API se connecte avec son **rôle d'exécution** `<base>_api` (variable `*_API_DB_PASSWORD`), créé à la création de la base par `commun/postgres/10-role-api.sh` et `role-api.sql` : il lit et écrit des lignes, mais ne peut ni désactiver un déclencheur, ni vider une table, ni créer un objet. Les privilèges suivent les migrations à venir (privilèges par défaut). Sur une base créée **avant** ce script, le relancer une fois en propriétaire.
- **Contrôle d'intégrité de la Finance** (D221, D103) : service `finance-controle` (profil `tools`), lancé chaque nuit par la minuterie `serveur-finance/finance/controle/investally-finance-controle.timer` (à installer dans systemd, comme celle des sauvegardes). Il contrôle la chaîne des écritures de chaque dossier avec le rôle d'exécution de l'API, en laisse la trace en base, et sort en erreur en cas de défaut (`systemctl --failed`, `journalctl -u investally-finance-controle`).
- **Sauvegardes** base par base, avec les scripts de la V1 (`deploy/backup/`), service `*-backup` au profil `tools`.

## Arborescence
| Chemin | Rôle | État |
|---|---|---|
| `serveur-partage/aiguilleur/` | Caddy, réseaux de bord et réseau des échanges | prêt à essayer |
| `serveur-partage/comptes/` | Service des comptes (ADR-0022) et sa base | transition : image de l'API actuelle limitée à `iam` |
| `serveur-partage/administration/` | Application Administration | `apps/admin-web` à créer |
| `serveur-partage/rh/` | API RH, application RH, base RH | `apps/hr-web/Dockerfile` **créé** ; `apps/rh-api` à créer |
| `serveur-finance/aiguilleur/` | Caddy du serveur Finance | gabarit |
| `serveur-finance/finance/` | API, application et base Finance | gabarit jamais essayé ; vraies images du squelette R1a-1 (D100) |

Chaque dossier a un `.env.example` (valeurs fictives) à copier en `.env`, jamais versionné.

## Ordre de démarrage (serveur partagé)
```
cd deploy/plateformes/serveur-partage
docker compose -f aiguilleur/compose.yml     --env-file aiguilleur/.env     up -d   # crée les réseaux
docker compose -f comptes/compose.yml        --env-file comptes/.env        up -d --build
docker compose -f rh/compose.yml             --env-file rh/.env             up -d --build
docker compose -f administration/compose.yml                                up -d --build
```

## Limites connues et travail restant
- **L'API actuelle ne se découpe pas par configuration.** En production, elle exige la clé privée des jetons, la clé du second facteur et un fournisseur d'e-mails ; et le module RH a besoin des comptes dans sa propre base. La séparation réelle passe par le lot des comptes : extraction de `iam` en `apps/comptes-api` (ou équivalent), `apps/rh-api` qui ne vérifie que des jetons, format des jetons, révocation (IW-4).
- **Routes partagées** : la répartition `/api/v1/auth/*` (service des comptes) et `/api/*` (plateforme) est une proposition, à fixer dans le plan du lot des comptes ; le service des comptes devra savoir pour quelle plateforme il ouvre une session.
- **Générateur de secrets** : `deploy/gen-env.mjs` sert la V1 ; un générateur par plateforme (et la copie de la clé publique) est à écrire.
- **Images** : construites sur le serveur (`--build`) comme la V1. Un registre d'images (publication par la CI, versions par plateforme) serait plus sûr : décision à prendre.
- **Liaison entre serveurs** : le serveur Finance joint le service des comptes par une adresse à définir (relais HTTPS ou lien privé de l'hébergeur).
- **Remontée de l'audit et boîte d'envoi** (D87) : le relais n'existe pas encore ; il rejoindra le réseau `echanges`.
- **Sous-domaines et certificats** : PP-Q2 ; **serveur** : PP-Q5 ; **application M365** : PP-Q6.
- À venir sur le serveur partagé : CRM et Assets, sur le même modèle (`bord-crm`, `bord-assets`).

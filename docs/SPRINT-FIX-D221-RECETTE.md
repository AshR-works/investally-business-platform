# Correction D221 — Contrôle d'intégrité de la chaîne : recette

*Branche `fix/d221` · 2026-12-12 · option B ([D103](QUESTIONS-ET-DECISIONS.md)) · dette [D221](TECH-DEBT.md) soldée, nouvelle dette D223.*

La fonction `comptabilite.verifier_chaine` (R1a-2) vérifiait la chaîne des écritures validées, mais rien ne la lançait ni ne gardait son résultat. Désormais, chaque dossier est contrôlé chaque nuit, et le contrôle peut aussi être lancé à la demande ; chaque contrôle laisse une trace en ajout seul et une ligne d'audit.

## Ce qui change
| Élément | Contenu |
|---|---|
| Migration `20261213000000_d221_controle_chaine` | Table `comptabilite.controle_chaine`. À l'insertion, **la base** rejoue la chaîne, compte les pièces validées, date le contrôle et écrit le résultat : ce que l'application fournit (résultat, nombre, date) est remplacé. Une chaîne qui **raccourcit** d'un contrôle à l'autre est un défaut (pièces disparues en fin de chaîne, invisibles pour la chaîne seule). Trace en ajout seul (ni modification, ni suppression, ni `TRUNCATE`) ; auteur obligatoire pour un contrôle manuel, interdit pour un contrôle planifié |
| Droits (`@investally/acces`) | `finance.integrity.run` : `FIN_CONTROLLER`, `FIN_MANAGER` ; `finance.integrity.read` : ces deux rôles et `FIN_ACCOUNTANT` (valeurs par défaut D103, à confirmer) ; libellés dans `finance-web` et le CRM |
| API Finance, module `integrite` | `POST /api/v1/controles-chaine` (lancer, 201 ; dossier inconnu 404) ; `GET /api/v1/controles-chaine?dossierId=&limite=` (du plus récent au plus ancien, 1 à 200). Contrôle et audit dans la même transaction |
| Tâche de nuit | Commande `dist/src/cli/controle-chaine.js` : un contrôle par dossier, une ligne de journal par dossier (identifiants et résultats, aucune donnée comptable), code de sortie 0 conforme, 2 défaut, 3 dossier non contrôlé. Service `finance-controle` (profil `tools`, rôle d'exécution de l'API, D220) et minuterie systemd `investally-finance-controle.timer` (03:30, après la sauvegarde) |

## Preuves (dossier de travail, 2026-12-12)
| Contrôle | Résultat |
|---|---|
| Intégration de l'API Finance (base jetable neuve) | **50 / 50**, dont **10** nouveaux (`controle-integrite`) : dossier intact conforme ; pièce falsifiée trouvée ; trace « conforme » écrite à la main sur une chaîne rompue corrigée par la base (et la date aussi) ; chaîne raccourcie avec compteur ajusté vue comme défaut ; ajout seul et cohérence de l'auteur ; tâche de nuit (origine, audit sans compte ; un dossier en échec n'arrête pas les autres) ; lecture (ordre, filtre, bornes, 400) ; droits des huit rôles ; 404 et 400 sans trace |
| Intégration du service des comptes | **187 / 187** (jeu de base avec les deux nouveaux droits) |
| Unitaires | API Finance 32 (dont la sortie de la tâche de nuit), `@investally/acces` 56 (droits D103), service des comptes 493, RH 249, `finance-web` 8, CRM web 846 |
| Prisma | `prisma migrate diff` sur la base migrée : aucune différence |
| Architecture | `pnpm arch` : aucune violation |
| **Mutants** | `scripts/mutants/d221-controle-chaine.py` : **15 sur 15 tués** (10 sur la migration, 5 sur le service et la route). S5 (« un dossier en échec arrête la tâche ») a d'abord survécu : test ajouté |

## Limites
- **Aucun écran** et **aucune alerte** (dette D223) : un défaut se voit dans la trace (API), le journal d'audit et l'échec de la minuterie.
- La minuterie et le service `finance-controle` ne sont essayés que par la syntaxe de la composition (CI) : Docker est absent du poste (D95).
- La commande de nuit elle-même (démarrage du contexte Nest) n'est pas lancée par un test ; son cas d'usage et son code de sortie le sont.
- Les tests unitaires de `apps/api` ne se lancent pas dans ce dossier de travail (chemin en `.claude`, Jest n'y trouve aucun test) : la CI les joue.

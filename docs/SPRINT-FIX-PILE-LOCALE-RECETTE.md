# Correction D227 — pile locale des plateformes à jour : recette

*Branche `fix/pile-locale-a-jour` · 2026-12-14 · dette [D227](TECH-DEBT.md) ouverte et soldée.*

## Le problème
Le parcours du responsable des affaires financières a échoué sur une pile locale créée le 2026-12-11, avant la Finance (D100). `finance@` était refusé par l'application Finance avec « Identifiants invalides ». Ce message neutre est voulu (D93), mais il cachait la vraie cause. Deux défauts du script `scripts/plateformes-local.mjs` en étaient la cause :
1. **Compilation périmée** : sans `--rebuild`, le script relançait l'ancienne compilation dès qu'elle existait. Le service des comptes du 11 décembre ne connaissait ni les rôles ni les comptes Finance.
2. **Rôles jamais complétés** : un compte de démonstration déjà présent était « laissé tel quel ». Même recompilée, la pile ne donnait pas à `finance@` ses rôles `FIN_MANAGER` et `FIN_SIGNATORY`.

## Ce qui change
| Défaut | Correction |
|---|---|
| Compilation périmée | Chaque compilation (paquets communs, trois API, trois applications web) est datée par une empreinte SHA-256 du code compilé, qui couvre le contenu des fichiers sans `node_modules`, `dist` ni les dossiers de construction. Les empreintes sont gardées dans `compilations.json`, dans le dossier de la pile. À chaque lancement, ce qui a changé est recompilé seul, et la raison s'affiche (« code modifié depuis la dernière compilation »). `--rebuild` force toujours tout. |
| Rôles jamais complétés | `create-demo-users` ajoute à un compte existant les rôles attendus qui lui manquent, dans une transaction, avec une entrée d'audit `ROLE_CHANGE` (`added`, `removed: []`). Aucun rôle n'est jamais retiré : un rôle ajouté à la main depuis l'Administration reste. Le mot de passe et l'enrôlement du second facteur ne changent pas. |

Une pile créée avant cette correction n'a pas de `compilations.json` : tout est recompilé une fois au premier lancement.

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types, architecture, mise en forme, ESLint | sans erreur ni écart |
| Tests | service des comptes **496** (dont 3 nouveaux sur les rôles manquants) ; tests des scripts **29** (dont 3 nouveaux sur l'empreinte, désormais joués par `pnpm test` et donc par la CI) |
| **Mutants** (`scripts/mutants/pile-locale-a-jour.py`) | **5 sur 5 tués** |
| Essai sur une pile jetable (ports décalés de 100, dossier temporaire) | 1. Premier lancement : tout compilé, 19 comptes créés. 2. Rôles Finance retirés de `finance@` en base pour imiter une pile ancienne, une ligne ajoutée au code de l'API Finance, puis relance **sans `--rebuild`** : seule l'API Finance est recompilée ; « Rôles ajoutés à finance@… : FIN_MANAGER, FIN_SIGNATORY » ; audit `ROLE_CHANGE` présent ; la connexion de `finance@` à la Finance répond 200 au lieu de « Identifiants invalides ». |

## Limites
- La pile de l'application d'origine (`scripts/local-stack.mjs`) garde l'ancien fonctionnement (`--rebuild` après une mise à jour) : elle sera retirée au lot CRM.
- Un rôle **retiré** du catalogue n'est pas retiré des comptes de démonstration existants (choix délibéré : jamais de retrait automatique).

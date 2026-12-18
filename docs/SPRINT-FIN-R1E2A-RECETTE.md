# R1e-2a — Taxe portée par les lignes d'écriture (base et API) : recette

*Branche `sprint/fin-r1e2-taxe-lignes` · 2026-12-18 · FIN-FIS-01, RG-TVA-01, 02, 06, 07 · décisions D118 et D120 (valeurs par défaut) · dette D231 partiellement soldée · lot précédent : [R1e-1b](SPRINT-FIN-R1E1B-RECETTE.md)*

Troisième lot des taxes : une ligne d'écriture porte désormais son code de taxe, la version de taux appliquée et la base. La base de données contrôle tout cela à la validation, gèle une version dès qu'une pièce validée l'applique, et fait entrer la taxe dans l'empreinte des pièces. La saisie de la ligne de taxe à l'écran vient avec R1e-2b.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Migration** `20261217120000_r1e2_taxe_lignes` | Colonnes `code_taxe_id`, `code_taxe_version_id`, `base_taxe` sur `ligne` : les trois ou aucune, base strictement positive ; la version appartient au code (clé étrangère composée). **T6** : code du dossier de la pièce ; compte de la ligne = compte de taxe, miroir ou d'attente du code. **T7**, à la validation : code actif et version valable à la date de la pièce (sauf contrepassation), montant = base × taux arrondi au franc, à 1 F près ; un refus n'attribue aucun numéro. **T8** : une version appliquée par une pièce validée ne se corrige plus (taux, décomposition, début), et sa fin ne précède pas la dernière de ces pièces. **G6** : la taxe (code, version, base) entre dans l'empreinte ; une pièce sans taxe garde exactement son empreinte d'avant. |
| **Domaine** | `controlerSaisie` choisit la version valable à la date de la pièce et refuse base invalide, code d'un autre dossier, compte hors du code, code inactif, date sans taux. Une contrepassation garde la version d'origine. `anomalies` signale un montant de taxe à plus d'un franc du calcul, ce qui bloque la validation. `lignesInversees` et `memesLignes` portent la taxe. |
| **API** | `POST` et `PUT /dossiers/:id/pieces` acceptent `taxe: { codeTaxeId, base }` sur une ligne ; le détail d'une pièce rend, par ligne, `taxe: { codeTaxeId, code, versionId, taux « 19,25 », base, montantAttendu }`. L'audit d'une pièce note `lignesDeTaxe`. |
| **Import des taxes** | Refuse, ligne par ligne, de corriger le taux d'une version appliquée ou d'en poser la fin avant la dernière pièce qui l'applique ; poser la fin à cette date ou après reste permis. |
| **Écran de saisie** | Protection seulement : la taxe d'une ligne existante est gardée et renvoyée, pour qu'une modification ne l'efface pas sans prévenir. |

## Preuves (dossier de travail, 2026-12-18)
| Contrôle | Résultat |
|---|---|
| Unitaires de l'API Finance | **151** (dont **5** nouveaux pour la taxe des pièces et **3** pour le gel à l'import). |
| Intégration (base jetable, toute la suite Finance) | **103 / 103**, dont **8** nouveaux (`taxe-lignes`) : saisie et validation (taxe rendue, audit, VE-2026-000001, chaîne intacte, version 2025 au 31/12/2025) ; 19 252 F refusé (anomalie, 409), 19 251 F validé ; refus à la saisie (400) ; T6, T7 et T8 en SQL direct ; T8 par l'import (refus entier, puis nouvelle loi acceptée) ; empreinte d'une pièce sans taxe égale à l'ancienne formule, base falsifiée détectée ; contrepassation en janvier 2026 d'une vente de décembre 2025 (version 2025 gardée, date modifiable, base figée en 400, validée, chaîne intacte). |
| Défaut trouvé par les tests | La contrainte `ligne_taxe_complete` laissait passer un code et une version sans base : `base_taxe > 0` vaut NULL quand la base manque, et un CHECK accepte NULL. Corrigé (`base_taxe IS NOT NULL`) avant le commit. |
| Mutants manuels | Contrôle du montant de T7 retiré : **1 test d'intégration échoue**. Tolérance « > 1 F » changée en « ≥ 1 F » : **1 test unitaire échoue**. Les deux remis en place. |
| `finance-web` | **41 / 41** (taxe d'une ligne existante gardée et renvoyée). |
| Qualité | Types, architecture (aucune violation, 1 077 modules), Prettier et ESLint propres. Unitaires : finance-api 151, accès 57, comptes 496, RH 249, CRM web 864, finance-web 41, hr-web 47, admin-web 26. `apps/api` : `pnpm test` n'y trouve aucun test depuis ce dossier de travail (problème antérieur, lot sans effet sur `apps/api`) ; la CI le rejoue. |

## Limites
- **Pas de saisie de la taxe à l'écran** : on la saisit par l'API ; l'écran qui propose la ligne de taxe calculée vient avec R1e-2b.
- **Valeurs D120 à confirmer** (RAF ; le gel aussi par le RCCI).
- **Sens et comptes d'un code utilisé** restent modifiables par l'import ; seules ses versions appliquées sont gelées.
- **Éditions sans la taxe** : balance, grand livre et journal n'affichent ni code ni base.
- **Codes de taxe autorisés par journal** : non traités.
- **Mutants** : deux mutants manuels ; pas de script versionné dans `scripts/mutants/` (à décider).

## Reconstruction
Nouvelle migration : `pnpm --filter @investally/finance-api prisma:generate`, recompiler l'API Finance, puis redémarrer la pile (`node scripts/plateformes-local.mjs --seed=demo`), qui applique la migration. Les pièces déjà validées gardent leur empreinte.

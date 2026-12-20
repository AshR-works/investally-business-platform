# R1e-2b — Saisie de la ligne de taxe à l'écran : recette

*Branche `sprint/fin-r1e2b-saisie-taxe` · 2026-12-20 · FIN-FIS-01, RG-TVA-01, 02, 07 · décisions D118, D120 (points 7 à 10, valeurs par défaut) · dette D231 soldée · lot précédent : [R1e-2a](SPRINT-FIN-R1E2A-RECETTE.md)*

Quatrième lot des taxes, dans l'application Finance seulement (aucun changement de l'API ni de la base) : la fenêtre de saisie d'une pièce propose la ligne de taxe calculée au franc, et signale pendant la saisie ce que la base refusera à la validation.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Bouton « Ajouter une taxe »** | Après « Ajouter une ligne », pour qui peut saisir et lire les codes de taxe (`finance.taxes.read`) ; jamais sur une contrepassation (lignes figées, taux d'origine). Les codes sont relus à chaque date de pièce : seuls les codes actifs avec un taux à cette date sont proposés ; sans aucun, une aide le dit et le bouton disparaît. |
| **Panneau** | Code (« TVAC — libellé (19,25 %) »), base hors taxe proposée (lignes sans taxe des classes 2, 6 et 7, corrigeable), compte si le code a un compte d'attente, côté (débit pour un achat, crédit sinon). Aide annoncée : sens, taux à la date, taxe arrondie au franc, et pour une taxe pour compte les deux comptes. Refus expliqués : aucun taux, base invalide, taxe nulle, compte fermé à la saisie, pas de compte miroir. |
| **Lignes ajoutées** | Une ligne sur le compte de taxe, au libellé du code, portant la taxe (code, base, taux) ; une taxe pour compte ajoute la ligne miroir du côté opposé. Les lignes vides de la fin sont retirées. Sous la ligne : « Taxe TVAC · 19,25 % sur 100 000 F = 19 250 F » et « Retirer la taxe ». |
| **Contrôle pendant la saisie** | Les anomalies affichées reprennent celles de l'API : montant à plus d'un franc du calcul, code sans taux à la date de la pièce (le taux du code à cette date prime sur celui de la ligne ; une contrepassation garde le sien). |
| **Calcul en entiers** | Taux en dix-millièmes de point et arrondi à la moitié supérieure en `BigInt`, comme l'API : 123 457 F à 19,25 % donnent 23 765 F, sans erreur de virgule flottante. |
| **Envoi** | Seuls `{ codeTaxeId, base }` partent à l'API : la version et le taux sont choisis par l'API et contrôlés par la base (T7). |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| `finance-web` | **48 / 48**, dont **6** nouveaux (calcul, codes proposés, côté et comptes, base proposée, lignes et refus, anomalies, droits et corps envoyé). |
| Navigateur, pile jetable (plan du RAF, classeur de taxes **fictif**), `comptable@` | VE du 15/11/2026, 411000 au débit 119 250, 701000 au crédit 100 000 : base proposée **100 000**, ligne **443100 au crédit 19 250** avec la taxe TVAC, pièce équilibrée ; 19 300 F : anomalie « 19 250 F attendus » ; 19 251 F : accepté ; TVAS sur 50 000 au débit : **445400 au débit 9 625** et **443200 au crédit 9 625** ; date au 01/06/2024 : anomalie « aucun taux », plus de bouton. Brouillon enregistré puis **validé par `finance@`** sous **VE-2026-000004** ; en base, une ligne avec taxe et chaîne intacte. |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) : panneau ouvert, ligne ajoutée, écart signalé : **aucune violation**. |
| Mutants manuels | Contrôle de l'écart retiré : **1 test échoue** ; ligne miroir du même côté que la taxe : **1 test échoue**. Les deux remis en place. |
| Qualité | Types, architecture (aucune violation), Prettier et ESLint propres. Unitaires : finance-web 48, finance-api 151, accès 57, comptes 496, RH 249, CRM web 864, hr-web 47, admin-web 26 ; `apps/api` rejoué par la CI (introuvable depuis ce dossier de travail, problème antérieur). |

## Limites
- **Prix TTC** : un code « prix TTC » n'est pas décomposé ; la base se saisit hors taxe.
- **Codes autorisés par journal** : non traités ; tous les codes du dossier sont proposés.
- **Valeurs D120 (7) à (10)** à confirmer par le RAF ; la tolérance d'un franc deviendra un réglage (D122, R1e-3).
- **Côté par défaut d'une taxe pour compte** : crédit, comme une vente (consigne) ; on choisit « Débit » pour une autoliquidation sur un achat.
- **Mutants** : manuels, pas de script versionné dans `scripts/mutants/`.
- **Lecteur d'écran** non essayé.

## Reconstruction
Recompiler l'application Finance (la pile locale le fait quand le code change) : `node scripts/plateformes-local.mjs --seed=demo`. Aucune migration.

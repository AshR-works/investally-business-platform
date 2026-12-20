# R1e-3 — Tenue des codes de taxe par le responsable financier et tolérance réglable : recette

*Branche `sprint/fin-r1e3-taxes-tenue` · 2026-12-20 · FIN-FIS-01, RG-TVA-06, 07 · décisions D118 (option C), D121 (valeurs par défaut), D122 (tolérance) · dettes D230 et D232 soldées · lot précédent : [R1e-2b](SPRINT-FIN-R1E2B-RECETTE.md)*

Cinquième et dernier lot des taxes de R1. Le responsable financier tient lui-même les codes de taxe depuis l'écran « Codes de taxe » ; l'import par l'équipe technique ne sert plus qu'à la reprise initiale. La tolérance de la taxe devient un réglage du dossier (D122), ce qui ajoute une migration à ce lot, prévu sans migration par la consigne.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Droit** | `finance.taxes.manage`, au seul responsable financier (`FIN_MANAGER`, D121 point 1). |
| **Domaine** (`taxes/domain/tenue-taxes.ts`, pur) | Contrôle d'un nouveau code (code en majuscules, doublon, libellé, sens, exigibilité, rubrique, comptes ouverts à la saisie, miroir d'une taxe pour compte, compte d'attente distinct) et de son premier taux (simple ou décomposé, discordance, dates) ; nouveau taux daté après le dernier, précédent clos la veille (29 février compris), jamais avant la dernière pièce validée (RG-TVA-06) ; état ; tolérance (entier de 0 à 10, différente de l'actuelle). |
| **API** | `POST /dossiers/:id/taxes`, `POST /dossiers/:id/taxes/:codeId/versions`, `PUT /dossiers/:id/taxes/:codeId/etat` et `PUT /dossiers/:id/tolerance-taxe` (`finance.taxes.manage`) ; `GET /dossiers/:id/tolerance-taxe` (`finance.taxes.read`). Refus du domaine : 400 ; code d'un autre dossier : 404 « Code de taxe introuvable » ; état ou tolérance inchangés : 409. Chaque action est auditée dans la même transaction (`CodeTaxe` CREATE ou UPDATE, `ToleranceTaxe` UPDATE, avant et après). |
| **Base** (migration `20261220000000_d122_tolerance_taxe`) | Colonne `comptabilite.dossier.tolerance_taxe` (`smallint`, 1 par défaut, contrainte 0 à 10) ; le contrôle T7 lit la valeur du dossier au moment de la validation (« à N F près »). |
| **Écritures** | Les anomalies d'une pièce (API et saisie à l'écran) suivent la tolérance du dossier ; à 0 F le message dit « aucun écart admis ». |
| **Écran « Codes de taxe »** | Pour le responsable financier : « Nouveau code » (fenêtre avec comptes actifs et non collectifs, premier taux daté), dans le détail « Nouveau taux daté » et « Désactiver le code » ou « Réactiver le code » (confirmation qui explique l'effet), carte « Tolérance de la taxe » avec son réglage. Pour les autres rôles : « Consultation seule », tolérance lue sans formulaire. Actions annoncées, liste relue, détail remplacé par le code rendu par l'API. |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Unitaires | `finance-api` **178** (dont 26 de la tenue et 1 de la tolérance des écritures) ; `finance-web` **49** ; `acces` **57**. |
| Intégration Finance, base jetable | **11 suites, 117 tests**, dont `taxes-tenue` (**14**) : 403 pour les sept autres rôles Finance et l'administrateur des comptes sur les quatre routes d'écriture ; création (201, base, audit) ; six refus 400 (doublon, compte collectif, compte inactif, pour compte sans miroir, taux de 101, sens inconnu) ; nouveau taux 2026 (2025 clos au 31/12/2025, audit) puis refus d'une date non postérieure ; pièce validée du 10/03/2026 → refus au 01/03 avec le message exact, accepté au 11/03 ; désactiver, 409, réactiver, audits avant et après, 404 depuis un autre dossier ; tolérance (1 F au départ, 400 hors bornes, 409 inchangée, audit, contrainte en base), à 0 F une anomalie à la saisie et un refus de T7, à 3 F validation acceptée. |
| Navigateur, pile jetable (plan du RAF, classeur **fictif**) | `finance@` : texte de tenue et « Nouveau code » ; doublon TVAC refusé dans la fenêtre ; code d'essai créé (10 % + 10 % de centimes, depuis le 01/01/2027) ; nouveau taux daté de TVAC, précédent clos la veille ; désactiver puis réactiver avec confirmation ; tolérance de 12 F refusée, réglée à 2 F, remise à 1 F. `comptable@` : « Consultation seule », aucun bouton de tenue, tolérance de 2 F lue, détail sans action. En base : chaîne intacte, 7 migrations, audit attendu (3 créations, 6 modifications de code, 4 réglages de tolérance). |
| Accessibilité | axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) sur six états (liste et tolérance, fenêtre de création, refus, nouveau taux daté, confirmation, consultation seule) : **aucune violation**. |
| Mutants manuels | Règle RG-TVA-06 neutralisée : **1 test échoue** ; tolérance du dossier remplacée par 1 F dans le domaine des écritures : **1 test échoue**. Les deux remis en place. |
| Qualité | Types, architecture (aucune violation), Prettier et ESLint propres. |

## Défaut trouvé et corrigé pendant la recette
La carte « Tolérance de la taxe » collait à la liste et son texte touchait le bord : marge haute et rembourrage ajoutés, comme les cartes des exercices.

## Limites
- **Aucune validation à deux** pour ces actions (D121 point 5, à soumettre au RCCI).
- **Caractéristiques d'un code non modifiables à l'écran** (libellé, comptes, exigibilité, rubrique) : un code mal créé se désactive et se recrée, ou se corrige par l'import.
- **Codes réels du RAF absents** : la pile utilise un classeur fictif ; le RAF les saisira lui-même.
- **Valeurs D121 et D122** à confirmer.
- Le **plan de la pile n'a pas de compte collectif** : le filtre des comptes collectifs n'est prouvé que par l'intégration.
- **Mutants** manuels, sans script versionné ; **lecteur d'écran** non essayé.
- L'essai en navigateur a laissé dans la pile jetable trois codes d'essai et des taux datés de TVAC en 2027 et 2028.

## Reconstruction
Recompiler `packages/acces` (`pnpm --filter @investally/acces build`), l'API et l'application Finance ; appliquer la migration `d122_tolerance_taxe` (la pile locale le fait au démarrage). Les dossiers existants prennent une tolérance de 1 F, l'état d'avant.

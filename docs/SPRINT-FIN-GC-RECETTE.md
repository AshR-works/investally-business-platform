# G-c — Choix de la société et nouvel accueil Finance : recette

*Branche `sprint/fin-gc-societe-et-accueil` · 2026-12-20 · décisions D124 (G-9) et D125 (option C), valeurs par défaut D129 · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-MULTI-SOCIETES-ET-ACCUEILS.md) · [DDR-0029](design/decisions/DDR-0029-accueil-commun-et-choix-de-la-societe.md) · lot précédent : [RAF-2](SPRINT-FIN-RAF2-RECETTE.md) (`raf2-validated`)*

La Finance tient plusieurs sociétés du groupe (G-a, G-b). Jusqu'ici chaque écran ouvrait la première société de sa liste, et l'accueil restait technique (droits bruts, feuille de route). Ce lot donne un choix unique de la société dans l'en-tête et un accueil utile, sur un patron commun aux plateformes.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Route `GET /accueil`** (API Finance, `finance.workspace.read`, huit rôles) | En un appel, les sociétés du **périmètre** de la personne (D124 ; tête de groupe d'abord), l'exercice en cours de chacune, **mes brouillons** (créés ou modifiés par moi, pour qui saisit), **pièces à valider** (brouillons des autres, pour qui valide), **intégrité** (conforme, en défaut, sans contrôle récent, premier contrôle à venir, pour qui la lit) et `groupe` (portée groupe). Chaque chiffre vaut `null` sans son droit. Lecture seule, rien d'audité. |
| **Choix de la société** | Liste « Société » dans l'en-tête, absente pour une seule société, « Groupe Investally » en tête pour la portée groupe ; gardé pendant la session de l'onglet ; tous les écrans d'une société (écritures, éditions, société et exercices, plan de comptes, codes de taxe) suivent ce choix, sans liste locale. |
| **Vue groupe** | L'accueil montre une carte par société avec « Ouvrir » ; un écran d'une société demande « Choisissez une société » (un bouton par société). |
| **Patron d'accueil commun** (`packages/ui/components/accueil.tsx`) | En-tête « Bonjour », « À faire », modules par rubrique, « À venir » : générique, prêt pour la RH et l'Administration après leur préproduction. |
| **Accueil Finance** | « Bonjour {prénom} », société et exercice ; « À faire » vers la liste des brouillons (`/ecritures?statut=BROUILLON`) ; rubriques Saisie, Consultation, Paramétrage ; « À venir » : Tiers et facturation, Dépenses, Trésorerie ; ni code d'étape ni numéro de décision. |
| **Menu et en-tête** | Menu par rubriques (« Dossier et exercices » devient « Société et exercices ») ; rôle principal seul avec « (+N) » ; la liste des droits passe dans « Mon compte » (bloc propre à la plateforme). |
| **Pile locale** | Société rattachée fictive « Investudy (démonstration) » créée par le service de création (copie du plan, des journaux et des taxes) et portée groupe donnée à `finance@` (`societe-demo`) ; imports du plan et des taxes dirigés vers le dossier de démonstration. |

## Preuves (dossier de travail, 2026-12-20)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **152 / 152**, dont 5 nouveaux (`accueil.integration.spec.ts`) : compteurs (créés ou modifiés par moi, ceux des autres, validés exclus) ; périmètre (société seule, portée groupe) ; chiffres derrière leur droit (lecteur, saisie, comptable, contrôle, RAF) ; quatre états d'intégrité ; huit rôles, 401, 403. |
| Unitaires | `finance-api` 199 (composition de l'accueil, exercice en cours, état d'intégrité par société), `finance-web` 75 (choix initial, options, écrans du groupe, cartes « À faire », rôle principal, menu par rubriques). |
| Mutants | **17 / 17 tués** (`scripts/mutants/fin-gc-societe-et-accueil.py`) : API (10), choix de la société (4), accueil (3). Premier passage à 15 / 17 : l'ordre « tête de groupe d'abord » n'était vérifié qu'avec un nom déjà premier par l'alphabet (test renforcé) ; restreindre la route à `finance.report.read` était un mutant équivalent (les huit rôles l'ont), remplacé par un droit de trois rôles. |
| Navigateur (pile jetable, ports décalés) | `finance@` : liste « Groupe Investally » puis les sociétés, menu par rubriques, « À faire » (8 pièces à valider, intégrité conforme), vue groupe en cartes, « Choisissez une société » sur les écritures, choix gardé d'un écran à l'autre et après rechargement ; `saisie@` : pas de liste, ses brouillons sans pièces à valider ; droits dans « Mon compte ». Captures `gc-01` à `gc-06` dans `C:\investally\captures\2026-12-20-finance-gc\`. |
| Accessibilité | axe-core (WCAG 2.0 à 2.2, A et AA) : **aucune violation** sur l'accueil du RAF, la vue groupe, le choix requis et l'accueil de saisie. |
| Qualité et non-régression | Types, architecture, mise en forme et ESLint **verts** ; tests verts dans tous les paquets (`web` 864, `rh-api` 249, `comptes-api` 496, `finance-api` 199, `acces` 58, `finance-web` 75, `hr-web` 47, `admin-web` 26) ; `apps/api` ne trouve aucun test dans le dossier de travail (chemin contenant `.claude`), comme aux lots précédents. Le test commun de « Mon compte » (`hr-web`) admet désormais un bloc propre à la plateforme. |

## Défauts trouvés et corrigés pendant la recette
- Pile relancée : avec deux sociétés, les imports du plan et des taxes refusaient de choisir (« précisez --dossier ») ; la pile leur passe désormais le dossier de démonstration.
- Présentation qui importait un type du domaine (règle d'architecture) : le type passe par la couche application.

## Limites connues
- La RH et l'Administration gardent leur point d'entrée jusqu'à leur préproduction (D125) ; la balance combinée du groupe viendra avec G-d.
- Le choix n'est pas gardé d'un onglet à l'autre ni après la fermeture de l'onglet (D129, point 1).
- « Pièces à valider » compte aussi les brouillons déséquilibrés, qui ne pourront pas être validés en l'état.
- Le rôle principal « (+N) » n'a pas été vérifié à l'œil au survol (Vitest seulement).

## Reconstruction
Aucune migration. Recompiler l'API et l'écran Finance et le paquet `ui` ; relancer la pile pour créer la société fictive et la portée groupe.

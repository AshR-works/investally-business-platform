# R1b-1 — Plan de comptes provisoire : recette

*Branche `sprint/fin-r1b1-plan-provisoire` · 2026-12-14 · décision [D109](QUESTIONS-ET-DECISIONS.md) · [plan de releases (FINANCE-08)](cadrages/finance/FINANCE-08-PLAN-DE-RELEASES.md)*

Premier lot de R1 (D109, option B) : R1 démarre sur le **plan de comptes rapproché**, à titre **provisoire**, en attendant la pièce P1 validée. Le lot crée un dossier fictif dans les piles locales, importe le plan et permet de le consulter. Le plan rapproché, qui est un fichier du RAF, **n'entre pas dans le dépôt** (public). Les tests n'utilisent qu'un extrait fictif.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Module `plan-comptable`** (`apps/finance-api`) | Domaine pur : lecture du CSV et calcul des changements. Le CSV peut être séparé par `;` ou `,`, avec ou sans marque BOM ; les guillemets sont gérés et les colonnes reconnues par leur titre (Numéro, Libellé, Collectif, Lettrable, Actif). Cas d'usage d'import ; dépôt Prisma ; deux routes en lecture seule. |
| **Import tout ou rien** | Chaque compte est contrôlé : chiffres seulement, premier chiffre 1 à 9, longueur des numéros du dossier, libellé de 1 à 200 caractères, aucun doublon, Oui ou Non. À la moindre erreur, rien n'est écrit et chaque erreur est donnée avec sa ligne. Les comptes nouveaux sont créés et les comptes connus mis à jour (libellé, collectif, lettrable, actif). **Aucun compte n'est supprimé ni désactivé d'office** : les absents du fichier sont signalés. Un compte déjà mouvementé garde son caractère collectif. Une ligne d'audit par import, dans la même transaction, avec les compteurs, le nom et l'empreinte SHA-256 du fichier, et `provisoire: true`, sans le contenu du plan. |
| **Commandes du serveur** | `importer-plan --fichier=<csv> [--dossier=<id>] --provisoire` refuse de s'exécuter sans `--provisoire` (D109) et refuse la production. `dossier-demo` crée, s'il n'existe pas, le dossier fictif « Investally (démonstration) » (CM, CEMAC, XAF, comptes à 6 chiffres) et l'exercice civil en cours, dont les périodes sont créées par la base ; il refuse la production et toute base distante. |
| **Routes** | `GET /api/v1/dossiers` et `GET /api/v1/dossiers/:id/comptes?classe=1..9&recherche=` (numéro par le début, libellé sans tenir compte des majuscules). Droit `finance.accounts.read`, accordé aux huit rôles Finance (**valeur par défaut à confirmer**, le plan n'a rien de confidentiel). Un dossier inconnu donne 404. Il n'existe pas de route d'écriture. |
| **Écran « Plan de comptes »** (`apps/finance-web`) | Entrée de menu derrière le droit `finance.accounts.read`. L'écran propose un filtre par classe (1 à 9), une recherche et le choix du dossier s'il y en a plusieurs. Un avertissement permanent signale que le plan est provisoire et non validé. |
| **Contrôle à chaque démarrage** | La tâche de nuit du contrôle d'intégrité (D103) ne tourne pas en local. Sans contrôle, le dossier de démonstration aurait allumé le bandeau rouge (D104) au bout de 48 heures. La pile lance donc `controle-chaine` à chaque démarrage de démonstration. |
| **Pile locale** | Avec `--seed=demo`, la pile crée le dossier fictif. Elle importe ensuite le plan déposé dans `<dossier de la pile>/plan-de-comptes.csv`, ou à l'adresse donnée par `FINANCE_PLAN_FICHIER`. Un fichier situé **dans le dépôt** est ignoré, avec un avertissement. Si l'import échoue, la pile démarre quand même et le signale. |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types | `tsc --noEmit` propre (API Finance, `finance-web`) |
| Unitaires de l'API Finance | **14** nouveaux, tous réussis : lecture CSV 6, différence 4, commandes 4 |
| Intégration de l'API Finance (base jetable) | **56 / 56** réussis, dont **5** nouveaux (`plan-comptable`). Ils couvrent l'import et l'audit, la reprise sans changement, le tout ou rien, la mise à jour sans suppression, le 404, la consultation par les huit rôles, les filtres, et les refus 401, 403 et 400. Le test d'identité liste désormais le nouveau droit. |
| `finance-web` | **15 / 15** (3 nouveaux : adresse des comptes, classes, écran en lecture seule avec son avertissement ; menu mis à jour) |
| Non-régression | Types, architecture (1 023 modules, aucune violation), Prettier et ESLint propres. Tests : API d'origine 1 533, service des comptes 496, API RH 249, accès 56, CRM web **864** (le libellé « Plan de comptes » est ajouté à l'aperçu des droits du CRM, `apps/web/lib/roles.ts`), RH web 47, Administration 26, scripts 29. Dans ce dossier de travail, Jest ne trouve aucun test sous un chemin en `.claude` : les tests ont été lancés application par application avec un chemin explicite. |
| **Mutants** | `scripts/mutants/fin-r1b1-plan-provisoire.py` : **10 sur 10 tués** : lecture du CSV 5 (longueur, doublons, import partiel, libellé trop long, plafond), différence 2 (compte mouvementé, absents), commande 1 (`--provisoire`), droit 2 (rôle, menu). La garde de la route est couverte par le 403 du test d'intégration |
| Pile jetable avec le vrai plan rapproché (hors du dépôt) | Pile jetable (dossier de la session de travail, ports décalés de 100), **avec le vrai plan rapproché converti en CSV hors du dépôt**. Premier démarrage : dossier créé, « 224 créé(s) ». API essayée avec un compte Finance de démonstration (second facteur enrôlé) : 224 comptes, dont 8 collectifs et 44 lettrables, comme dans le classeur ; 57 en classe 6 ; 6 pour « fournisseur » ; 401 sans jeton ; 404 pour un dossier inconnu. Second démarrage : dossier « déjà présent », « 224 inchangé(s) », contrôle d'intégrité CONFORME, seul le service des comptes recompilé. **L'écran n'a pas été ouvert dans le navigateur** pendant ce lot ; sa logique est couverte par les tests `finance-web` (fiche 73 à jouer) |

## Limites et écarts
- **Le caractère provisoire n'est pas enregistré sur le dossier.** D109 prévoit que le dossier le marque. Ce lot ne touche pas au schéma : l'avertissement de l'écran est fixe et l'audit de chaque import porte `provisoire: true`. Une colonne pourra être ajoutée avec l'import de P1, qui saura distinguer les deux plans.
- **Le plan rapproché est converti à la main** de son classeur Excel vers le CSV, hors du dépôt. La pile ne lit pas l'Excel, pour éviter une dépendance de lecture de classeur.
- **Le droit `finance.accounts.read` est donné aux huit rôles** : c'est une valeur par défaut à confirmer, au même titre que D103 et D104. La matrice des droits fins reste la dette D218.
- **Hors lot** : nature, sens, rubrique et code de taxe des comptes, qui attendent P1 et P2. Viennent ensuite le dossier et les exercices, la saisie, les éditions et l'écran du contrôle d'intégrité (lots suivants de D109).
- **Risque accepté (D109)** : les 35 comptes « à vérifier » du plan rapproché peuvent changer de numéro.

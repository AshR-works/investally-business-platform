# R1e-1b — Écran des codes de taxe en lecture seule : recette

*Branche `sprint/fin-r1e1b-taxes-ecran` (après `sprint/fin-r1e1-taxes`) · 2026-12-18 · FIN-FIS-01 · décisions D118 (option B) et D119 · dette D230 · lot précédent : [R1e-1](SPRINT-FIN-R1E1-RECETTE.md)*

Deuxième lot des taxes : l'écran « Codes de taxe » de l'application Finance montre les codes chargés par R1e-1, **sans rien permettre de modifier**. Les codes et leurs taux viennent du classeur validé par le RAF ; leur tenue depuis l'application par le responsable financier reste à faire avant la mise en production (dette D230).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Écran** `/taxes` | Liste des codes du dossier : code, libellé, sens, **taux en vigueur à la date choisie** (aujourd'hui par défaut, « Aucun à cette date » sinon), compte de taxe, état. Filtre par sens (vente, achat, pour compte, retenue), recherche sur le code, le libellé ou le compte (accents et majuscules ignorés), choix du dossier s'il y en a plusieurs. |
| **Détail** | Fenêtre par code : comptes de taxe, miroir et d'attente (numéro et libellé), exigibilité, prix toutes taxes comprises, rubrique de déclaration, état ; **versions datées** avec leur période, leur taux, leur décomposition (« 17,5 % + 10 % de centimes additionnels ») et la version en vigueur à la date choisie. |
| **Menu** | Entrée « Codes de taxe » après le plan de comptes, derrière `finance.taxes.read` (le serveur refait le contrôle à chaque requête). |
| **Lecture seule** | Aucune action d'écriture : la page et `lib/taxes.ts` n'appellent que `GET /dossiers/:id/taxes`. Une seule requête par changement de dossier ou de date ; filtre et recherche dans le navigateur. Une date incomplète n'envoie rien et affiche un message. |

## Preuves (dossier de travail, 2026-12-18)
| Contrôle | Résultat |
|---|---|
| `finance-web` | **40 / 40**, dont **5** nouveaux (adresse, dates, périodes et version en vigueur, filtre et recherche, lecture seule) et le menu complété. |
| Qualité | Types de `finance-web`, architecture (aucune violation, 1 076 modules), Prettier et ESLint propres. |
| Pile jetable | Pile décalée de 200, plan et classeur **fictifs** déposés dans son dossier, connexion de `comptable@` avec second facteur. Liste au 18/12/2026 (19,25 %, 5,5 %, « Aucun à cette date » pour l'ancien code inactif) ; au 01/06/2025 : TVAC 18,5 %, les autres « Aucun à cette date » ; filtre « Pour compte » : TVAS seul ; détail de TVAS conforme (compte miroir, exigibilité, version en vigueur, décomposition). La compilation n'a modifié aucun fichier suivi. |
| Constat de l'essai | Une cellule « Centimes additionnels » **vide** est refusée par l'import (« deux pourcentages de 0 à 100 ») : le classeur doit porter 0. Comportement de R1e-1, voulu (pas de valeur implicite) ; à signaler au RAF avec le modèle de classeur. |

## Limites
- **Lecteur d'écran non essayé** (NVDA ou Narrateur, fiche 77, scénario 11). L'audit axe-core, l'affichage sur téléphone et la touche Échap ont été vérifiés après la fusion (voir « Compléments »).
- Scénarios 5, 7, 8 et 10 de la fiche 77 non joués à l'écran (couverts par les tests unitaires ou l'intégration de R1e-1).
- **Pas de mutant versionné.**
- Le vrai classeur du RAF n'a pas été essayé (hors du dépôt, codes provisoires).

## Compléments (2026-12-18, après la fusion)
Livrables de la consigne manquants à la fusion, ajoutés sur `fix/fin-r1e1b-complements` :
- **axe-core 4.10.2** (WCAG 2.0, 2.1 et 2.2, A et AA), par un script hors du dépôt sur une pile jetable (`comptable@`, second facteur) : **aucune violation** sur la liste à 1280 px, sur la fenêtre de détail et sur la liste à 375 px.
- **Clavier** : à l'ouverture, le focus va au bouton « Fermer » de la fenêtre ; **Échap** la ferme et rend le focus au bouton « Détail du code TVAS ».
- **Téléphone (375 px)** : la page ne déborde pas ; aucune cellule n'est coupée ; le tableau défile dans sa zone.
- `docs/TESTER-EN-LOCAL.md` (cinq écrans comptables, puce « codes de taxe ») et `docs/design/CHANGELOG-DESIGN.md` (section de l'écran) mis à jour ; fiche d'écran renommée `77-codes-taxe-finance.md`.
- Non fait : dossier de captures de l'écran dans `docs/design/screens/app/`.

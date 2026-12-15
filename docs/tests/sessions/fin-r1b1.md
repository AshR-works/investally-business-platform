# Fiche de test de session : R1b-1 (plan de comptes provisoire)

*2026-12-14 · branche `sprint/fin-r1b1-plan-provisoire` · étiquette `r1b1-validated` · [recette](../../SPRINT-FIN-R1B1-RECETTE.md) · décisions D109, D110 · fiche d'écran [73](../interfaces/73-plan-comptable-finance.md). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm --dir apps/finance-api run prisma:generate`, `pnpm run typecheck`, `pnpm arch` | Tout vert | ✅ (dossier de travail) |
| 2 | Lecture du CSV | `npx jest src/modules/plan-comptable` dans `apps/finance-api` | `;` ou `,`, avec ou sans BOM, guillemets, colonnes reconnues par leur titre ; chiffres seuls, premier chiffre 1 à 9, longueur du dossier, libellé de 1 à 200 caractères, doublons et Oui/Non contrôlés, erreurs données avec leur ligne | ✅ 14 unitaires |
| 3 | Import tout ou rien | Intégration `plan-comptable` (`node apps/finance-api/scripts/test-db.mjs --tests=plan-comptable`) | Une erreur : rien n'est écrit ; comptes créés ou mis à jour ; aucun supprimé ni désactivé, les absents signalés ; un compte mouvementé garde son caractère collectif | ✅ |
| 4 | Audit de l'import | Même test | Une ligne d'audit par import, dans la même transaction : compteurs, nom et empreinte SHA-256 du fichier, `provisoire: true`, sans le contenu du plan | ✅ |
| 5 | Commandes du serveur | `importer-plan` sans `--provisoire`, en production ; `dossier-demo` en production ou sur une base distante | Tout refusé | ✅ unitaires |
| 6 | Consultation | `GET /dossiers/:id/comptes?classe=6`, `?recherche=fournisseur` | Filtre par classe ; recherche par début de numéro et par libellé sans tenir compte des majuscules | ✅ |
| 7 | Droits et erreurs | Huit rôles Finance ; sans jeton ; rôle sans droit ; dossier inconnu | Huit rôles lisent (valeur par défaut à confirmer) ; 401, 403, 404 ; aucune route d'écriture | ✅ |
| 8 | Pile jetable avec le plan reçu (D110) | Déposer `plan-de-comptes.csv` dans le dossier de la pile, `node scripts/plateformes-local.mjs --seed=demo` | Dossier fictif créé, « 210 créé(s) », contrôle d'intégrité CONFORME ; second démarrage : « inchangé(s) » | ✅ (pile jetable) |
| 9 | Fichier dans le dépôt | Placer le plan dans le dépôt | Ignoré, avec un avertissement | ☐ (décrit par la recette, non rejoué) |
| 10 | Écran « Plan de comptes » | Fiche 73 : filtre par classe, recherche, avertissement « provisoire » permanent, lecture seule | Conforme à la fiche | ☐ à jouer dans le navigateur |
| 11 | Mutants | `python scripts/mutants/fin-r1b1-plan-provisoire.py` | Tous tués | ✅ 10/10 |

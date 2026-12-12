# Fiche de test de session : R1a-2 (schéma comptable et garanties en base)

*2026-12-12 · branche `sprint/fin-r1a2-schema-comptable` · [recette](../../SPRINT-FIN-R1A2-RECETTE.md) · décisions D100, D101, D102 · lot classé à risque réel (argent, intégrité des écritures).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Clone neuf | `pnpm install --frozen-lockfile`, `pnpm finance-api prisma:generate`, `pnpm run typecheck` | Tout vert | ✅ (dossier de travail) |
| 2 | Migrations sur base neuve | `cd apps/finance-api && node scripts/test-db.mjs` | Deux migrations appliquées, tests verts, base supprimée | ✅ 35 |
| 3 | Montants (G1) | Montant négatif, débit et crédit, ligne vide, décimal ; montant au-delà de 2^53 | Refusés ; grand montant exact | ✅ |
| 4 | Équilibre (G3) | Pièce déséquilibrée, pièce d'une ligne, sans valideur, insérée validée, numéro posé par le code | Refusés ; numéro remplacé par celui du compteur | ✅ |
| 5 | Intangibilité (G2) | Modifier, supprimer, rebasculer en brouillon une pièce validée ; toucher ses lignes ; `TRUNCATE` | Tout refusé ; un brouillon se supprime avec ses lignes | ✅ |
| 6 | Numérotation (G4) | Validations successives avec brouillons supprimés et validations refusées ; quarante validations simultanées sur deux journaux | 1, 2, 3… sans trou ; 1 à 20 par journal, chaîne de 1 à 40 | ✅ |
| 7 | Périodes et exercices (G5, G7) | Clore mars, valider en mars et en avril ; rouvrir ; clore l'exercice ; créer des exercices non contigus ou un troisième ouvert | Mars refusé, avril accepté ; réouverture refusée ; règles d'exercice tenues | ✅ |
| 8 | Chaînage (G6) | Empreinte recalculée en Node.js ; huit falsifications sous `session_replication_role = replica` ; compteur faussé | Empreinte égale ; chaque falsification et le trou signalés par `verifier_chaine` | ✅ |
| 9 | Plan et journaux (G8) | Longueur, unicité, numéro figé, collectif sans tiers, compte ou journal d'un autre dossier, trésorerie sans contrepartie, à-nouveaux saisis, devise changée | Tout refusé | ✅ |
| 10 | D70 et D102 | Clés étrangères entre schémas | Aucune ; noyau comptable dans `comptabilite` | ✅ |
| 11 | Prisma | `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma` sur la base migrée | Migration vide | ✅ |
| 12 | Mutants | `py -3.12 -I -X utf8 scripts/mutants/r1a2-schema-comptable.py` | Tous tués, migration intacte ensuite | ✅ 44/44 |
| 13 | Rôle d'exécution | Connexion de l'API avec un rôle non propriétaire | Déclencheurs impossibles à désactiver | ⏸ dette D220 |

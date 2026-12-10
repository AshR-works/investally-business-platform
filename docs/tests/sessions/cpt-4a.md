# Fiche de test de session : CPT-4a (administration séparée et validation à deux)

*2026-12-10 · branche `sprint/cpt-4-administration-separee` · [recette](../../SPRINT-CPT-4A-RECETTE.md) · décision [D93](../../QUESTIONS-ET-DECISIONS.md) · fiches d'écran [66](../interfaces/66-utilisateurs-administration.md) (scénarios 7 à 11) et [69](../interfaces/69-demandes-administration.md).*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Qualité | `pnpm run typecheck`, `pnpm arch`, Jest (`packages/acces`, `apps/comptes-api`, `apps/rh-api`, `apps/api`), Vitest des trois interfaces | Tout vert | ✅ types (8 projets), architecture ; Jest 50, 476, 249, 1 530 ; Vitest 846, 33, 20 |
| 2 | Intégration | `node apps/comptes-api/scripts/test-db.mjs` (base jetable), puis l'API RH et le CRM | Tout vert | ✅ comptes 168, RH 52, CRM 550 |
| 3 | Rôle exclusif | Attribuer Administrateur des comptes avec un rôle métier ; attribuer Super administrateur | 400 dans les deux cas ; rôles inchangés | ✅ intégration |
| 4 | Entrée réservée | Direction sur l'Administration ; administrateur des comptes sur la RH | 401 neutre dans les deux cas ; chacun entre sur sa plateforme | ✅ intégration |
| 5 | Validation à deux | Attribuer le rôle d'administration à un compte métier | 202, rien d'appliqué ; l'auteur ne peut pas approuver (403) ; un second administrateur approuve (200) et le rôle est appliqué | ✅ intégration |
| 6 | Concurrence | Deux approbations simultanées ; deux demandes simultanées | Une seule passe dans chaque cas | ✅ intégration |
| 7 | Échec à l'approbation | Adresse d'une invitation prise entre la demande et l'approbation | 409 ; demande toujours en attente | ✅ intégration |
| 8 | Second facteur récent | Approbation avec un second facteur vieux de 15 minutes | 403 `MFA_STEP_UP_REQUIRED` ; rien d'appliqué | ✅ intégration |
| 9 | Contrainte en base | Écrire directement une approbation par l'auteur | Refusée par PostgreSQL | ✅ intégration |
| 10 | Désactivation immédiate | Désactiver un administrateur (deux actifs) | 200 tout de suite ; le dernier ne peut pas l'être | ✅ intégration |
| 11 | Écran Demandes | Audit de l'Administration (dépôt d'une demande, liste, annulation) | 0 violation ; parcours joué | ✅ 15 états, 0 violation (1 point à vérifier sur la fenêtre d'annulation) |
| 12 | Approbation à l'écran | Second navigateur avec `admin2@`, fiche 69 scénario 4 | Demande approuvée et appliquée | ⏸ à jouer à la main |
| 13 | Mutants | `python scripts/mutants/cpt4a-administration-separee.py` | 16 tués sur 16 | ✅ 16 / 16 |

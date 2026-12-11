# CPT-4b — Supervision et compte de secours : recette

*Branche `sprint/cpt-4b-supervision` · 2026-12-11 · décisions [D93](QUESTIONS-ET-DECISIONS.md) ([arbitrage](cadrages/plateformes-et-identite/ARBITRAGE-CPT-4-ADMINISTRATION-SEPAREE.md)) et D94 (valeurs par défaut, à confirmer) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-4b.md) · fiche d'écran [70](tests/interfaces/70-supervision-administration.md).*

Seconde moitié de CPT-4 (D93 : deux PR, CPT-4a fusionné le 2026-12-10). Elle couvre CPT4-4 (superviseur en lecture seule et écrans de supervision) et CPT4-5 (compte de secours, bandeau, audit et e-mail à chaque connexion).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Rôle Superviseur** (`SUPERVISOR`, catalogue `@investally/acces`) | Lecture des sessions (`iam.session.read`) et du journal (`audit.log.read`) en portée Tous ; coupure de ses **propres** sessions seulement ; aucun droit sur les comptes, les demandes ni les exports ; second facteur obligatoire. Rôle d'administration **exclusif** (aucun cumul, même avec un autre rôle d'administration) ; attribué par une demande à deux ; il **ne compte pas** pour l'invariant du dernier administrateur |
| **Écrans de supervision** (`/supervision/*`, routes `GET /admin/supervision/*`) | Cinq vues en lecture seule, réservées à la plateforme Administration, sans cache : **sessions ouvertes** (toutes plateformes, 500 au plus, aucun secret), **connexions** (réussies et échouées), **refus d'accès**, **journal des comptes** (actions d'administration, sans les connexions), **état des services** (service des comptes et services déclarés par `SERVICE_HEALTH_URLS`, délai de 2 s, vérifié à la demande). Pages de 50 (100 au plus) sur 90 jours, curseur de date. Les administrateurs des comptes y ont accès ; le superviseur arrive directement sur la supervision |
| **Compte de secours** (`EMERGENCY_ADMIN`) | Mêmes droits que l'administrateur des comptes ; compte comme administrateur. Créé **seulement** en ligne de commande (`admin:create --role=secours`) : l'Administration ne le propose pas et l'API le refuse (400). Soumis à la validation à deux comme tout administrateur |
| **Alerte à chaque connexion** (table `iam.emergency_alerts`) | Chaque connexion réussie du compte de secours crée, dans la transaction de la connexion, une alerte et une ligne d'audit ; après validation, un e-mail part vers chaque compte d'administration actif (sauf le compte de secours) et le bilan d'envoi est audité. Un échec d'envoi n'empêche pas la connexion. Une tentative échouée ne crée pas d'alerte |
| **Bandeau rouge** | En haut de toutes les pages de l'Administration (rafraîchi chaque minute), annoncé comme une alerte, jusqu'à l'**acquittement** par un administrateur des comptes (`iam.user.update`) : jamais par le superviseur ni par le compte de secours lui-même (domaine **et** contrainte `CHECK` en base) ; un second acquittement répond 409. L'acquittement est audité |
| **Amorçage et pile locale** | `admin:create --role=administrateur|superviseur|secours` ; le seed `demo` ajoute `superviseur@` et `secours@` ; la pile locale sonde l'API RH |
| **CRM actuel** | Libellés et famille « Administration » pour les deux rôles ; tests adaptés (le compte de secours porte les droits d'administration du catalogue commun ; D212 élargie) |

## Preuves (dossier de travail, 2026-12-11)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre |
| Architecture | `pnpm arch` : aucune violation (940 modules) |
| Catalogue commun (Jest) | **52** réussis |
| Service des comptes, unitaires | **488** réussis, dont **9** nouveaux (`test/emergency-access.spec.ts`) et le choix du rôle en ligne de commande |
| Service des comptes, intégration (base jetable) | **179** réussis (13 suites), dont **9** nouveaux en HTTP (`test/supervision.integration.spec.ts`) et 7 routes ajoutées à la matrice rôle × route |
| API RH | unitaires **249** : inchangés |
| CRM actuel | unitaires **1 530** (3 tests adaptés) ; intégration **552** (37 suites, dont le fichier des exports : 2 tests adaptés). Depuis un dossier `.claude/`, Jest a été lancé avec une configuration équivalente hors dépôt, sur la base jetable de `test-db.mjs --keep` |
| Interfaces (Vitest) | Administration **26** (6 nouveaux), application RH **33**, CRM **846** (4 tests adaptés) |
| Mutants (`scripts/mutants/cpt4b-supervision.py`) | **15 tués sur 15** : superviseur qui coupe les sessions des autres ou désactive des comptes, superviseur compté comme administrateur, cumul de deux rôles d'administration, compte de secours exclu de l'Administration, supervision lisible depuis une plateforme métier, journal mêlé aux connexions, sessions fermées listées, connexion de secours sans alerte ou sans e-mail, auto-acquittement, acquittement par le superviseur, superviseurs oubliés dans les destinataires, double acquittement, rôle de secours attribuable par l'API |
| Audit axe (`a11y-audit-plateformes.mjs --application administration`, pile neuve, seed demo) | **22 états, 0 violation** : en plus des états de CPT-4a, les cinq vues de la supervision, le bandeau après une **vraie** connexion du compte de secours sur la pile jetable (annoncé comme une alerte, titre constaté) et la fenêtre d'acquittement ; l'alerte a été réellement acquittée. axe signale **1 point « à vérifier »** sur chacune des deux fenêtres de confirmation (annulation d'une demande, acquittement), non détaillé par le script : contrôle manuel à faire |

## Limites et écarts
- **Valeurs par défaut** : D94, à confirmer (exclusivité entre rôles d'administration, alerte aux seules connexions réussies, destinataires, fenêtres et limites).
- **E-mail d'alerte** : jamais envoyé par un relais réel (D62) ; pas de nouvel essai en cas d'échec, seul le bilan est audité (D214).
- **Supervision** : elle ne lit que le journal du service des comptes ; les journaux de l'API RH restent à part (D215). Curseur par date (D216). Pas de filtre ni de recherche.
- **Adresses IP** visibles par le superviseur : avis juridique à obtenir (D11).
- **Parcours du superviseur à l'écran** : prouvé par l'API et les tests d'interface ; l'audit automatique a été joué avec l'administrateur, pas avec `superviseur@`.
- **Écoute au lecteur d'écran** non faite.

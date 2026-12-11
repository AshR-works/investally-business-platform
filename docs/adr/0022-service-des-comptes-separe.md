# ADR-0022 — Service des comptes séparé

| | |
|---|---|
| **Statut** | Accepté (2026-12-08, D86, IW-5) par la Direction produit |
| **Contexte** | L'architecture validée par la Direction générale ([ADR-0021](0021-identite-commune-et-plateformes-separees.md), D82) prévoit un compte unique, une connexion commune et une session par plateforme. La réponse 1 du DG exige qu'un incident dans une plateforme n'atteigne pas les autres. La Direction produit a retenu une instance PostgreSQL par plateforme (D85, CAD-PP-2). Aujourd'hui, les comptes, les seconds facteurs, les rôles et les sessions vivent dans le module `iam` de l'API unique. Le monolithe modulaire reste la règle (ADR-0001) ; extraire un service demande une justification écrite : c'est l'objet de cet ADR. |
| **Lié à** | ADR-0001, ADR-0006, [ADR-0021](0021-identite-commune-et-plateformes-separees.md), D82, D85, D86, [arbitrage des interfaces web](../cadrages/plateformes-et-identite/ARBITRAGE-INTERFACES-WEB.md), [cadrage de la préprod](../cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md) |

## Options considérées
1. **Statu quo** : les comptes restent dans l'API actuelle, qui sert aussi la RH ; chaque nouvelle plateforme appelle cette API pour se connecter.
2. **Service des comptes séparé** : un processus à part, avec sa propre base (comptes, mots de passe, seconds facteurs, rôles, sessions), qui délivre aux plateformes des jetons signés ; chaque plateforme vérifie ces jetons sans accéder à la base des comptes.

## Décision
**Option 2.** Le service des comptes est un processus et une base à part. C'est la **seule** extraction décidée : chaque plateforme reste, à l'intérieur, un monolithe modulaire (ADR-0001).

## Pourquoi
- **Pannes** : avec l'option 1, une panne ou une saturation de l'API RH empêcherait de se connecter à l'Administration, puis à la Finance, contre la réponse 1 du DG.
- **Secrets** : mots de passe et seconds facteurs ne se trouvent que dans ce service ; une plateforme métier compromise n'y a pas accès.
- **Base unique** : une seule source pour les comptes et les sessions, ce qui permet la révocation de toutes les sessions d'un compte d'un coup ou d'une seule plateforme (IW-4) et l'administration séparée (IW-6).

## Conséquences
- (+) Une plateforme arrêtée n'empêche pas de se connecter aux autres ; l'essai figure au critère de fin de la préprod (point 7).
- (+) Le code existant (`iam`), testé, est déplacé plutôt que réécrit.
- (−) **Point unique pour l'entrée** : si le service des comptes est arrêté, aucune nouvelle session ne s'ouvre ; les sessions en cours durent jusqu'au renouvellement du jeton d'accès (15 minutes au plus). Chaque plateforme doit l'indiquer proprement.
- (−) **Délai de révocation** : sans vérification de la session à chaque requête, une coupure peut mettre jusqu'à la durée du jeton d'accès à prendre effet ; le lot des comptes tranche ce point (le critère de fin exige une coupure effective).
- (−) **Exploitation** : un service, une base, une sauvegarde et une restauration de plus, pour un développeur seul.
- (−) **Contrat** : le format des jetons et les droits qu'ils portent deviennent une interface entre services, à versionner et à tester.

## Avant tout code
- Découpage du module `iam` et format des jetons écrits dans le plan du lot des comptes : [LOT-COMPTES-IDENTITE-COMMUNE](../cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) (rédigé le 2026-12-08, décisions LC-1 à LC-6 prises, D88).
- Tests rôle × route sur les trois services (critère de fin, point 4) et mutants sur l'accès par plateforme, le compte de secours et la validation à deux (IW-6).

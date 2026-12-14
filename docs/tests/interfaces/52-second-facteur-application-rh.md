# Fiche de test — Second facteur (application RH)

| | |
|---|---|
| **Route** | `/mfa` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D82) ; écran commun `MfaScreen` de `packages/ui`, repris de la [fiche 02](02-second-facteur.md) du CRM |
| **Accès** | Utilisateur dont la connexion attend un code (vérification) ou dont le second facteur n'est pas encore configuré (première configuration). Sinon, redirection vers l'écran qui correspond à l'état réel. |
| **Droits** | Aucun droit requis. Le second facteur est obligatoire pour tous les rôles, dont Manager d'équipe (MGR-6, D84). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial), un compte neuf sans second facteur |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Une application d'authentification. Un compte déjà enrôlé et un compte jamais connecté (premier chargement du jeu `demo` : aucun compte n'est encore enrôlé). En local, se connecter sur une application remplace la session de l'autre (D196) : un navigateur par compte. L'enrôlement puis la vérification ont été joués sur 3002 le 2026-12-03 (fiche de session [jet-rh](../sessions/jet-rh.md), cas 3), sans consignation scénario par scénario.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Vérification** | Se connecter sur 3002 avec un compte enrôlé ; saisir le code à six chiffres. | Titre « Vérification en deux étapes », bouton « Vérifier » ; code juste : arrivée sur l'Annuaire de l'application RH, coque « Investally RH » | ☐ | |
| 2 | **Enrôlé dans un CRM, vérifié dans l'autre** | Avec un compte enrôlé sur 3000, se connecter sur 3002. | Pas de nouvel enrôlement : seul le code est demandé (même compte, même second facteur) | ☐ | |
| 3 | **Premier enrôlement sur 3002** | Avec un compte jamais connecté : « Commencer », scanner le QR code, « Confirmer » ; cocher « J’ai conservé ces codes en lieu sûr » ; « Continuer ». | Les trois étapes « Activez la vérification en deux étapes », « Scannez le QR code », « Conservez vos codes de secours » ; « Continuer » reste inactif tant que la case n'est pas cochée ; arrivée sur l'Annuaire | ☐ | |
| 4 | **Code de secours** | « Téléphone perdu ? Utiliser un code de secours » ; saisir un code au format XXXXX-XXXXX. | Connexion acceptée ; le code est consommé (comme dans le CRM) | ☐ | |
| 5 | **Changer de compte** | Sur l'écran du code, « Changer de compte ». | Retour à `/login` de l'application RH | ☐ | |
| 6 | **Manager d'équipe** | Se connecter avec `commercial@`. | Le code est demandé (second facteur obligatoire, MGR-6) ; la coque affiche « Responsable commercial, Manager d'équipe » | ☐ | |
| 7 | **Saisie, collage, code invalide, codes de secours** | Rejouer les scénarios 1 à 3, 6 et 7 de la [fiche 02](02-second-facteur.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 02](02-second-facteur.md) (six cases annoncées comme un seul champ, confirmation de copie annoncée, clavier seul, messages annoncés).
- ☐ Titre de l'onglet suffixé « — Investally RH ».
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « écrans de connexion communs » (`/mfa` monte l'écran du paquet partagé), « nom de la plateforme ».
- Code commun (`packages/ui`), vérifié par les tests du CRM à travers les renvois (D194) : `apps/web/test/h2a.test.ts` (saisie du code), `apps/web/test/s37.test.ts` (codes de secours).
- API : `mfa-http.integration`, `mfa-flows.integration`, `mfa-use-cases` ; `roles.spec` (« exige le MFA pour tous les rôles », Manager d'équipe compris) ; mutant « second facteur retiré » tué (`scripts/mutants/rh5a-manager.py`, recette RH-5a).

## Limites connues
- La [fiche 02](02-second-facteur.md) nomme « Terminer » le bouton de fin des codes de secours ; le code de l'écran commun dit « Continuer » : à corriger dans la fiche 02.
- La garde de sortie ne couvre pas le bouton « Précédent » du navigateur (D47) ; PDF des codes par impression du navigateur (D46).
- Pas de page « Mon compte » dans l'application RH : régénérer les codes de secours se fait dans le CRM (D197).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vérification en deux étapes](../../accessibilite/jet-rh-captures/second-facteur.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/mfa, saisie du code — RH](../../accessibilite/cpt-3a-captures/second-facteur-saisie-du-code.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

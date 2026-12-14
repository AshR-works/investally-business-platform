# Fiche de test — Nouveau mot de passe (application RH)

| | |
|---|---|
| **Route** | `/reset-password` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D82) ; écran commun `ResetPasswordScreen` de `packages/ui`, repris de la [fiche 04](04-nouveau-mot-de-passe.md) du CRM |
| **Accès** | Lien de réinitialisation (jeton dans le fragment de l'adresse). En local, le lien reçu pointe vers le CRM (port 3000) : pour tester l'écran de l'application RH, ouvrir la même adresse en remplaçant `3000` par `3002`. |
| **Droits** | Aucun droit requis. |
| **Rôles de test** | n/a (un compte fictif) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh`. Un lien de réinitialisation valide demandé depuis la [fiche 53](53-mot-de-passe-oublie-application-rh.md) (lu dans le journal de l'API), un lien déjà utilisé.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir le lien sur 3002** | Ouvrir `http://127.0.0.1:3002/reset-password#token=…` (jeton du journal). | Écran « Nouveau mot de passe » ; le jeton disparaît de la barre d'adresse ; titre de l'onglet suffixé « — Investally RH » | ☐ | |
| 2 | **Succès** | Saisir un mot de passe conforme, le confirmer, « Enregistrer ». | « Mot de passe modifié » ; « toutes vos sessions ont été fermées » ; « Aller à la connexion » mène à `3002/login` | ☐ | |
| 3 | **Sessions fermées partout** | Avant le scénario 2, ouvrir une session du même compte sur 3000 (autre navigateur) ; après, y recharger une page. | La session du CRM est fermée aussi (un seul compte pour les deux applications) | ☐ | |
| 4 | **Lien sans jeton** | Ouvrir `3002/reset-password` sans fragment, ou recharger la page après le scénario 1. | « Lien invalide ou expiré » ; « Ce lien est incomplet, a expiré ou a déjà été utilisé. » ; bouton « Demander un nouveau lien » vers `3002/forgot-password` | ☐ | |
| 5 | **Lien déjà utilisé** | Rouvrir le lien du scénario 2 ; saisir un mot de passe conforme ; « Enregistrer ». | Refus avec un message d'erreur ; aucun mot de passe changé | ☐ | |
| 6 | **Règles, confirmation, œil, jeton protégé** | Rejouer les scénarios 1, 2, 5 et 6 de la [fiche 04](04-nouveau-mot-de-passe.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 04](04-nouveau-mot-de-passe.md) (règles de mot de passe annoncées, clavier seul, messages annoncés).
- ☐ Audit automatisé : aucun audit axe-core consigné pour cet écran sur 3002 (D197).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « écrans de connexion communs » (`/reset-password` monte l'écran du paquet partagé).
- Code commun (`packages/ui`), vérifié par les tests du CRM à travers les renvois (D194) : `apps/web/test/h2a.test.ts`, `apps/web/test/s37.test.ts` (uniformité du champ mot de passe).
- API : `password-reset.integration`.

## Limites connues
- Le lien reçu mène au CRM (`APP_PUBLIC_URL`) : l'écran de l'application RH n'est atteint qu'en changeant le port à la main. Lien par plateforme à prévoir avec l'identité commune : à confirmer.
- L'écran affiche « Lien invalide ou expiré » d'emblée seulement quand l'adresse n'a pas de jeton ; un jeton expiré ou déjà utilisé est refusé à l'envoi (scénario 5). Le libellé exact du message de refus est à confirmer.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Lien invalide ou expiré](../../accessibilite/jet-rh-captures/nouveau-mot-de-passe-lien-invalide.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/reset-password sans jeton — non connecté](../../accessibilite/cpt-3a-captures/nouveau-mot-de-passe-lien-invalide.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

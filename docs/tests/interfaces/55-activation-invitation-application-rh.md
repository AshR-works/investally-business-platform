# Fiche de test — Activation d'une invitation (application RH)

| | |
|---|---|
| **Route** | `/invitation` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D82) ; écran commun `InvitationScreen` de `packages/ui`, repris de la [fiche 05](05-activation-invitation.md) du CRM |
| **Accès** | Lien d'invitation (jeton dans le fragment de l'adresse). L'invitation se crée dans l'administration des comptes du **CRM** : l'application RH n'a pas d'administration. Le lien reçu pointe vers le CRM (port 3000 en local) : pour tester l'écran de l'application RH, remplacer `3000` par `3002`. |
| **Droits** | Aucun droit requis pour activer. Créer l'invitation : droits d'administration des comptes du CRM (Super administrateur). |
| **Rôles de test** | sa (pour inviter, dans le CRM), un compte invité fictif |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh`. Une invitation créée depuis l'administration du CRM (`http://127.0.0.1:3000`), adresse fictive en `demo.investally.test` ; le lien est écrit dans le journal de l'API. Utiliser un autre navigateur pour l'application RH : en local, une connexion sur l'une remplace la session de l'autre (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Ouvrir le lien sur 3002** | Ouvrir `http://127.0.0.1:3002/invitation#token=…` (jeton du journal). | Écran « Activer votre compte » ; le jeton disparaît de la barre d'adresse ; titre de l'onglet suffixé « — Investally RH » | ☐ | |
| 2 | **Activer le compte** | Choisir un mot de passe conforme, le confirmer, « Activer mon compte ». | « Compte activé » ; « Aller à la connexion » mène à `3002/login` | ☐ | |
| 3 | **Première connexion dans l'application RH** | Se connecter sur 3002 avec le compte activé. | Enrôlement du second facteur ([fiche 52](52-second-facteur-application-rh.md)) puis arrivée sur l'Annuaire ; le menu suit les rôles attribués à l'invitation | ☐ | |
| 4 | **Lien sans jeton** | Ouvrir `3002/invitation` sans fragment, ou recharger après le scénario 1. | « Lien invalide ou expiré » ; « Ce lien d’invitation est incomplet, a expiré ou a déjà été utilisé. » ; « Demandez un nouveau lien à un administrateur. » | ☐ | |
| 5 | **Lien déjà utilisé** | Rouvrir le lien du scénario 2 ; saisir un mot de passe conforme ; « Activer mon compte ». | Refus avec un message d'erreur ; aucun changement du compte | ☐ | |
| 6 | **Règles et jeton protégé** | Rejouer les scénarios 1 et 3 de la [fiche 05](05-activation-invitation.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 05](05-activation-invitation.md) (règles de mot de passe annoncées, clavier seul, messages annoncés).
- ☐ Audit automatisé : aucun audit axe-core consigné pour cet écran sur 3002 (D197).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « écrans de connexion communs » (`/invitation` monte l'écran du paquet partagé).
- Code commun (`packages/ui`), vérifié par les tests du CRM à travers les renvois (D194) : `apps/web/test/lib.test.ts` (lecture du jeton de l'invitation), `apps/web/test/h2a.test.ts`.
- API : `admin-flows.integration`, `password-reset.integration`.

## Limites connues
- Le lien d'invitation mène au CRM (`APP_PUBLIC_URL`) ; l'écran de l'application RH n'est atteint qu'en changeant le port à la main. Lien par plateforme à prévoir avec l'identité commune et l'application Administration (D82) : à confirmer.
- Inviter suppose l'administration du CRM : rien ne permet d'inviter depuis l'application RH.
- Un jeton expiré ou déjà utilisé est refusé à l'envoi (scénario 5), pas à l'ouverture ; libellé exact du message à confirmer.
- L'invitation par e-mail dépend du relais de messagerie (D9) : en local, le lien est lu dans le journal.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Lien invalide ou expiré](../../accessibilite/jet-rh-captures/invitation-lien-invalide.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/invitation sans jeton — non connecté](../../accessibilite/cpt-3a-captures/invitation-lien-invalide.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

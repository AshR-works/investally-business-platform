# Fiche de test — Mot de passe oublié (application RH)

| | |
|---|---|
| **Route** | `/forgot-password` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D82) ; écran commun `ForgotPasswordScreen` de `packages/ui`, repris de la [fiche 03](03-mot-de-passe-oublie.md) du CRM |
| **Accès** | Visiteur non connecté (lien « Mot de passe oublié ? » de la connexion RH). Un utilisateur connecté est redirigé vers l'Annuaire. |
| **Droits** | Aucun droit requis. |
| **Rôles de test** | n/a (une adresse de compte fictif, une adresse sans compte) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. En local, le lien de réinitialisation est écrit dans le journal de l'API (aucun e-mail réel). **Le lien pointe vers l'adresse publique de l'API (`APP_PUBLIC_URL`), c'est-à-dire le CRM (`http://127.0.0.1:3000`) en local**, même si la demande vient de l'application RH.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Accès depuis la connexion RH** | Sur `3002/login`, cliquer « Mot de passe oublié ? ». | Écran « Mot de passe oublié » de l'application RH (port 3002 conservé) ; titre de l'onglet suffixé « — Investally RH » ; lien « ← Retour à la connexion » vers `3002/login` | ☐ | |
| 2 | **Adresse connue** | Saisir l'adresse d'un compte fictif ; « Envoyer le lien ». | Écran « Vérifiez votre boîte de réception » : lien valable 60 minutes, à usage unique ; rappel des courriers indésirables | ☐ | |
| 3 | **Adresse inconnue** | Saisir une adresse sans compte. | Exactement le même écran et le même message (aucune énumération) | ☐ | |
| 4 | **Adresse du lien reçu** | Lire le lien dans le journal de l'API. | Il commence par `http://127.0.0.1:3000/reset-password#token=` (le CRM) ; voir « Limites connues » | ☐ | |
| 5 | **Adresse mal écrite, limitation** | Rejouer les scénarios 3 et 4 de la [fiche 03](03-mot-de-passe-oublie.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 03](03-mot-de-passe-oublie.md) (clavier seul, libellé relié, message de confirmation annoncé, zoom 200 % et 375 px).
- ☐ Audit automatisé : aucun audit axe-core consigné pour cet écran sur 3002 (D197).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « écrans de connexion communs » (`/forgot-password` monte l'écran du paquet partagé), « nom de la plateforme ».
- Code commun (`packages/ui`), vérifié par le test du CRM à travers les renvois (D194) : `apps/web/test/h2a.test.ts`.
- API : `password-reset.spec`, `password-reset.integration`.

## Limites connues
- **Le lien de réinitialisation mène au CRM, pas à l'application RH** : l'API construit les liens avec une seule adresse publique (`APP_PUBLIC_URL`, port 3000 en local). Une personne qui n'utilise que la RH arrive sur l'écran du CRM (même écran, même compte). Lien par plateforme à prévoir avec l'identité commune : à confirmer.
- Aucun e-mail réel n'est envoyé en local (D9).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Mot de passe oublié](../../accessibilite/jet-rh-captures/mot-de-passe-oublie.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/forgot-password — non connecté](../../accessibilite/cpt-3a-captures/mot-de-passe-oublie.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

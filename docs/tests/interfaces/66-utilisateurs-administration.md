# Fiche de test — Utilisateurs (application Administration)

| | |
|---|---|
| **Route** | `/` de l'application Administration (`apps/admin-web`, port 3003 en local) |
| **Livrée par** | CPT-3b (reprise de l'écran du CRM, fiche [08](08-administration-utilisateurs.md)) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; droit `iam.user.read (actions : iam.user.*, iam.session.revoke en portée Tous)` |
| **Rôles de test** | administrateur local (Super administrateur), direction, compte1 |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo` (service des comptes 3001, application Administration 3003). Administrateur local : adresse et mot de passe dans `administrateur.json` du dossier de la pile ; comptes fictifs `demo.investally.test` (mots de passe dans `demo-accounts.json`). Second facteur enrôlé à la première connexion.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Même écran que le CRM** | Rejouer les scénarios 1 à 6 et 8 de la [fiche 08](08-administration-utilisateurs.md) sur 3003. | Même comportement que dans le CRM ; les données sont celles du service des comptes | ☐ | |
| 2 | **Couper sur toutes les plateformes** | Ouvrir le menu d'un autre compte › « Couper les sessions » ; garder « Toutes les plateformes » ; confirmer (second facteur récent demandé si besoin). | « Sessions coupées sur toutes les plateformes » ; ce compte, connecté à la RH (3002), est renvoyé à la connexion dans la minute | ☐ | |
| 3 | **Couper sur une seule plateforme (IW-4)** | Même compte connecté à la RH ; couper seulement « Administration » (ou une autre plateforme). | « Sessions coupées sur la plateforme … » ; la session RH continue | ☐ | |
| 4 | **Choix remis à zéro** | Rouvrir la fenêtre après un choix. | « Toutes les plateformes » est de nouveau sélectionné | ☐ | |
| 5 | **Plateforme séparée** | Se connecter à la RH (3002) puis ouvrir 3003 dans le même navigateur. | Nouvelle connexion demandée (cookie `inv_session_administration` distinct) | ☐ | |
| 6 | **Compte métier** | Se connecter à 3003 avec compte1. | Refus neutre à la connexion (401, même message qu'un mauvais mot de passe) : aucun droit `iam.*` ni `audit.*` | ✔ (API, 2026-12-10) | CPT-3b |
| 7 | **Direction** | Se connecter à 3003 avec direction. | Connexion acceptée (droit `audit.log.read`) mais aucun écran : « Accès refusé » sur Utilisateurs ; point à trancher avec CPT-4 (D92) | ☐ | |

## Accessibilité
- ☐ Rejouer la liste d'accessibilité de la [fiche 08](08-administration-utilisateurs.md).
- ✔ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration`, 0 violation le 2026-12-10 (CPT-3b).

## Tests automatisés qui couvrent cet écran
- `apps/admin-web/test/admin-web.test.ts` : menu selon les droits, codes de plateforme identiques au service des comptes, corps de la coupure (toutes ou une), choix remis à zéro, aucun écran métier.
- Service des comptes : routes `/admin/*` réservées à une session de la plateforme Administration (`@PlateformeRequise`), tests de CPT-1.

## Limites connues
- La validation à deux et le compte de secours (IW-6, IW-7) arrivent avec CPT-4.
- Les liens d'invitation et de réinitialisation pointent vers l'application RH en local (`APP_PUBLIC_URL`) : l'écran d'activation est commun.

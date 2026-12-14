# Fiche de test — Utilisateurs (application Administration)

| | |
|---|---|
| **Route** | `/` de l'application Administration (`apps/admin-web`, port 3003 en local) |
| **Livrée par** | CPT-3b (reprise de l'écran du CRM, fiche [08](08-administration-utilisateurs.md)) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; droit `iam.user.read (actions : iam.user.*, iam.session.revoke en portée Tous)` |
| **Rôles de test** | administrateur local et `admin2@` (Administrateurs des comptes, D93), direction, compte1 |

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
| 7 | **Direction** | Se connecter à 3003 avec direction. | Refus neutre à la connexion (401) : seul un compte d'administration entre dans l'Administration (D93, CPT4-6) | ✔ (API, 2026-12-10) | CPT-4a |
| 8 | **Rôle d'administration exclusif** | Menu de compte1 › « Modifier les rôles » ; cocher « Administrateur des comptes ». | Les rôles métier se décochent ; le Super administrateur n'est pas proposé ; la fenêtre annonce qu'un second administrateur doit approuver | ✔ (audit, 2026-12-10) | CPT-4a |
| 9 | **Validation à deux** | Enregistrer le changement du scénario 8. | « Demande enregistrée : un second administrateur doit l'approuver » ; les rôles de compte1 ne changent pas ; la demande apparaît dans « Demandes » (fiche [69](69-demandes-administration.md)) | ✔ (audit, 2026-12-10) | CPT-4a |
| 10 | **Opérations sur un administrateur** | Sur `admin2@` : réinitialiser le second facteur, envoyer un lien de mot de passe ; puis le désactiver et le réactiver. | Les trois premières deviennent des demandes (même message) ; la désactivation est **immédiate** ; la réactivation devient une demande | ☐ | |
| 11 | **Invitation d'un administrateur** | « Inviter un utilisateur » avec le rôle Administrateur des comptes. | Demande enregistrée ; aucun compte créé ni e-mail envoyé avant l'approbation | ☐ | |

## Accessibilité
- ☐ Rejouer la liste d'accessibilité de la [fiche 08](08-administration-utilisateurs.md).
- ✔ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration`, 0 violation le 2026-12-10 (CPT-3b).

## Tests automatisés qui couvrent cet écran
- `apps/admin-web/test/admin-web.test.ts` : menu selon les droits, codes de plateforme identiques au service des comptes, corps de la coupure (toutes ou une), choix remis à zéro, aucun écran métier.
- Service des comptes : routes `/admin/*` réservées à une session de la plateforme Administration (`@PlateformeRequise`), tests de CPT-1 ; validation à deux et rôles exclusifs : `test/admin-requests.spec.ts`, `test/admin-requests.integration.spec.ts` (CPT-4a).
- `apps/admin-web/test/admin-web.test.ts` : rôle d'administration exclusif dans le sélecteur, Super administrateur masqué, annonce de la validation à deux, réponse « en attente » reconnue.

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/login — non connecté](../../accessibilite/cpt-3b-captures/connexion.png)
- [/login : refus neutre d'un compte métier — Collaborateur (chargé de compte)](../../accessibilite/cpt-3b-captures/connexion-refus-neutre-compte-metier.png)
- [/mfa, saisie du code — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/second-facteur-saisie-du-code.png)
- [/ (utilisateurs) — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/utilisateurs.png)
- [Menu des actions d'un compte — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/utilisateurs-menu-des-actions.png)
- [Fenêtre « Couper les sessions », choix de la plateforme — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/utilisateurs-dialogue-couper-les-sessions.png)
- [Fenêtre des rôles : rôle d'administration exclusif, annonce de la validation à deux — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4a-captures/roles-dialogue-administrateur-exclusif-validation-a-deux.png)
- [« Demande enregistrée » — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4a-captures/utilisateurs-demande-enregistree.png)

## Limites connues
- Le compte de secours, le superviseur et l'alerte par e-mail (IW-7, CPT4-4, CPT4-5) arrivent avec CPT-4b.
- Les liens d'invitation et de réinitialisation pointent vers l'application RH en local (`APP_PUBLIC_URL`) : l'écran d'activation est commun.

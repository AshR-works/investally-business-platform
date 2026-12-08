# Fiche de test — Connexion (application RH)

| | |
|---|---|
| **Route** | `/login` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D82 : même compte, même écran de connexion) ; écran commun `LoginScreen` de `packages/ui`, repris de la [fiche 01](01-connexion.md) du CRM |
| **Accès** | Visiteur non connecté seulement ; un utilisateur déjà connecté est redirigé vers l'accueil de l'application RH (`/`, l'Annuaire). Toute page de l'application ouverte sans session renvoie ici. |
| **Droits** | Aucun droit requis. Après connexion, le menu dépend des droits RH du profil (voir les fiches 56 à 64). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`, CRM sur `http://127.0.0.1:3000`. Comptes fictifs du domaine `demo.investally.test` ; mots de passe dans le fichier local de la pile, jamais dans le dépôt. **En local, les deux applications partagent l'hôte `127.0.0.1` : se connecter (ou se déconnecter) sur l'une remplace la session de l'autre (D196).** Un navigateur ou une fenêtre privée par compte. Le parcours connexion et second facteur a été joué sur le port 3002 le 2026-12-03 (fiche de session [jet-rh](../sessions/jet-rh.md), cas 3), sans consignation scénario par scénario.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Même écran que le CRM** | Ouvrir `http://127.0.0.1:3002/login`. | Titre « Connexion », champs « Adresse e-mail » et « Mot de passe », lien « Mot de passe oublié ? », bouton « Se connecter », étape 1 sur 2 ; titre de l'onglet « Connexion — Investally RH » | ☐ | |
| 2 | **Page protégée sans session** | Sans être connecté, ouvrir `/leave` puis `/employees`. | Rien n'est affiché avant la redirection vers `/login` | ☐ | |
| 3 | **Connexion valide** | Se connecter avec `compte1@`. | Passage au second facteur (`/mfa`, étape 2 sur 2), puis arrivée sur l'Annuaire de l'application RH (et non sur la page demandée au départ) | ☐ | |
| 4 | **Coque RH après connexion** | Après le second facteur, regarder la barre supérieure et le menu. | « Investally RH » en haut ; libellé « Ressources humaines » sous le logo ; nom et rôles de la personne ; aucune entrée vers une autre plateforme ; « Se déconnecter » en bas du menu | ☐ | |
| 5 | **Même compte que le CRM** | Se connecter sur 3002 avec un compte créé dans le CRM, sans autre manipulation. | Connexion acceptée : aucun compte propre à l'application RH | ☐ | |
| 6 | **Échecs, limitation, œil, déjà connecté** | Rejouer les scénarios 2 à 7 de la [fiche 01](01-connexion.md) sur 3002. | Même comportement que dans le CRM (même message pour un mauvais mot de passe et un compte inconnu, compte à rebours, œil) | ☐ | |
| 7 | **Session partagée en local** | Se connecter sur 3002 avec `rh@`, puis, dans le même navigateur, se connecter sur 3000 avec `compte1@` ; revenir sur 3002 et recharger. | Comportement documenté (D196) : la session de l'une remplace celle de l'autre ; ce n'est pas un défaut du jet | ☐ | |
| 8 | **Se déconnecter** | Menu › « Se déconnecter ». | Retour à `/login` de l'application RH | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 01](01-connexion.md) (clavier seul, titre unique, libellés reliés, messages annoncés, zoom 200 % et 375 px, œil avec `aria-pressed`, compte à rebours annoncé sans répétition).
- ☐ Lien d'évitement « Aller au contenu » de la coque RH, visible au focus, après connexion.
- ☐ Audit automatisé : `scripts/a11y-audit.mjs` ne couvre que le CRM ; aucun audit axe-core consigné pour cet écran sur 3002 (D197).
- ☐ Mode sombre (bouton « Passer au thème sombre » de la coque, après connexion) et affichage étroit (tiroir « Ouvrir le menu »).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « écrans de connexion communs » (`/login` monte l'écran du paquet partagé), « nom de la plateforme » (« Investally RH », accueil « Annuaire »), « sécurité » (mêmes en-têtes que le CRM, API appelée par la réécriture `/api`).
- Code commun (`packages/ui`), vérifié par les tests du CRM à travers les renvois (D194) : `apps/web/test/h2a.test.ts`, `apps/web/test/s37.test.ts`.
- API : `auth-http.integration`, `auth-flows.integration`, `auth-use-cases` (identiques pour les deux applications : même API).

## Limites connues
- Le panneau de gauche de l'écran parle du développement commercial et de la formation : texte commun à toutes les plateformes, non adapté à la RH.
- Après connexion, on arrive toujours sur l'Annuaire : la page demandée avant la connexion n'est pas rouverte.
- Comportement exact de la session partagée (scénario 7) à confirmer : le cookie de rafraîchissement est commun aux ports 3000 et 3002 (D196) ; la séparation viendra avec un nom d'hôte par plateforme.
- Pas de page « Mon compte » dans l'application RH : changement de mot de passe, codes de secours et sessions restent dans le CRM (D197).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Connexion](../../accessibilite/jet-rh-captures/connexion.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

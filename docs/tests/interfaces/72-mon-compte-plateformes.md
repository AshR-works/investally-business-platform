# Fiche de test — « Mon compte » des plateformes séparées

| | |
|---|---|
| **Routes** | `/compte` dans l'application RH (port 3002), l'Administration (3003) et la Finance (3004) ; écran commun `packages/ui/screens/account-screen.tsx` |
| **Livrée par** | D107 (arbitrage « Mon compte », dette D197) |
| **Accès** | Toute session ouverte avec second facteur sur la plateforme ; droits `iam.session.read` et `iam.session.revoke` sur ses propres sessions (tous les rôles des plateformes) |
| **Rôles de test** | `rh@` (RH), `comptable@` (Finance), `finance@` (RH et Finance), l'administrateur local (Administration) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`. Mots de passe dans `demo-accounts.json` du dossier de la pile.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Lien dans les trois applications** | Se connecter à la RH, à l'Administration puis à la Finance. | Lien « Mon compte » en bas du menu, au-dessus de « Se déconnecter », marqué comme page courante sur `/compte` | ✔ (navigateur : Finance ; tests : les trois) | 2026-12-14, équipe technique |
| 2 | **Profil** | Ouvrir « Mon compte ». | Nom, adresse et rôles de la personne connectée | ✔ (navigateur, `finance@`) | 2026-12-14, équipe technique |
| 3 | **Changer le mot de passe** | Saisir l'actuel, un nouveau conforme et sa confirmation. | Avertissement visible avant l'envoi : les autres sessions de toutes les plateformes seront fermées ; après « Modifier » : « Mot de passe modifié. Vos autres sessions ont été fermées. » | ☐ | |
| 4 | **Mot de passe refusé** | Mot de passe actuel faux ; puis nouveau trop court ; puis confirmation différente. | Message du service des comptes ; indications en direct ; bouton « Modifier » inactif tant que la saisie n'est pas valable | ☐ | |
| 5 | **Effet sur les autres plateformes** | Ouvert sur la Finance avec `finance@`, changer le mot de passe depuis la RH, puis recharger la Finance. | La Finance demande une nouvelle connexion (au plus une minute de délai, cache de l'état de session) | ☐ | |
| 6 | **Nouveaux codes de secours** | « Générer de nouveaux codes ». | Fenêtre de confirmation (Annuler a le focus) ; code du second facteur demandé si le dernier date de plus de 10 minutes ; dix codes affichés une seule fois ; « Terminer » inactif tant que l'enregistrement n'est pas coché | ✔ en partie (navigateur : confirmation, focus sur « Annuler », Échap ferme sans rien remplacer ; remplacement non joué) | 2026-12-14, équipe technique |
| 7 | **Sessions de toutes les plateformes** | Connecté à la RH et à la Finance avec `finance@`, ouvrir « Mon compte » sur l'une. | Les deux sessions, avec leur colonne « Plateforme » ; « Cette session » en premier | ✔ (navigateur, RH et Finance) | 2026-12-14, équipe technique |
| 8 | **Révoquer une session d'une autre plateforme** | Depuis la RH, « Révoquer » la session Finance, confirmer. | Message « Session … (Finance) révoquée. » ; la Finance redemande la connexion | ✔ (navigateur : depuis la Finance, session RH révoquée ; la RH redemande la connexion) | 2026-12-14, équipe technique |
| 9 | **Déconnecter tous mes autres appareils** | Bouton du tableau des sessions, confirmer. | Code du second facteur demandé si besoin ; « N autres sessions révoquées. » ; cette session reste ouverte | ☐ (tests : ✔) | |
| 10 | **Historique** | Bas de la page. | Connexions des 90 derniers jours, réussies et échouées ; « Voir les connexions plus anciennes » s'il y en a | ☐ | |
| 11 | **Administrateur des comptes** | Administration, administrateur local. | « Mon compte » accessible ; ses sessions n'incluent aucune autre plateforme (D93) | ☐ | |
| 12 | **Clavier et lecteur d'écran** | Parcourir la page au clavier. | Ordre logique, focus visible, messages annoncés (`role="status"` et `role="alert"`) | ☐ | |

# Cahier de recette — Socle commun à tous les profils

| | |
|---|---|
| **Portée** | Cas **identiques pour les dix profils** : accès, compte, navigation, ressources humaines de base, accessibilité |
| **Version** | 1.0 — 2026-11-11 |
| **À exécuter** | une fois **par profil** (colonne « Constaté » du cahier du profil : renvoyer ici « SOC-xx ✔ ») |
| **Source de vérité** | [RBAC](../../RBAC.md) (droits), `apps/crm-web/lib/modules.ts` (modules), fiches d’interface [01 à 09, 24 à 30](../README.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Cocher, dater, signer ; tout écart devient un défaut (charte, § 10).*

## Préconditions
- Pile locale avec le jeu de démonstration : `node scripts/local-stack.mjs --demo` (API sur 127.0.0.1, base jetable). Aucune donnée réelle, aucun mot de passe dans ce document : ils sont dans le fichier local des comptes de démonstration.
- Aucun courriel réel : les liens d’invitation et de réinitialisation sont lus dans le journal local de l’API.
- Un compte par profil, actif, second facteur configuré.

## Cas communs
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| SOC-01 | **Connexion et second facteur** | Ouvrir `/login`, saisir l’adresse et le mot de passe du compte de test, valider, saisir le code du second facteur. | Passage à « étape 2 sur 2 », puis arrivée sur la Vue d’ensemble. Le second facteur est **obligatoire pour tous les rôles**. | 01, 02 | ☐ | |
| SOC-02 | **Mauvais mot de passe / compte inconnu** | Saisir un mauvais mot de passe, puis une adresse inconnue. | **Même message** dans les deux cas (aucune énumération des comptes) ; après plusieurs échecs, bouton désactivé avec compte à rebours. | 01 | ☐ | |
| SOC-03 | **Première connexion par invitation** | Ouvrir le lien d’invitation (écrit dans le journal local de l’API, aucun courriel réel), choisir un mot de passe, activer le second facteur, noter les codes de secours. | Compte activé ; mot de passe affichable et confirmé ; **codes de secours affichés une seule fois**. Un lien déjà utilisé ou expiré est refusé. | 05 | ☐ | |
| SOC-04 | **Mot de passe oublié** | Demander un lien depuis `/forgot-password`, l’ouvrir, définir un nouveau mot de passe. | Réponse identique que le compte existe ou non ; ancien mot de passe refusé ensuite, nouveau accepté ; les autres sessions sont fermées. | 03, 04 | ☐ | |
| SOC-05 | **Mon compte** | Ouvrir « Mon compte » : lire le profil, changer le mot de passe, gérer le second facteur. | Le profil affiche le **bon rôle** ; ces droits de base sont implicites pour tout utilisateur connecté. | 06 | ☐ | |
| SOC-06 | **Sessions et connexions** | Ouvrir `/account/sessions`, repérer la session courante, en révoquer une autre. | Seules **ses propres** sessions et connexions sont listées ; une session révoquée ne donne plus accès. | 07 | ☐ | |
| SOC-07 | **Hub : modules proposés** | Ouvrir la Vue d’ensemble. | Les modules visibles sont **exactement** ceux de la section 3 du cahier du profil ; les modules non livrés sont en « À venir » et ne sont pas cliquables. | 09 | ☐ | |
| SOC-08 | **Accès direct interdit** | Taper à la main l’adresse d’un module absent de la liste du profil (section 3 « Modules absents »). | Aucune donnée affichée, aucune action possible (refus ou page introuvable). Noter le comportement exact. | 09 | ☐ | |
| SOC-09 | **Recherche globale** | Utiliser la recherche globale avec un nom d’entreprise, de personne, de session. | Elle ne propose que des éléments que le profil peut ouvrir, dans sa portée. |  | ☐ | |
| SOC-10 | **Déconnexion** | Se déconnecter, puis utiliser le bouton « Précédent » du navigateur. | Aucune donnée n’est affichée sans reconnexion ; la session est terminée. | 06 | ☐ | |
| SOC-11 | **Annuaire et organigramme** | Ouvrir « Annuaire » puis « Organigramme ». | Visibles de **tous les rôles** : identité professionnelle seulement (poste, service, contacts pro), jamais de donnée sensible. | 24, 25 | ☐ | |
| SOC-12 | **Mes absences : demander et annuler** | Dans « Mes absences », lire le solde, poser une demande d’absence, puis l’annuler. | Le solde et les demandes sont **les siens** ; demande « en attente » créée, puis annulable ; un compte non lié à une fiche employé ne peut pas demander (message clair). | 28 | ☐ | |
| SOC-13 | **Calendrier d’équipe** | Ouvrir « Calendrier d’équipe ». | Un collègue absent apparaît seulement comme « absent », **sans le type** de congé (confidentialité). | 30 | ☐ | |
| SOC-14 | **Absences à valider : jamais sa propre demande** | Si le profil est responsable direct, ouvrir « Absences à valider » ; sinon constater la liste vide. | On ne valide que les demandes de ses **collaborateurs directs** (organigramme RH) ; **jamais** sa propre demande. | 29 | ☐ | |
| SOC-15 | **Clavier, zoom, téléphone** | Parcourir l’écran d’accueil et un module au clavier seul ; zoom 200 % ; largeur 375 px. | Focus toujours visible, ordre logique, pas de piège ; pas de défilement horizontal de la page ; erreurs annoncées en texte (jamais la couleur seule). | Section « Accessibilité » de chaque fiche | ☐ | |
| SOC-16 | **Version publiée (V1)** | Pile lancée avec `RELEASED_DOMAINS=iam,hr` : se connecter avec le profil. | Seuls Vue d’ensemble, Ressources humaines, Administration (si droit) et Mon compte sont proposés ; CRM, Investudy, Finance, Reporting sont en « À venir » ; une adresse CRM tapée à la main affiche « Prévu pour les prochaines mises à jour » (même pour la Direction et le Super administrateur). | SPRINT-V1-DEPLOIEMENT-RECETTE | ☐ | |

## Écarts constatés
| Date | Profil | Cas | Description | Défaut ouvert (D…) |
|---|---|---|---|---|
| | | | | |

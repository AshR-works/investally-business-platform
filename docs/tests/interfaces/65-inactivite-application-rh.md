# Fiche de test — Avertissement d'inactivité (application RH)

| | |
|---|---|
| **Route** | Toutes les pages connectées de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | CPT-3 (IW-3, D86) ; composant commun `InactivityGuard` de `packages/ui`, logique `packages/ui/lib/inactivity.ts` |
| **Accès** | Utilisateur connecté avec second facteur |
| **Règle** | Déconnexion après **3 heures sans geste** (clavier, souris, toucher), avertissement **2 minutes avant** ; inactivité partagée entre les onglets de la plateforme ; tant que l'utilisateur agit, la session est entretenue auprès du service des comptes (au plus toutes les 10 minutes) |
| **Rôles de test** | rh, compte1 |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo` (service des comptes 3001, API RH 3011, application RH 3002). Comptes fictifs du domaine `demo.investally.test`, mots de passe dans le fichier local de la pile. Attendre trois heures n'étant pas raisonnable, on **raccourcit la durée** sur le poste local : dans la console du navigateur, `localStorage.setItem('investally:inactivite:essai-minutes', '3')`, puis recharger la page (durée de 3 minutes, avertissement après 1 minute). Ce réglage n'agit que sur `127.0.0.1` et `localhost`, entre 3 et 180 minutes ; sur un vrai domaine il est ignoré. Le retirer après l'essai : `localStorage.removeItem('investally:inactivite:essai-minutes')`. *Modifier directement l'horodatage d'activité ne suffit pas : l'onglet garde son dernier geste en mémoire.*

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Avertissement** | Connecté en rh, régler l'essai à 3 minutes (préconditions), recharger, ne plus toucher la page pendant 1 minute. | Fenêtre « Toujours là ? » : compte à rebours (« 1 min 59 s » puis décroissant), boutons « Se déconnecter » et « Rester connecté » ; le focus est sur « Rester connecté » | ☐ | |
| 2 | **Rester connecté** | Activer « Rester connecté » (Entrée). | La fenêtre se ferme ; « Session prolongée » est annoncé ; la navigation continue sans reconnexion | ☐ | |
| 3 | **Échap** | Refaire 1, puis Échap. | Même effet que « Rester connecté » | ☐ | |
| 4 | **Échéance** | Refaire 1 et laisser le compte à rebours arriver à zéro. | Retour à `/login` avec l'encadré « Session fermée — Vous avez été déconnecté après 3 h sans activité » ; recharger la page : l'encadré a disparu | ☐ | |
| 5 | **Se déconnecter** | Refaire 1, puis « Se déconnecter ». | Retour à `/login` | ☐ | |
| 6 | **Deux onglets** | Régler l'essai, ouvrir deux onglets connectés, ne toucher à aucun. | L'avertissement apparaît dans les deux ; « Rester connecté » dans l'un ferme la fenêtre dans l'autre | ☐ | |
| 7 | **Activité dans un autre onglet** | Régler l'essai, ouvrir les onglets A et B, puis cliquer régulièrement dans B pendant 2 minutes. | Aucun avertissement dans A : l'activité de B compte (partagée au plus toutes les 15 s) | ☐ | |
| 8 | **Geste fortuit** | Pendant l'avertissement, bouger la souris sans cliquer sur un bouton. | La fenêtre reste : seul un choix explicite prolonge | ☐ | |
| 9 | **Souris immobile** | Régler l'essai, laisser le curseur posé sur la page sans le bouger. | L'avertissement apparaît et l'échéance arrive : un curseur immobile ne prolonge pas la session (le navigateur émet des mouvements artificiels quand le contenu bouge dessous) | ☐ | |
| 10 | **Onglet en arrière-plan** | Régler l'essai, passer sur un autre onglet plus de 3 minutes, puis revenir. | Retour immédiat à `/login` avec « Session fermée » : l'échéance est réévaluée au retour (le navigateur ralentit les minuteries des onglets masqués) | ☐ | |

## Accessibilité (WCAG 2.2.1, réglage du délai)
- ☐ Fenêtre `role="alertdialog"`, titre et texte reliés, fond inerte, Tab et Maj+Tab restent sur les deux boutons.
- ☐ Lecteur d'écran : annonce à l'ouverture, puis à 60, 30 et 10 secondes seulement (pas une annonce par seconde).
- ☐ Au moins 20 secondes pour réagir (ici 2 minutes), prolongation d'un seul geste simple.
- ☐ Zoom 200 % et 375 px : texte et boutons lisibles, sans défilement horizontal.

## Tests automatisés qui couvrent cet écran
- `apps/hr-web/test/inactivity.test.ts` : seuils (3 h, 1 h Finance), entretien de la session (après un geste, au plus toutes les 10 min, échéance du serveur postérieure à celle de l'écran), compte à rebours, annonces, clés par plateforme, réglage d'essai limité au poste local, mouvements de souris artificiels ignorés, aucun geste compté dès que l'avertissement est décidé, réévaluation au retour sur l'onglet.
- `apps/hr-web/test/hr-web.test.ts` : l'application déclare 180 minutes.
- `scripts/a11y-audit-plateformes.mjs` : scénarios 1 à 4 joués sans geste, de bout en bout (Edge lancé sans ralentissement des minuteries).
- Service des comptes : durée d'inactivité de 3 h (1 h Finance) et prolongation au rafraîchissement (`session-policy`, `user-session`).

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fenêtre « Toujours là ? » (durée d'essai raccourcie) — RH](../../accessibilite/cpt-3a-captures/inactivite-dialogue-toujours-la.png)
- [/login après l'échéance : « Session fermée » — RH](../../accessibilite/cpt-3a-captures/connexion-session-fermee-apres-inactivite.png)

## Limites connues
- Le CRM n'a pas d'avertissement : il est encore servi par l'ancienne API (8 h d'inactivité) jusqu'au lot CRM.
- Une saisie en cours est perdue à l'échéance (pas de brouillon).
- Onglet masqué : le navigateur peut ralentir les minuteries jusqu'à une par minute ; la session peut donc être fermée jusqu'à une minute après l'échéance, jamais avant, et l'écran est réévalué dès le retour sur l'onglet.

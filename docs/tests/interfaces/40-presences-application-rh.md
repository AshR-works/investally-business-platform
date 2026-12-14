# Fiche de test — Présences (application RH)

| | |
|---|---|
| **Route** | `/presences` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | RH-5b (droits : RH-5a, D84) ; écran repris de la [fiche 39](39-presences.md) du CRM |
| **Accès** | Lecture : `hr.presence.read` (tous les rôles du personnel). Portée Tous pour la RH, la Direction et le Super administrateur ; portée **Équipe** pour le Manager d'équipe (collaborateurs directs de l'organigramme RH) ; sinon sa seule ligne. Menu › Présences. |
| **Droits** | **Déclarer** : `hr.presence.declare` en portée Propre (soi), Équipe (manager : soi et ses collaborateurs directs, fenêtre de l'employé) ou Tous (RH, Super administrateur). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial), compte d'un autre service, compte sans fiche employé |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale avec le jeu de démonstration (`--version-rh --avec-rh`) : dix personnes fictives, des présences sur la semaine, `commercial@` porte le rôle Manager d'équipe. **Aucune heure, aucun lieu n'est enregistré.**

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu** | Se connecter tour à tour en rh, commercial, compte1. | « Présences » apparaît pour les trois ; l'entrée est active sur `/presences` | ✔ | 2026-12-07, recette RH-5b |
| 2 | **RH : tout le personnel** | En RH, ouvrir Présences. | Une ligne par personne (10) ; toutes les cases de la fenêtre sont modifiables ; filtre par service ; note « pour tout le personnel de 90 jours… » | ✔ | 2026-12-07, recette RH-5b |
| 3 | **Manager : son équipe** | En commercial, ouvrir Présences. | Sa ligne « (vous) » et celles de ses 3 collaborateurs directs, rien d'autre ; pas de filtre par service ; note « pour vous et vos collaborateurs directs de 7 jours… » | ✔ (4 lignes) | 2026-12-07, recette RH-5b |
| 4 | **Manager : déclarer pour un collaborateur** | Cliquer la case du jour d'une collaboratrice ; choisir « Télétravail » ; « Enregistrer ». | La fenêtre dit « Où travaille <nom> ce jour-là ? » ; la case passe à ⌂ ; le total du jour suit | ✔ | 2026-12-07, recette RH-5b |
| 5 | **Le collaborateur voit la saisie** | Se connecter en compte1. | Sa seule ligne ; le télétravail déclaré par son manager y figure | ✔ | 2026-12-07, recette RH-5b |
| 6 | **Fenêtre du manager** | En commercial, aller 2 semaines en arrière puis 6 semaines en avant. | Hors de 7 jours en arrière et 30 jours en avant, les cases de l'équipe ne sont pas modifiables (le serveur refuse aussi) | ☐ | |
| 7 | **Absence validée** | Regarder une collaboratrice sur un jour de congé validé. | Case ✕ « absent (absence validée) », non modifiable, même pour le manager | ☐ | |
| 8 | **Manager hors de son équipe** | En manager, vérifier qu'aucune personne d'un autre service n'apparaît. | Aucune ligne hors des collaborateurs directs | ✔ | 2026-12-07, recette RH-5b |
| 9 | **Responsable sans le rôle** | Retirer le rôle Manager d'équipe à commercial (administration du CRM) ; ouvrir Présences. | Sa seule ligne (D84, MGR-2 et MGR-4) | ☐ | |
| 10 | **Compte sans fiche** | Se connecter avec un compte sans fiche employé. | Message « Demandez à la RH de la relier » ; aucune case modifiable | ☐ | |
| 11 | **Changer, retirer, aucun choix** | Rejouer les scénarios 4 et 5 de la fiche 39 dans l'application RH. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ✔ axe-core (WCAG 2.0 à 2.2 A et AA, bonnes pratiques) : aucune violation sur le tableau RH, le tableau manager, la fenêtre de saisie et le tableau du collaborateur (2026-12-07).
- ☐ Clavier seul : navigation de semaine, chaque case modifiable, boutons de la fenêtre ; Échap ferme la fenêtre et le focus revient à la case.
- ☐ Lecteur d'écran (écoute réelle) : chaque case dit le nom, le jour et le mode ; le titre de semaine est annoncé au changement.
- ☐ Mode sombre et affichage étroit : tableau défilant horizontalement avec la colonne des noms fixe.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH : tout le personnel](../../accessibilite/rh-5-captures/rh-presences-tout-le-personnel.png)
- [Vue du manager d'équipe](../../accessibilite/rh-5-captures/manager-presences-equipe.png)
- [Fenêtre de saisie du manager](../../accessibilite/rh-5-captures/manager-presences-dialogue-saisie.png)
- [Vue d'un collaborateur](../../accessibilite/rh-5-captures/collaborateur-presences.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/presences — RH](../../accessibilite/cpt-3a-captures/rh-presences-tout-le-personnel.png)
- [/presences — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-presences-equipe.png)
- [Fenêtre « Présence du jour » — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-presences-dialogue-saisie.png)
- [/presences — Collaborateur (chargé de compte)](../../accessibilite/cpt-3a-captures/collaborateur-presences.png)
- [/presences, en lecture — Direction](../../accessibilite/cpt-3a-captures/direction-presences.png)


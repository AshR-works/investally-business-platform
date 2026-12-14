# Fiche de test — Calendrier d'équipe (application RH)

| | |
|---|---|
| **Route** | `/leave/calendar` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 30](30-calendrier-d-equipe.md) du CRM (`/hr/leave/calendar`), code copié dans `apps/hr-web` (D193) ; visibilité du type pour le manager d'équipe : RH-5a (D84) |
| **Accès** | Tout utilisateur qui détient `hr.leave.read` : onglet « Calendrier d’équipe » de Absences et congés. |
| **Droits** | **Voir** : les absences **validées** des personnes en poste de son service ; un collègue n'y lit que « absent » (ni type, ni motif). Le **type** est donné à l'employé lui-même, à son **Manager d'équipe** (collaborateurs directs de l'organigramme RH, avec le rôle), à la RH et à la Direction (portée Tous). Le choix du service est réservé à la portée Tous (RH, Direction). |
| **Rôles de test** | compte1 (collaboratrice de commercial), commercial (Responsable commercial + Manager d'équipe), rh |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Jeu de démonstration fictif : absences validées de Karim Biya (maladie passée, congé annuel dans quelques semaines) et de Sonia Manga (Support) ; aucun jour férié saisi. En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Mois courant** | Ouvrir l'onglet « Calendrier d’équipe ». | Mois en cours, aujourd'hui souligné ; une ligne par personne absente, une colonne par jour ; légende « ● journée entière · ◐ matinée seule · ◑ après-midi seul · colonnes grisées : week-end ou jour férié. » | ☐ | |
| 2 | **Collègue : « absent » seulement** | En compte1, regarder une absence de Karim Biya. | Nom et service seulement : aucun type | ☐ | |
| 3 | **Manager : type pour son équipe** | En commercial, regarder la même absence. | « Commercial · Maladie » sous le nom (Karim Biya est son collaborateur direct) | ☐ | |
| 4 | **Manager sans le rôle** | Retirer le rôle Manager d'équipe à commercial (administration du CRM) ; reconnecter ; regarder la même absence. | Plus de type : il voit « absent » comme un collègue (D84, MGR-2) | ☐ | |
| 5 | **Service** | En rh, choisir un service dans « Service » ; en commercial et compte1, chercher ce choix. | rh : seules les personnes du service ; commercial et compte1 : pas de choix, ils voient leur service | ☐ | |
| 6 | **Navigation, demi-journée, week-end, férié, mois vide, seules les validées** | Rejouer les scénarios 2 et 5 à 10 de la [fiche 30](30-calendrier-d-equipe.md) sur 3002. | Même comportement que dans le CRM (« Aucune absence validée en <mois>. » pour un mois vide) | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 30](30-calendrier-d-equipe.md) (demi-journée dite par symbole **et** texte pour lecteur d'écran, tableau légendé « Absences de <mois> », boutons « Mois précédent » et « Mois suivant » nommés).
- ☐ À 1440 px, la page elle-même ne doit pas défiler horizontalement (seul le tableau défile) : à vérifier, une barre de défilement horizontal apparaît en bas de la capture du manager.
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a), après correction de la zone défilante.
- ☐ CPT-3a : la zone défilante du calendrier reçoit le focus au clavier (Tab) et s'annonce « Calendrier des absences de <mois>, défilement horizontal » ; les flèches la font défiler (règle axe `scrollable-region-focusable`, test de non-régression dans `apps/hr-web/test/hr-web.test.ts`).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « les onglets des absences pointent vers les adresses de l’application RH ».
- API : `hr-leave-http.integration` (calendrier, confidentialité du type), `leave-use-cases.spec` (un collègue voit « absent » sans type, trois mois au plus ; manager d'équipe), `leave-calendar.spec`.
- Web du CRM : `apps/web/test/leave.test.ts` (marques de journée et demi-journée, tri, passage d'un mois à l'autre) porte sur la copie du CRM (D193).

## Limites connues
- La [fiche 30](30-calendrier-d-equipe.md) dit « son responsable » ; depuis D84, c'est le responsable direct de l'organigramme **qui porte le rôle Manager d'équipe** (code de l'API : `canView` de `leave-use-cases.ts`). Le scénario 4 n'a pas été joué.
- Un employé ne voit que son service : un manager dont un collaborateur direct serait dans un autre service ne verrait pas son absence ici (à confirmer avec la RH si ce cas existe).
- Un mois à la fois ; trois mois au plus côté serveur. Écran en double avec le CRM (D193).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Calendrier (jet RH)](../../accessibilite/jet-rh-captures/absences-calendrier.png)
- [Vue du manager d'équipe](../../accessibilite/rh-5-captures/manager-absences-calendrier.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/leave/calendar — RH](../../accessibilite/cpt-3a-captures/rh-absences-calendrier.png)
- [/leave/calendar, après validation — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-absences-calendrier.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

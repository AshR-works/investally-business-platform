# Fiche de test — Paramètres des congés (application RH)

| | |
|---|---|
| **Route** | `/leave/settings` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 32](32-parametres-des-conges.md) du CRM (`/hr/leave/settings`), code copié dans `apps/hr-web` (D193) ; valeur de départ de 2,5 jours par mois (30 jours ouvrés par an) : RH-5c (D83) |
| **Accès** | Qui détient `hr.leave.manage` **en portée Tous** (RH, Super administrateur) : onglet « Paramètres RH » de Absences et congés. |
| **Droits** | **Modifier les règles, les types d'absence et les jours fériés** : RH et Super administrateur ; chaque changement est audité. Le Manager d'équipe n'a aucun réglage (MGR-1, D84). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Base neuve ou réglage jamais modifié : 2,5 jours par mois (sur une base existante, la migration `20261207000000_rh_5c_conges_30_jours` ne change la valeur que si elle était encore à 1,5 d'origine). Cinq types d'absence ; aucun jour férié. En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Onglet réservé à la RH** | Ouvrir Absences et congés en rh, commercial, compte1. | « Paramètres RH » pour rh seulement | ✔ (manager) | 2026-12-07, recette RH-5b |
| 2 | **Règles de départ à 30 jours** | En rh, onglet « Paramètres RH ». | « Jours acquis par mois de service » à 2,5 ; « Soit 30 jours par an pour une année complète de service. » ; « Les demi-journées sont autorisées » cochée ; samedi et solde négatif décochés | ☐ | |
| 3 | **Total annuel en direct** | Saisir 2 dans « Jours acquis par mois de service » (sans enregistrer), puis remettre 2,5. | La phrase passe à « Soit 24 jours par an… », puis revient à 30 | ☐ | |
| 4 | **Enregistrer et voir le solde suivre** | Passer à 2, « Enregistrer les règles » ; ouvrir « Soldes » ; revenir à 2,5 et enregistrer. | « Les règles sont enregistrées. » ; « Acquis » passe à 24 jours pour une année pleine, puis revient à 30 | ☐ | |
| 5 | **Manager et collaboratrice par l'adresse** | En commercial puis compte1, ouvrir `3002/leave/settings`. | Titre « Paramètres RH » et « Les règles des absences et congés sont réservées à la RH. » ; aucun réglage | ☐ | |
| 6 | **Règles refusées, conflit, samedi, types, plafond, jours fériés** | Rejouer les scénarios 3 à 9 de la [fiche 32](32-parametres-des-conges.md) sur 3002 (boutons « Nouveau type », « Ajouter », « Retirer »). | Même comportement que dans le CRM ; un réglage fait sur 3002 s'applique aussi au CRM (même API, même base) | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 32](32-parametres-des-conges.md) (onglets avec `aria-current=page`, libellés reliés, messages annoncés).
- ☐ Fenêtres « Nouveau type d’absence », « Modifier « <type> » » et « Ajouter un jour férié » : focus dans la fenêtre, Échap ferme, retour du focus.
- ☐ Audit automatisé : aucun audit axe-core consigné pour cet écran sur 3002 (D197).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « les onglets des absences pointent vers les adresses de l’application RH ».
- API : `leave-config.spec` (valeur de départ 2,5), `hr-leave-http.integration` (paramétrage, règles de départ à 2,5 après migration, verrou optimiste), `leave-use-cases.spec` (types, règles, jours fériés, audit).
- Mutants : `scripts/mutants/rh5c-conges.py` — D1 (valeur de départ ramenée à 1,5) et M1 (migration qui ne met plus la valeur à jour) : 2 sur 2 tués (recette RH-5c).
- Web du CRM : `apps/web/test/leave.test.ts` (« règles : affichage et bornes », types, jours fériés) porte sur la copie du CRM (D193).

## Limites connues
- La recette RH-5c a constaté « Paramètres RH » à 2,5 et « Soit 30 jours par an pour une année complète » sur une pile existante sans préciser l'application (CRM ou RH) ; l'état de l'application RH est visible sur la capture ci-dessous.
- La [fiche 32](32-parametres-des-conges.md) (scénario 2) demande de « passer à 2,5 », qui est désormais la valeur de départ : le scénario 4 ci-dessus passe par 2.
- Le passage de 1,5 à 2,5 par la migration n'écrit pas de ligne d'audit (tracé par la migration et la version de la ligne, recette RH-5c).
- Aucun jour férié n'est présumé (D172) ; un type se désactive, il ne se supprime pas. Écran en double avec le CRM (D193).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH : règles à 30 jours](../../accessibilite/rh-5-captures/rh-parametres-conges-30-jours.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/leave/settings — RH](../../accessibilite/cpt-3a-captures/rh-parametres-des-conges.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

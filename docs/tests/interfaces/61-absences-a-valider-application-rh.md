# Fiche de test — Absences à valider (application RH)

| | |
|---|---|
| **Route** | `/leave/approvals` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 29](29-absences-a-valider.md) du CRM (`/hr/leave/approvals`), code copié dans `apps/hr-web` (D193) ; droits du manager d'équipe : RH-5a (D84) |
| **Accès** | Qui détient `hr.leave.approve` : onglet « À valider » de Absences et congés. Depuis RH-5a : le **Manager d'équipe** (portée Équipe : ses collaborateurs directs de l'organigramme RH), la RH et le Super administrateur (portée Tous). La Direction ne valide plus. |
| **Droits** | **Valider ou refuser** : le Manager d'équipe pour ses collaborateurs directs (MGR-1), la RH pour toute demande ; **jamais sa propre demande**. Le manager n'annule pas et ne saisit pas à leur place. Un responsable de l'organigramme **sans** le rôle ne valide rien : ses demandes d'équipe vont à la RH (MGR-2). **« Toutes les demandes »** : qui lit les absences en portée Tous (RH). Hors équipe : « introuvable ». |
| **Rôles de test** | commercial (Responsable commercial + Manager d'équipe), rh, compte1 (collaboratrice de commercial), direction |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Jeu de démonstration fictif : `commercial@` porte le rôle Manager d'équipe (sur une pile créée avant RH-5a, l'attribuer dans l'administration du CRM, D201) et a deux demandes en attente de ses collaborateurs directs (Camille Ngono, congé annuel de 5 jours ; Karim Biya, permission d'une demi-journée). La demande d'Inès Abena (Investudy) a pour responsable la direction : seule la RH la voit. En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Onglet du manager** | En commercial, Absences et congés. | Onglet « À valider » présent et ouvrable | ✔ | 2026-12-07, recette RH-5b |
| 2 | **Son équipe seulement** | En commercial, onglet « À valider » (filtre « En attente » par défaut). | Description « Les demandes d’absence de vos collaborateurs directs… » ; « 2 demandes » : Camille Ngono (Congé annuel, 5 jours) et Karim Biya (Permission exceptionnelle, 0,5 jour, « (matin) ») ; rien d'Inès Abena ; pas de choix « Toutes les demandes » | ☐ | |
| 3 | **Valider** | Menu de ligne « Actions pour la demande de Camille Ngono » › « Valider » ; « Valider » dans la fenêtre. | Fenêtre « Valider la demande » avec « Commentaire (facultatif) » et « La décision est enregistrée dans l’audit. » ; « La demande est validée. » ; la demande passe dans « Validées » ; compte1 la voit validée | ☐ | |
| 4 | **Refuser** | « Refuser » sur une demande ; envoyer sans motif, puis avec motif. | Sans motif : « Motif du refus » en surbrillance avec son message, rien n'est envoyé ; avec motif : « La demande est refusée. » ; l'employé voit le motif dans « Mes absences » | ☐ | |
| 5 | **RH : toutes les demandes** | En rh, « À valider » ; choisir « Toutes les demandes » puis « Mon équipe ». | « Toutes les demandes » : trois en attente, dont celle d'Inès Abena ; « Mon équipe » : seulement les collaborateurs directs de la RH dans l'organigramme | ☐ | |
| 6 | **Sans le droit** | En compte1, puis en direction, ouvrir `3002/leave/approvals` par l'adresse. | « Votre profil ne valide pas de demandes d’absence. » ; pas d'onglet « À valider » | ☐ | |
| 7 | **Responsable sans le rôle** | Retirer le rôle Manager d'équipe à commercial (administration du CRM) ; se reconnecter sur 3002. | Plus d'onglet « À valider » ; ses demandes d'équipe sont visibles par la RH dans « Toutes les demandes » (D84, MGR-2) | ☐ | |
| 8 | **Pas sa propre demande, autre onglet, filtres** | Rejouer les scénarios 7, 8 et 10 de la [fiche 29](29-absences-a-valider.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 29](29-absences-a-valider.md) (onglets avec `aria-current=page`, aucune information par la couleur seule).
- ☐ Fenêtres « Valider la demande » et « Refuser la demande » : focus dans la fenêtre, Échap ferme, retour du focus au menu de ligne.
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a), après correction de la zone défilante.
- ☐ CPT-3a : quand le tableau déborde (écran étroit), sa zone défilante reçoit le focus au clavier et s'annonce « <légende>, défilement horizontal » ; sans débordement, aucun arrêt de tabulation en plus (tableau commun `DataTable`, test dans `apps/hr-web/test/hr-web.test.ts`).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « les onglets des absences pointent vers les adresses de l’application RH ».
- API : `leave-use-cases.spec` (« Absences — manager d’équipe (D84, MGR-1, MGR-2, MGR-4) » : sans le rôle introuvable et liste refusée, hors équipe introuvable, accorder et refuser oui, annuler et saisir non), `hr-leave-http.integration` (cas HTTP du manager), `roles.spec` (matrice des rôles), `idor-contract.integration` (route de décision).
- Mutants : `scripts/mutants/rh5a-manager.py` (14 sur 14 tués : validation sans le rôle, hors équipe, liste d'équipe ouverte, auto-validation, validation rendue à la Direction…, recette RH-5a).
- Web du CRM : `apps/web/test/leave.test.ts` porte sur la copie du CRM (D193).

## Limites connues
- La [fiche 29](29-absences-a-valider.md) décrit le circuit d'avant RH-5 (responsable direct sans rôle particulier, Direction avec « Toutes les demandes ») ; depuis D84, seul le Manager d'équipe valide pour son équipe et la Direction n'a plus l'écran. La fiche de session [rh-5](../sessions/rh-5.md) fait foi.
- MGR-2, MGR-4 à MGR-6 sont des valeurs par défaut à confirmer par la DGA ; D201 : la RH doit fournir la liste des managers avant la mise en production.
- Pas de suppléant quand le manager est absent (D170) ; aucun e-mail au manager (D169).
- Le refus « hors équipe » (404) se vérifie par l'API (Postman 90.9, non exécuté : Newman non installé, recette RH-5c), pas par l'écran, qui ne montre que l'équipe.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH (jet RH)](../../accessibilite/jet-rh-captures/absences-a-valider-vue-rh.png)
- [Vue du manager d'équipe](../../accessibilite/rh-5-captures/manager-absences-a-valider.png)
- [Fenêtre « Valider la demande » du manager](../../accessibilite/rh-5-captures/manager-absences-dialogue-valider.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/leave/approvals — RH](../../accessibilite/cpt-3a-captures/rh-absences-a-valider.png)
- [/leave/approvals, demande d'une collaboratrice — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-absences-a-valider.png)
- [Fenêtre « Valider la demande » — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-absences-dialogue-valider.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

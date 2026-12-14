# Fiche de test — Personnel (application RH)

| | |
|---|---|
| **Route** | `/employees` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 26](26-personnel.md) du CRM (`/hr/employees`), code copié dans `apps/hr-web` (D193) |
| **Accès** | Menu › Personnel pour qui détient `hr.employee.read` **en portée Tous** (RH, Direction, Super administrateur). Sans cette portée, pas d'entrée de menu ; l'adresse reste ouvrable et le serveur ne renvoie que les fiches de la portée du profil. |
| **Droits** | **Lire** : `hr.employee.read` — Tous (RH, Direction, Super administrateur) ; Équipe pour le Responsable commercial (hiérarchie **des comptes**, pas l'organigramme RH : D200) ; Propre pour les autres. Le rôle Manager d'équipe n'ajoute aucun droit sur cet écran (D84). **Créer, modifier, enregistrer une sortie, réintégrer** : RH et Super administrateur. |
| **Rôles de test** | rh, direction, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Depuis CPT-3 : pile des plateformes `node scripts/plateformes-local.mjs --seed=demo` (service des comptes, API RH, application RH sur `http://127.0.0.1:3002`), organigramme fictif de 13 fiches liées aux comptes de démonstration. Ancienne pile (`node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh`) : 11 fiches, dont une personne sortie. En local, se connecter sur une application remplace la session de l'autre (D196) : un navigateur par compte.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu** | Se connecter en rh, direction, commercial, compte1. | « Personnel » au menu pour rh et direction seulement ; ni pour le manager ni pour la collaboratrice | ✔ (manager) | 2026-12-07, recette RH-5b |
| 2 | **RH : tout le personnel** | En rh, ouvrir Personnel. | 13 en poste au départ avec la pile des plateformes (10 avec l’ancienne pile) ; bouton « Nouvel employé » ; menu de ligne ; **aucun** encadré des écarts (retiré en CPT-2, D90) ; fil d'Ariane « ← Annuaire » | ☐ | |
| 3 | **Direction : lecture seule** | En direction, ouvrir Personnel. | Toutes les fiches ; ni « Nouvel employé » ni action de ligne | ☐ | |
| 4 | **Manager par l'adresse** | En commercial, ouvrir `3002/employees` par l'adresse. | Sa fiche et celles de ses collaborateurs **directs dans l'organigramme RH** (LC-3, CPT-2) ; aucun « Nouvel employé », aucune action | ☐ | |
| 5 | **Collaboratrice par l'adresse** | En compte1, ouvrir `3002/employees`. | Sa seule fiche ; aucune action | ☐ | |
| 6 | **Créer, modifier, sortir, réintégrer** | En rh, rejouer les scénarios 1 et 3 à 11 de la [fiche 26](26-personnel.md) sur 3002. | Même comportement que dans le CRM ; une fiche créée apparaît aussi dans l'annuaire et l'organigramme de l'application RH, et dans le CRM (même API, même base) | ☐ | |
| 7 | **Organigramme et manager** | En rh, changer le responsable d'une personne de l'équipe de commercial ; reconnecter commercial. | Le changement d'organigramme change l'équipe du manager pour les absences et les présences (D84, MGR-4), pas la liste de cet écran (hiérarchie des comptes, D200) | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 26](26-personnel.md) (fenêtre de saisie, menu de ligne « Actions pour <nom> », messages annoncés).
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « menu de l’application RH » (« un employé sans droit RH étendu ne voit pas « Personnel » », entrée active sur `/employees/…`).
- API : `hr-employees-http.integration` (cycle, droits et portée, équipe = organigramme, archivage, verrou optimiste, audit ; dans `apps/rh-api`), `employee-use-cases.spec`, `employee.spec`, `idor-contract.integration`.
- Web du CRM : `apps/web/test/n7-hr.test.ts` porte sur la copie du CRM (`apps/web/lib/hr.ts`), pas sur `apps/hr-web/lib/hr.ts` (D193).

## Limites connues
- Écran en double avec le CRM (D193) ; aucun test ne vérifie que les deux copies restent identiques.
- La portée Équipe de cet écran suit la hiérarchie des comptes, celle des absences et présences suit l'organigramme RH (D200) : le manager peut voir ici une liste différente de son équipe RH.
- L'écran est atteignable par son adresse sans entrée de menu : comportement voulu (le serveur filtre), hérité du CRM.
- Pas d'export du personnel ni d'historique des postes.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH](../../accessibilite/jet-rh-captures/personnel-vue-rh.png)
- [Vue du manager d'équipe, ouverte par l'adresse](../../accessibilite/rh-5-captures/manager-personnel-equipe.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/employees — RH](../../accessibilite/cpt-3a-captures/rh-personnel.png)
- [/employees, son équipe d'après l'organigramme — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-personnel-equipe.png)
- [/employees, tout le personnel en lecture — Direction](../../accessibilite/cpt-3a-captures/direction-personnel.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

# Fiche de test — Fiche d'un employé (application RH)

| | |
|---|---|
| **Route** | `/employees/[id]` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 27](27-fiche-employe.md) du CRM (`/hr/employees/[id]`) ; seuls diffèrent les liens de retour (`/employees`) |
| **Accès** | Depuis le nom d'un employé dans [Personnel](57-personnel-application-rh.md) ou l'encadré des écarts, ou par l'adresse. L'annuaire et l'organigramme ne mènent pas à la fiche. |
| **Droits** | **Lire** : `hr.employee.read` selon la portée — Tous (RH, Direction, Super administrateur) ; Équipe pour le Responsable commercial (hiérarchie des comptes, D200) ; Propre pour les autres. Le rôle Manager d'équipe n'ajoute rien ici. Hors portée : « introuvable ». **La consultation est enregistrée dans l'audit.** |
| **Rôles de test** | rh, direction, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Jeu de démonstration fictif (11 fiches, dont une sortie). Relever l'identifiant d'une fiche hors de l'équipe de commercial (par exemple dans la liste en rh). En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Résumé** | En rh, ouvrir une fiche depuis Personnel. | En-tête « Ressources humaines · Employé » ; État, Matricule, Poste, Service, Responsable, « Compte d’accès », « E-mail professionnel », « Téléphone professionnel », Entrée (Sortie et « Motif de sortie » pour un sorti) ; fil d'Ariane « ← Annuaire » | ☐ | |
| 2 | **Retour à la liste** | Cliquer « ← Tout le personnel ». | Retour à `3002/employees` (jamais à une adresse du CRM) | ☐ | |
| 3 | **Responsable** | Cliquer le nom du responsable en rh, puis regarder la même fiche en commercial. | rh : lien vers la fiche du responsable ; commercial : le nom sans lien | ☐ | |
| 4 | **Manager : hors portée** | En commercial, ouvrir l'adresse d'une fiche hors de son équipe, puis une adresse inventée. | « Fiche introuvable » dans les deux cas, même message | ☐ | |
| 5 | **Collaboratrice : sa fiche** | En compte1, ouvrir sa propre fiche par son adresse, puis celle d'un collègue. | Sa fiche s'ouvre ; celle du collègue est « Fiche introuvable » | ☐ | |
| 6 | **Aucune donnée sensible, audit** | Rejouer les scénarios 2 et 6 de la [fiche 27](27-fiche-employe.md) sur 3002. | Même comportement que dans le CRM ; l'entrée d'audit est la même quelle que soit l'application | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 27](27-fiche-employe.md).
- ☐ Le chargement est annoncé (« Chargement de la fiche de l’employé… ») ; l'erreur « introuvable » est annoncée (`role=alert`).
- ☐ Audit automatisé : aucun audit axe-core consigné pour cet écran sur 3002 (D197).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « menu de l’application RH » (« ne reprend ni contrats ni parcours, et ne liste aucune autre plateforme » : aucun `href` ni `listHref` vers `/companies`, `/offers`, `/training`, `/commissions` ou `/hr/…` ; entrée active « Personnel » sur `/employees/…`).
- API : `hr-employees-http.integration` (portée, 404 identique, audit de consultation), `idor-contract.integration`.
- Web du CRM : `apps/web/test/n7-hr.test.ts` porte sur la copie du CRM (D193).

## Limites connues
- Écran en double avec le CRM (D193).
- Fiche en lecture : les modifications se font depuis la liste du personnel.
- Le lien « ← Tout le personnel » est proposé aussi à qui n'a pas l'entrée de menu Personnel ; il ouvre la liste réduite à sa portée.

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH](../../accessibilite/jet-rh-captures/fiche-employe-vue-rh.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/employees/[id] — RH](../../accessibilite/cpt-3a-captures/rh-fiche-employe.png)
- [/employees/[id], sa propre fiche — Collaborateur (chargé de compte)](../../accessibilite/cpt-3a-captures/collaborateur-sa-fiche.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

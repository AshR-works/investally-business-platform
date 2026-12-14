# Fiche de test — Mes absences (application RH)

| | |
|---|---|
| **Route** | `/leave` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 28](28-mes-absences.md) du CRM (`/hr/leave`), code copié dans `apps/hr-web` (D193) ; congés à 30 jours ouvrés : RH-5c (D83) |
| **Accès** | Tout utilisateur qui détient `hr.leave.read` : Menu › Absences et congés (premier onglet « Mes absences »). |
| **Droits** | **Lire ses demandes et son solde** : portée Propre pour tous, y compris le Manager d'équipe. **Demander** : tout employé dont le compte est lié à une fiche ; seule la RH (portée Tous de `hr.leave.create`) choisit un autre employé (validée d'emblée) et saisit dans le passé. Le Manager d'équipe **ne demande pas** pour ses collaborateurs (D84, RH-5a). **Annuler** : comme dans le CRM. |
| **Rôles de test** | compte1 (collaboratrice de commercial), commercial (Responsable commercial + Manager d'équipe), rh, un compte sans fiche employé |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Règles de départ : 2,5 jours acquis par mois (30 jours ouvrés par an, RH-5c). `compte1@` a une demande de congé annuel de 5 jours en attente. En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Solde à 30 jours** | En compte1, ouvrir Absences et congés. | Cinq cartes : Disponible 25 jours, Acquis 30 jours, Ajustements 0 jour, Pris 0 jour, En attente 5 jours | ☐ | |
| 2 | **Onglets selon le profil** | Comparer compte1, commercial et rh. | compte1 : « Mes absences », « Calendrier d’équipe » ; commercial : en plus « À valider » ; rh : les cinq onglets (avec « Soldes » et « Paramètres RH ») | ☐ | |
| 3 | **Demande valide** | En compte1, « Demander une absence » ; type Congé annuel, deux jours ouvrés futurs ; « Envoyer la demande ». | « La demande est enregistrée. » ; la ligne « En attente » ; « En attente » du solde augmente ; la demande apparaît chez commercial dans « À valider » (sur 3002 comme sur 3000) | ☐ | |
| 4 | **Le manager ne demande pas pour son équipe** | En commercial, « Demander une absence ». | Pas de champ « Employé » : la demande est pour lui-même seulement | ☐ | |
| 5 | **Le manager n'annule pas pour son équipe** | En commercial, chercher dans « Mes absences » une demande d'un collaborateur. | Aucune : l'écran ne montre que ses propres demandes ; l'annulation d'une demande d'équipe n'existe pas pour lui (RH-5a) | ☐ | |
| 6 | **Saisie par la RH** | En rh, « Demander une absence » ; choisir un autre employé dans « Employé » (« Moi-même » par défaut). | « Saisie pour un autre employé : l’absence est validée d’emblée. » ; la demande est validée dès l'envoi | ☐ | |
| 7 | **Compte sans fiche** | Avec un compte non lié à une fiche employé. | « Aucune fiche employé n’est liée à votre compte : vous ne pouvez pas encore demander d’absence. Demandez à la RH de relier votre compte à votre fiche. » ; pas d'erreur technique | ☐ | |
| 8 | **Règles de saisie et annulation** | Rejouer les scénarios 2 et 4 à 10 de la [fiche 28](28-mes-absences.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 28](28-mes-absences.md) (barre d'onglets « Absences et congés » avec `aria-current=page`, aucune information par la couleur seule).
- ☐ Fenêtre « Demander une absence » : focus dans la fenêtre, Échap ferme, retour du focus au bouton.
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « les onglets des absences pointent vers les adresses de l’application RH », entrée active « Absences et congés » sur `/leave/…`.
- API : `hr-leave-http.integration` (dont règles de départ à 2,5 et solde d'une année pleine à 30 jours, RH-5c), `leave-use-cases.spec` (dont « Absences — manager d’équipe » : ni annuler ni saisir pour l'équipe), `leave-config.spec` (valeur de départ 2,5), `leave-request.spec`, `idor-contract.integration`.
- Mutants : `scripts/mutants/rh5c-conges.py` (2 sur 2 tués, recette RH-5c) ; `scripts/mutants/rh5a-manager.py` (recette RH-5a).
- Web du CRM : `apps/web/test/leave.test.ts` porte sur la copie du CRM (`apps/web/lib/leave.ts`), pas sur `apps/hr-web/lib/leave.ts` (D193).

## Limites connues
- Le solde de 30 jours de `compte1@` (Acquis 30, En attente 5, Disponible 25) a été constaté par la recette RH-5c sans que l'application (CRM ou RH) soit précisée ; il est visible sur la capture de l'application RH ci-dessous.
- Écran en double avec le CRM (D193).
- Une demande à cheval sur deux années compte sur l'année de début (D167) ; « aujourd'hui » en UTC (D168) ; aucune notification au manager (D169).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Mes demandes (jet RH)](../../accessibilite/jet-rh-captures/absences-mes-demandes.png)
- [Collaboratrice : solde à 30 jours](../../accessibilite/rh-5-captures/collaborateur-mes-absences-solde-30-jours.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/leave — RH](../../accessibilite/cpt-3a-captures/rh-mes-absences.png)
- [Fenêtre « Demander une absence » — RH](../../accessibilite/cpt-3a-captures/rh-absence-dialogue-demande.png)
- [/leave — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-mes-absences.png)
- [/leave, solde de 30 jours — Collaborateur (chargé de compte)](../../accessibilite/cpt-3a-captures/collaborateur-mes-absences-solde-30-jours.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

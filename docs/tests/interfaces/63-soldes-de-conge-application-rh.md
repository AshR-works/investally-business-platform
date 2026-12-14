# Fiche de test — Soldes de congé (application RH)

| | |
|---|---|
| **Route** | `/leave/balances` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 31](31-soldes-de-conge.md) du CRM (`/hr/leave/balances`), code copié dans `apps/hr-web` (D193) ; acquisition de 30 jours ouvrés par an : RH-5c (D83) |
| **Accès** | Qui détient `hr.leave.manage` **en portée Tous** (RH, Super administrateur) : onglet « Soldes » de Absences et congés. Ni le Manager d'équipe, ni la Direction, ni un collaborateur n'ont l'onglet. |
| **Droits** | **Voir les soldes de tout le personnel et les ajuster** : RH et Super administrateur. Le Manager d'équipe n'ajuste pas les soldes (MGR-1, D84) et n'a pas cet écran ; chaque employé voit le sien dans [Mes absences](60-mes-absences-application-rh.md). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Règles de départ : 2,5 jours par mois (30 jours par an). Toutes les personnes en poste du jeu fictif ont plus d'un an d'ancienneté. En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Onglet réservé à la RH** | Ouvrir Absences et congés en rh, commercial, compte1. | « Soldes » pour rh seulement ; ni pour le manager ni pour la collaboratrice | ✔ (manager) | 2026-12-07, recette RH-5b |
| 2 | **Liste à 30 jours** | En rh, onglet « Soldes », année en cours. | Les 10 employés en poste (pas la personne sortie) ; « Acquis » à 30 jours pour chacun ; Camille Ngono : En attente 5 jours, Disponible 25 jours ; Disponible = Acquis + Ajustements − Pris − En attente | ☐ | |
| 3 | **Manager par l'adresse** | En commercial, ouvrir `3002/leave/balances`. | Titre « Soldes » et « Les soldes de tout le personnel sont réservés à la RH. » ; aucune donnée | ☐ | |
| 4 | **Collaboratrice par l'adresse** | En compte1, ouvrir `3002/leave/balances`. | Même message ; aucune donnée | ☐ | |
| 5 | **Ajuster** | En rh, menu de ligne « Actions pour <nom> » › « Ajuster le solde » ; 2 et un motif ; « Enregistrer l’ajustement ». | « L’ajustement est enregistré. » ; « Ajustements » et « Disponible » changent ; le collaborateur voit le même solde dans Mes absences (3002 et 3000) | ☐ | |
| 6 | **Année, recherche, refus, ajout seul, audit** | Rejouer les scénarios 3, 4, 6, 7 et 9 de la [fiche 31](31-soldes-de-conge.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 31](31-soldes-de-conge.md) (onglets avec `aria-current=page`, champ « Rechercher un employé » nommé).
- ☐ Fenêtre « Ajuster le solde <année> » : focus dans la fenêtre, Échap ferme, retour du focus au menu de ligne.
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « les onglets des absences pointent vers les adresses de l’application RH ».
- API : `hr-leave-http.integration` (ajustements, droits ; solde d'une année pleine à 30 jours, RH-5c), `leave-use-cases.spec` (solde, seul le congé annuel décompte, ajout seul), `leave-config.spec` (valeur de départ 2,5), `seed-demo.integration` (soldes de la démonstration).
- Mutants : `scripts/mutants/rh5c-conges.py` (valeur de départ ramenée à 1,5 ; migration sans mise à jour : 2 sur 2 tués, recette RH-5c).
- Web du CRM : `apps/web/test/leave.test.ts` (ajustement : messages et bornes) porte sur la copie du CRM (D193).

## Limites connues
- **Les chiffres de la [fiche 31](31-soldes-de-conge.md) dépendent de la date de chargement du jeu** : les congés futurs de Karim Biya et d'Inès Abena sont placés quelques semaines après ce chargement. Sur la capture du 2026-12-08, ils tombent en 2027 : Karim a Pris 0 jour et Inès En attente 0 jour en 2026. Vérifier la formule plutôt que des valeurs fixes.
- Les ajustements de solde restent à la RH (MGR-1, décidé) ; aucune décision ne prévoit que le Manager d'équipe lise les soldes de son équipe : à confirmer avec la DGA si le besoin apparaît.
- Une requête de solde par employé de la page, 20 au plus (D174) ; aucun report automatique d'une année sur l'autre (D172).
- Écran en double avec le CRM (D193).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH : soldes à 30 jours](../../accessibilite/jet-rh-captures/absences-soldes.png)
- [Manager d'équipe : soldes réservés à la RH](../../accessibilite/rh-5-captures/manager-soldes-reserves-a-la-rh.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/leave/balances — RH](../../accessibilite/cpt-3a-captures/rh-soldes-de-conge.png)
- [/leave/balances : refus (réservé à la RH) — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-soldes-reserves-a-la-rh.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

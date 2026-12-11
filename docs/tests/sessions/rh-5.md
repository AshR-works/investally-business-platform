# Fiche de test — RH-5 — manager d'équipe, présences dans l'application RH, congés à 30 jours

| | |
|---|---|
| **Session** | `rh-5` |
| **Recettes de référence** | [`SPRINT-RH-5A-RECETTE.md`](../../SPRINT-RH-5A-RECETTE.md) (rôle et droits, API), [`SPRINT-RH-5B-RECETTE.md`](../../SPRINT-RH-5B-RECETTE.md) (écran des présences de l'application RH), [`SPRINT-RH-5-RECETTE.md`](../../SPRINT-RH-5-RECETTE.md) (congés à 30 jours, Postman, synthèse du lot) |
| **Étiquette** | `rh-5a-validated`, `rh-5b-validated` (5c : à la validation) |
| **Contexte** | Décisions D83 et D84 (option C), [arbitrage](../../cadrages/rh/ARBITRAGE-PROFIL-MANAGER-RH.md) · MGR-2, MGR-4 à MGR-6 : valeurs par défaut à confirmer par la DGA |
| **Écrans concernés** | Application RH : [Présences](../interfaces/40-presences-application-rh.md), [Mes absences](../interfaces/28-mes-absences.md), [Paramètres des congés](../interfaces/32-parametres-des-conges.md), onglet « À valider » des absences |

*Fiche de session de la [charte de tests](../../CHARTE-DE-TESTS.md), **dérivée des recettes** du lot : en cas de doute, la recette fait foi. Elle remplace, pour le responsable sans le rôle, les lignes 3 et 7 de la [fiche rh-4](rh-4.md).*

## Avant de commencer
- Pile locale neuve : `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh --rebuild` (base jetable) ; mots de passe des comptes fictifs dans le fichier local, jamais dans le dépôt.
- Comptes utiles : `rh`, `commercial` (Responsable commercial **et** Manager d'équipe ; responsable de trois collaborateurs dans l'organigramme), `compte1` (une de ses collaboratrices), un compte d'un autre service, la Direction.

## Vérifications à rejouer
| N° | Vérification | Résultat attendu (d'après les recettes) | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|
| 1 | Le rôle | « Manager d'équipe » existe (onzième rôle), second facteur obligatoire ; il s'ajoute au rôle métier par l'administration des comptes | ☐ | |
| 2 | Valider les absences de son équipe | Le manager voit dans « À valider » les seules demandes de ses collaborateurs directs de l'organigramme RH ; il accorde ou refuse (motif obligatoire au refus) ; il n'annule pas et ne demande pas à leur place | ☐ | |
| 3 | Hors de son équipe | Une demande d'une autre personne est « introuvable » (404), comme une demande inexistante | ☐ | |
| 4 | Responsable sans le rôle (MGR-2) | Sans le rôle, un responsable de l'organigramme n'a plus de liste « équipe » (403) ; les demandes vont à la RH | ☐ | |
| 5 | Présences de l'équipe | Le manager voit sa ligne et celles de ses collaborateurs directs ; il déclare, corrige et retire pour eux dans la fenêtre de l'employé (7 jours en arrière, 30 en avant) ; jamais sur un jour d'absence validée | ☐ | |
| 6 | Application RH | Menu Annuaire, Organigramme, Absences et congés, Présences pour le manager ; ni Personnel, ni Soldes, ni Paramètres RH | ✔ (recette RH-5b) | 2026-12-07 |
| 7 | Congés à 30 jours | Règles de départ : 2,5 jours par mois, samedi non compté ; « Soit 30 jours par an » dans les paramètres ; solde d'une année pleine : 30 jours | ☐ | |
| 8 | Réglage déjà modifié | Sur une base où la RH avait changé le réglage, la migration ne le touche pas (seule la valeur de départ 1,5 en version 1 passe à 2,5) | ☐ | |
| 9 | Postman | Parcours 90.9 de la collection : règles de départ, solde de 30 jours, indicateur de saisie d'équipe, liste « équipe » | ☐ | |
| 10 | Audit | Chaque décision du manager et chaque déclaration pour un collaborateur est tracée avec son auteur | ☐ | |

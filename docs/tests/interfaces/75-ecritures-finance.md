# Fiche de test — Écritures de l'application Finance

| | |
|---|---|
| **Route** | `/ecritures` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id/journaux`, `GET`, `POST`, `PUT` et `DELETE /api/v1/dossiers/:id/pieces`, `POST …/pieces/:piece/validation` et `…/contrepassation` |
| **Livrée par** | R1c-1 (saisie), R1c-2 (validation, contrepassation) ; D111 ; R1e-2b (taxe sur les lignes, D120, route `GET /dossiers/:id/taxes?date=`) |
| **Accès** | Session **Finance** avec second facteur ; lecture `finance.entry.read` (huit rôles), saisie et contrepassation `finance.entry.create` (agent de saisie, comptable), validation `finance.entry.validate` (comptable, responsable financier) : valeurs par défaut à confirmer |
| **Rôles de test** | `saisie@` (agent de saisie), `comptable@` (comptable), `finance@` (responsable financier : valide, ne saisit pas), `demandeur@` (consultation), `rh@` (sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile neuve avec le plan déposé : `node scripts/plateformes-local.mjs --seed=demo` ([guide](../../TESTER-EN-LOCAL.md)). Le démarrage affiche « Journaux de démonstration (D111) : créés AC, VE, BQ1, CA, OD ». Jeu d'essai : le classeur corrigé du 2026-12-14, hors du dépôt.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Entrée de menu** | Se connecter avec `saisie@`. | Menu « Accueil », « Dossier et exercices », « Écritures », « Plan de comptes » | ☐ | |
| 2 | **Nouvelle pièce équilibrée** | « Nouvelle pièce », journal BQ1, date en novembre, libellé ; ligne 605000 au débit 250 000 ; « Équilibrer sur 521000 » ; enregistrer. | Ligne 521000 au crédit 250 000 ajoutée ; « Pièce équilibrée : prête pour la validation » ; message « Brouillon … enregistré, prêt pour la validation » ; la pièce apparaît en tête, badge « Brouillon » | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 3 | **Brouillon incomplet** | Nouvelle pièce BQ1 avec une seule ligne au débit, enregistrer. | Encadré « À corriger avant la validation » : deux lignes, déséquilibre, contrepartie 521000 ; le brouillon est enregistré quand même | ☐ (API : ✔) | |
| 4 | **Erreurs de saisie** | Montant « 12,5 » ; débit et crédit sur la même ligne ; date de l'an prochain. | Message d'erreur annoncé, rien n'est enregistré | ☐ (tests : ✔) | |
| 5 | **Modifier puis supprimer** | Ouvrir le brouillon du scénario 3, le compléter, enregistrer ; le rouvrir, « Supprimer le brouillon », confirmer. | Modification enregistrée ; fenêtre de confirmation (focus sur « Annuler ») ; pièce retirée de la liste | ☐ (API : ✔) | |
| 6 | **Modification concurrente** | Ouvrir le même brouillon dans deux onglets, enregistrer dans le premier puis dans le second. | Second enregistrement refusé : « Le brouillon a été modifié entre-temps : rechargez-le » | ☐ (API : ✔ 409) | |
| 7 | **Filtres** | Filtrer par journal, par mois, par état « Validées ». | Liste réduite ; message « Aucune pièce ne correspond » si vide | ☐ (API : ✔) | |
| 8 | **Lecture seule** | Se connecter avec `demandeur@`. | Liste visible, pas de « Nouvelle pièce » ; « Voir » ouvre la pièce sans champ modifiable ni bouton « Valider » | ☐ (API : ✔ 403 en saisie et en validation) | |
| 9 | **Jeu d'essai** | Saisir les 20 pièces du jeu d'essai corrigé. | Aucune anomalie ; totaux de la liste 20 082 708 au débit et au crédit | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 10 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance | ☐ | |
| 11 | **Valider la pièce d'un autre** | `saisie@` saisit une pièce équilibrée. Se connecter avec `comptable@`, l'ouvrir, « Valider la pièce », confirmer. | Fenêtre « Valider cette pièce ? » ; message « validée sous le numéro BQ1-AAAA-000001 » ; la liste montre le numéro ; la pièce rouverte n'a plus de champ modifiable | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 12 | **Pas sa propre pièce** | Avec `comptable@`, saisir une pièce puis l'ouvrir. La faire modifier par un autre comptable, si l'on en a un. | Pas de bouton « Valider » ; texte « Vous avez saisi ou modifié cette pièce : une autre personne habilitée la valide » | ☐ (intégration : ✔ 409) | |
| 13 | **Validation bloquée** | Brouillon déséquilibré ouvert par `comptable@` ; puis brouillon équilibré modifié à l'écran sans être enregistré. | Pas de bouton « Valider », texte « Corrigez les anomalies avant la validation » ; puis bouton grisé « Enregistrez d'abord vos modifications » | ☐ | |
| 14 | **Contrepasser** | Avec `saisie@`, ouvrir une pièce validée, « Contrepasser », garder la date, créer. Valider ce brouillon avec `finance@`. | Brouillon ouvert, lignes inversées et verrouillées, référence = numéro d'origine ; validé sous le numéro suivant du journal ; la pièce d'origine affiche « Contrepassée par la pièce … » et n'offre plus « Contrepasser » ; badges « Contrepassation » et « Contrepassée » dans la liste | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 15 | **Jeu d'essai validé** | Valider avec `comptable@` les 20 pièces du scénario 9. | Numéros sans trou dans chaque journal (BQ1 de 1 à 13, VE 1 à 2, CA 1 à 3, AC 1, OD 1) | ☐ (API : ✔, soldes conformes et chaîne CONFORME) | 2026-12-14, équipe technique (API seule) |
| 16 | **Lisibilité de la liste** (défaut du 2026-12-15) | Fenêtre de 1440 pixels de large, liste « Toutes » avec une contrepassation. | « Modifier » sur une ligne ; numéro « BQ1-2026-000001 » sur une ligne ; pastilles « Brouillon » et « Contrepassation » dans leur colonne, sans mordre sur le libellé ; montants jamais coupés | ✅ capture `03-saisie-09` du 2026-12-15 (pile jetable) | |
| 17 | **Ajouter une taxe** (R1e-2b) | `comptable@`, journal VE, 15/11/2026 : 411000 au débit 119 250, 701000 au crédit 100 000 ; « Ajouter une taxe », code TVAC. | Base proposée 100 000 ; aide « Vente · taux 19,25 % au 15/11/2026 · taxe 19 250 F » ; ligne 443100 au crédit 19 250 avec « Taxe TVAC, 19,25 % sur 100 000 F = 19 250 F » ; pièce équilibrée | ✅ 2026-12-20 (pile jetable, captures `r1e2b-01`, `02`) | |
| 18 | **Taxe pour compte** | « Ajouter une taxe », TVAS, base 50 000, côté Débit. | Deux lignes : 445400 au débit 9 625 (avec la taxe), 443200 au crédit 9 625 | ✅ 2026-12-20 (`r1e2b-04`) | |
| 19 | **Écart d'un franc** | Ligne de taxe portée à 19 300, puis à 19 251 (banque ajustée). | 19 300 : « 19 250 F attendus (1 F d'écart au plus) » ; 19 251 : pièce équilibrée, aucune anomalie | ✅ 2026-12-20 (`r1e2b-03`) | |
| 20 | **Date sans taux** | Date de la pièce au 01/06/2024 (avant toute version active). | Anomalie « aucun taux du code TVAC n'est valable à la date de la pièce » ; plus de bouton « Ajouter une taxe » ; aide « Aucun code de taxe n'a de taux valable à cette date » | ✅ 2026-12-20 (`r1e2b-05`) | |
| 21 | **Droits et contrepassation** | Brouillon ouvert par `finance@` puis validé ; contrepassation d'une pièce taxée. | `finance@` voit la taxe et valide (VE-2026-000004, chaîne intacte) ; une contrepassation n'a ni « Ajouter une taxe » ni « Retirer la taxe » et garde le taux d'origine | ✅ validation 2026-12-20 (`r1e2b-06`, `07`) ; contrepassation : test de source et intégration R1e-2a | |

## Accessibilité
- ☐ Clavier : filtres, « Nouvelle pièce », chaque champ des lignes, « Ajouter une ligne », « Retirer », boutons de la fenêtre ; Échap ferme la fenêtre.
- ☐ Lecteur d'écran : chaque champ de ligne est nommé (« Débit de la ligne 2 »…) ; totaux et anomalies annoncés (`aria-live`) ; erreurs annoncées (`role="alert"`) ; l'état « Brouillon » est écrit, pas seulement coloré.
- ☐ Audit automatisé de la liste : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).
- ✅ axe-core 4.10.2 (WCAG 2.0 à 2.2, A et AA) sur la saisie de la taxe (R1e-2b, 2026-12-20, pile jetable) : panneau « Ajouter une taxe », ligne de taxe ajoutée, écart signalé : aucune violation. Le panneau est un `fieldset` avec sa légende, chaque champ est étiqueté, le calcul est annoncé (`aria-live`) et un refus aussi (`role="alert"`).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, blocs « écritures » et « validation et contrepassation » : montants, totaux et contrepartie, anomalies, corps envoyé, journaux de saisie, droits, qui peut valider et contrepasser, confirmation. Bloc « saisie de la ligne de taxe (R1e-2b, D120) » : taux et taxe en entiers, codes proposés, côté et comptes, base proposée, lignes ajoutées et refus, anomalies de taxe, droits, corps envoyé.
- `apps/finance-api/test/ecritures.integration.spec.ts` : routes, règles, version, audit, droits, anti-IDOR, validation, séparation (API et base), contrepassation (API et base).
- `apps/finance-api/src/modules/ecritures/**/*.spec.ts` et `src/cli/journaux.logic.spec.ts`.

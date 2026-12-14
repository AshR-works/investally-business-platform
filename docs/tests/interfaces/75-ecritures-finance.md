# Fiche de test — Écritures de l'application Finance

| | |
|---|---|
| **Route** | `/ecritures` de l'application Finance (`apps/finance-web`, port 3004 en local) ; API `GET /api/v1/dossiers/:id/journaux`, `GET`, `POST`, `PUT` et `DELETE /api/v1/dossiers/:id/pieces` |
| **Livrée par** | R1c-1 (D111) |
| **Accès** | Session **Finance** avec second facteur ; lecture `finance.entry.read` (huit rôles), saisie `finance.entry.create` (agent de saisie, comptable) : valeurs par défaut à confirmer |
| **Rôles de test** | `saisie@` (agent de saisie), `comptable@` (comptable), `finance@` (responsable financier, lecture), `rh@` (sans rôle Finance) |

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
| 8 | **Lecture seule** | Se connecter avec `finance@`. | Liste visible, pas de « Nouvelle pièce » ; « Voir » ouvre la pièce sans champ modifiable | ☐ (API : ✔ 403 en saisie) | |
| 9 | **Jeu d'essai** | Saisir les 20 pièces du jeu d'essai corrigé. | Aucune anomalie ; totaux de la liste 20 082 708 au débit et au crédit | ☐ (API : ✔) | 2026-12-14, équipe technique (API seule) |
| 10 | **Sans rôle Finance** | Se connecter avec `rh@`. | Pas de session Finance | ☐ | |

## Accessibilité
- ☐ Clavier : filtres, « Nouvelle pièce », chaque champ des lignes, « Ajouter une ligne », « Retirer », boutons de la fenêtre ; Échap ferme la fenêtre.
- ☐ Lecteur d'écran : chaque champ de ligne est nommé (« Débit de la ligne 2 »…) ; totaux et anomalies annoncés (`aria-live`) ; erreurs annoncées (`role="alert"`) ; l'état « Brouillon » est écrit, pas seulement coloré.
- ☐ Audit automatisé : non joué (le script d'audit des plateformes ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent cet écran
- `apps/finance-web/test/finance-web.test.ts`, bloc « écritures » : montants, totaux et contrepartie, anomalies, corps envoyé, journaux de saisie, droit de saisie, aucune validation.
- `apps/finance-api/test/ecritures.integration.spec.ts` : routes, règles, version, audit, droits, anti-IDOR.
- `apps/finance-api/src/modules/ecritures/**/*.spec.ts` et `src/cli/journaux.logic.spec.ts`.

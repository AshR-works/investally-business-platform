# R1b-2 — Dossier et exercices : recette

*Branche `sprint/fin-r1b2-exercices` · 2026-12-14 · décisions [D101, D108, D109](QUESTIONS-ET-DECISIONS.md) · lot précédent : [R1b-1](SPRINT-FIN-R1B1-RECETTE.md)*

Deuxième lot de R1 (ordre de D109). Il montre l'identité du dossier, ses exercices et leurs périodes mensuelles, et permet d'**ouvrir l'exercice suivant**. **Les clôtures de période et d'exercice ne sont pas dans ce lot.** D108 réserve leurs règles (verrou provisoire du mois, clôture bloquée tant que le dernier contrôle d'intégrité n'est pas conforme) aux réponses du RAF.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Module `exercices`** (`apps/finance-api`) | Domaine pur : ouverture d'un exercice selon D101. Les exercices se suivent sans trou ni chevauchement : le suivant commence le lendemain du précédent, même s'il est clos. Le début du premier exercice est obligatoire, la fin doit suivre le début et deux exercices au plus peuvent être ouverts. La durée est libre ; seules les dates réelles du calendrier sont acceptées. Les mêmes règles sont gardées par la base ; un refus de la base est rendu en 409 avec la règle en cause, sans le reste du message technique. |
| **Routes** | `GET /api/v1/dossiers/:id` (identité : raison sociale, pays, zone, monnaie, longueur des numéros, identifiant fiscal, RCCM) et `GET /api/v1/dossiers/:id/exercices` (exercices et périodes), au droit `finance.fiscalyear.read`. `POST /api/v1/dossiers/:id/exercices` `{ debut?, fin }`, au droit `finance.fiscalyear.open` : il crée l'exercice, la base crée ses périodes, et une ligne d'audit est écrite dans la même transaction. |
| **Droits** (valeurs par défaut **à confirmer**) | `finance.fiscalyear.read` pour les huit rôles Finance ; `finance.fiscalyear.open` pour le **responsable financier** (`FIN_MANAGER`) seul. |
| **Écran « Dossier et exercices »** (`apps/finance-web`) | Identité du dossier ; exercices du plus récent au plus ancien, avec leur état et leurs périodes. Le bouton « Ouvrir l'exercice suivant » n'apparaît qu'avec le droit. Dans la fenêtre d'ouverture, le début est imposé, la fin est proposée à douze mois, et un rappel signale que les dates ne changent plus. Quand deux exercices sont ouverts, une explication remplace le bouton. L'écran n'a aucun bouton de clôture. |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types | `tsc --noEmit` propre (API Finance, `finance-web`) |
| Unitaires de l'API Finance | **6** nouveaux, tous réussis : règle d'ouverture 5, garde de la base 1 |
| Intégration de l'API Finance (base jetable) | **61 / 61**, dont **5** nouveaux (`exercices`). Ils couvrent : le premier exercice et ses douze périodes, avec l'audit ; l'exercice suivant de six mois ; les refus 409 (autre début, troisième exercice ouvert, fin avant le début), sans écriture ; les refus 400 (dates invalides) ; la lecture par les huit rôles et l'ouverture refusée (403) aux sept autres ; les refus 401, 403 et 404. Le test d'identité liste les deux nouveaux droits. |
| `finance-web` | **18 / 18**, dont 3 nouveaux (dates, règles, écran sans clôture) ; le menu est mis à jour |
| **Mutants** | `scripts/mutants/fin-r1b2-exercices.py` : **11 sur 11 tués** : règle d'ouverture 6 (trois ouverts, début libre, fin avant le début, premier sans début, date hors calendrier, chevauchement d'un jour), service et route 2 (audit retiré, ouverture au droit de lecture, tués par le test d'intégration), droits 3 (rôle, menu, bouton) |
| Pile jetable neuve (ports décalés de 100) | Dossier de démonstration et exercice 2026 (12 périodes) créés au démarrage, plan reçu importé (210), contrôle CONFORME. API, avec `finance@` (responsable financier) : identité du dossier ; ouverture de 2027 (début déduit, 12 périodes) ; troisième exercice refusé (409, message clair). Avec `comptable@` : lecture 200, ouverture 403. **L'écran n'a pas été ouvert dans le navigateur** (fiche 74 à jouer). |

## Limites et écarts
- **Pas de clôture.** Ni la période, ni l'exercice ne se clôturent : cela attend les réponses du RAF aux points 1 et 5 de la fiche (D108). Tant qu'aucun exercice n'est clos, un dossier s'arrête donc à deux exercices ouverts.
- **Dossier en lecture seule.** L'identifiant fiscal et le RCCM du dossier de démonstration sont vides ; aucun écran ne les modifie. Le vrai dossier d'Investally attend ses données (raison sociale, identifiants), qui viendront avec la préproduction de la Finance.
- **La liste des dossiers reste au droit `finance.accounts.read`** (lot R1b-1) ; les huit rôles ont les deux droits.
- **Un exercice ouvert par erreur ne se supprime pas** (garde de la base) : la fenêtre d'ouverture le rappelle.

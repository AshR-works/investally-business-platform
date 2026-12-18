# Arbitrage : tenue de la table des taxes (fin de R1)

*2026-12-17 · **décidé : B puis C (D118)** · exigences FIN-FIS-01, FIN-SOC-07 · règles RG-TVA-01, 02, 06, 07 · lot R1 (taxes)*

## Contexte
Les taxes sont le dernier lot fonctionnel de R1, avec le jeu de test n° 1. La question posée : **qui tient la table des taxes, et par quel moyen**, c'est-à-dire qui crée un code et qui ajoute un taux daté quand la loi de finances change.

**Ce qui est déjà décidé et ne bouge pas :**
- **Aucun taux codé en dur.** Les taux sont rattachés à un pays paramétrable, avec des dates de validité (FIN-SOC-07, confirmé par le cahier de paramétrage du RAF, [FINANCE-07](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) § 2).
- **Modèle de données** ([FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md)) : `code_taxe` (pays, code, libellé, sens, compte de taxe, compte miroir, exigibilité, compte d'attente, prix TTC, rubrique de déclaration) et `code_taxe_version` (taux, taxes additionnelles, valable du, au). Les versions d'un même code ne se chevauchent pas, et **une version utilisée n'est plus modifiée** (RG-TVA-06).
- **Calcul** ([FINANCE-08](FINANCE-08-PLAN-DE-RELEASES.md), R1) : ligne par ligne, arrondi au franc, tolérance de ± 1 FCFA (RG-TVA-01, 02, 07).
- **Contenu de départ** (D111) : 25 codes de taxe **provisoires** tirés du classeur de la loi de finances 2026, soit 16 de TVA et 9 retenues ou acomptes. Ils sont conservés **hors du dépôt**, et leurs taux ne sont **pas vérifiés** : le RAF ou l'expert-comptable les valide avant la production.
- **Comptes** (D111, D116) : 443100, 443200 et 443300 pour la TVA collectée, 445400 pour la TVA sur services, 447200 pour l'AIR retenu (à confirmer par le RAF), 447800 pour les autres retenues.

**Faits vérifiés dans le code au 2026-12-17 :**
- Le schéma `comptabilite` n'a **pas encore** de table de taxes. La migration R1a-2 les renvoie explicitement à plus tard.
- La table `ligne` ne porte ni code de taxe ni base de taxe.
- Aucun droit `finance.taxes.*` n'existe dans `packages/acces`.

**Deux précédents tirent dans des sens différents :**
- **D116** (plan de comptes) : la création d'un compte est réservée à l'**administrateur des comptes**, pas au RAF.
- **[FINANCE-10](FINANCE-10-NOTE-AU-RAF-HARMONISATIONS-ET-PIECES.md) § 6** proposait au RAF une paire assouplie : « le RAF modifie le paramétrage (plan de comptes, taxes) », avec traçabilité et revue mensuelle.

L'arbitrage doit donc dire laquelle des deux logiques vaut pour les taxes.

**Pourquoi maintenant :** le lot des taxes ne peut pas démarrer sans savoir s'il comporte un écran de paramétrage et un nouveau droit. Par ailleurs, la loi de finances 2027 s'appliquera au 1er janvier : elle donne un premier cas réel de nouvelle version datée *(hypothèse : un ou plusieurs taux changent ; à vérifier à sa parution)*.

## Options
| | Option | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A** | **Statu quo : l'équipe technique écrit les taxes dans une migration.** Chaque changement de taux devient une nouvelle version de l'application. | Rien à construire en plus. Chaque changement est relu comme du code. | Chaque loi de finances demande un développeur, une relecture et un déploiement. Le RAF ne voit ni ne maîtrise sa table. Contraire à l'esprit de FIN-SOC-07 (« paramétrable »). | 🟢 |
| **B** | **Import par l'équipe technique, sans écran.** Un script `importer-taxes`, sur le modèle de `importer-plan`, charge un classeur validé par le RAF dans la base du serveur, sans redéployer. Une table en lecture seule s'affiche dans la Finance. | Rapide : il reprend le mécanisme du plan de comptes, déjà éprouvé. Le RAF valide le contenu, l'équipe technique le charge, ce qui sépare les deux rôles. Il convient tant que les 25 codes sont provisoires. | Chaque changement dépend toujours de l'équipe technique, mais sans déploiement. Pas d'historique lisible des corrections avant l'écran. | 🟢 : le script reste utile même si un écran vient ensuite |
| **C** | **Écran « Taxes » tenu par le responsable financier.** Nouveau droit `finance.taxes.manage` : créer un code, ajouter une version datée, désactiver un code. Une version utilisée reste intangible, garantie par la base. Chaque action est auditée et reprise dans la revue mensuelle du RCCI. | Le RAF est autonome à chaque loi de finances. C'est cohérent avec FINANCE-10 § 6, et c'est la cible naturelle d'un outil paramétrable. | Plus long à construire *(estimation : 4 à 6 jours avec les tests et la recette)*. Le RAF saisit, valide et paramètre : la séparation des tâches ne tient que par la revue du RCCI. Un taux erroné touche les écritures avant d'être vu. | 🟡 : on peut retirer le droit et revenir à B |
| **D** | **Écran « Taxes » tenu par l'administrateur des comptes**, sur le modèle de D116. | Cohérent avec D116. Celui qui paramètre ne passe pas d'écriture. | L'administrateur des comptes n'est pas fiscaliste : il recopie ce que le RAF lui transmet, avec un risque d'erreur de saisie. Même coût que C. Le RAF reste dépendant d'une autre personne. | 🟡 |

**Option recommandée, par étapes : B maintenant, C avant la mise en production** (voir la recommandation).

## Grille pondérée
Critères et poids par défaut de la [méthode d'arbitrage](../../METHODE-D-ARBITRAGE.md) § 3. Notes de 1 à 5 ; total = somme des poids × notes ; maximum 160.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Valeur métier | 5 | 2 | 3 | 5 | 3 |
| Risque (erreur de taux, délai d'une loi de finances) | 5 | 3 | 4 | 3 | 3 |
| Cohérence avec les décisions passées (FIN-SOC-07, D116, FINANCE-10) | 4 | 2 | 4 | 4 | 4 |
| Réversibilité | 4 | 5 | 5 | 4 | 4 |
| Coût et délai | 3 | 5 | 4 | 2 | 2 |
| Coût de maintenance | 3 | 2 | 3 | 5 | 4 |
| Expérience utilisateur (RAF) | 4 | 1 | 2 | 5 | 3 |
| Sécurité et séparation des tâches | 4 | 4 | 4 | 3 | 4 |
| **Total** | | **94** | **116** | **125** | **108** |

Calcul :
- A : 10 + 15 + 8 + 20 + 15 + 6 + 4 + 16 = 94
- B : 15 + 20 + 16 + 20 + 12 + 9 + 8 + 16 = 116
- C : 25 + 15 + 16 + 16 + 6 + 15 + 20 + 12 = 125
- D : 15 + 15 + 16 + 16 + 6 + 12 + 12 + 16 = 108

C obtient le meilleur score, mais il tient compte de l'usage à long terme, alors que les 25 codes actuels ne sont pas encore validés. D'où la recommandation par étapes.

## Risques
| Risque | Probabilité | Impact | Parade |
|---|---|---|---|
| Un taux provisoire faux sert dans des écritures validées | Moyenne tant que le RAF n'a pas validé les 25 codes | Élevé : une pièce validée ne se corrige que par contrepassation | Pas de production avant la validation des taux (D111) ; le jeu de test n° 1 au franc près le vérifie |
| La loi de finances 2027 change un taux le 1er janvier | Hypothèse à vérifier à la parution | Moyen | Nouvelle version datée, jamais une modification de l'ancienne (RG-TVA-06) ; avec B, un import ; avec C, une saisie du RAF |
| Le RAF paramètre, saisit et valide seul (C) | Certaine avec l'effectif actuel | Moyen | Audit de chaque action ; revue mensuelle du RCCI (FINANCE-10 § 6) ; alerte si la revue est en retard |
| Deux comptes contestés (TVA sur transport, impôts retenus à la source, D111) | Connue | Faible en R1 | Codes concernés marqués provisoires jusqu'à la réponse du RAF |

## Dette induite
- **B** : un import par l'équipe technique à chaque loi de finances, tant que l'écran n'existe pas. Dette à inscrire au registre (`docs/TECH-DEBT.md`), à solder avant la mise en production de la Finance.
- **C** : un nouveau droit à placer dans le catalogue (`packages/acces`) et dans la matrice des rôles à soumettre au RCCI.
- **Toutes les options** : la table `ligne` reçoit le code de taxe, la version appliquée et la base de taxe (FINANCE-09), et la saisie propose la ligne de taxe calculée. Ce travail est déjà prévu en R1 par FINANCE-08 : il ne dépend pas de cet arbitrage.

## Recommandation
**B pour clore R1, puis C avant la mise en production de la Finance.**
- **Pourquoi B maintenant** : les 25 codes sont provisoires et doivent de toute façon passer par le RAF avant la production. Un import validé par lui suffit pour les essais et pour le jeu de test n° 1, et il reprend un mécanisme déjà éprouvé (`importer-plan`). R1 se termine plus tôt.
- **Pourquoi C ensuite** : une fois la Finance en production, le RAF doit pouvoir appliquer seul une loi de finances. C'est l'option la mieux notée sur la durée.
- **Pourquoi pas D** : faire recopier des taux fiscaux par une personne qui n'en est pas responsable ajoute un risque d'erreur, sans gain de contrôle par rapport à la revue du RCCI.
- **Dissensus assumé** : C s'écarte de la logique de D116 (administrateur des comptes) pour les taxes. Je le signale. Je n'applique rien avant votre réponse.
- **Ce qui me ferait changer d'avis** : si le RCCI refuse que le RAF paramètre les taxes, alors D. Si la Finance doit passer en production avant qu'un écran soit prêt, B reste en place et sa dette est assumée.

## Décision attendue
« B puis C », « B », « C », « D » ou « statu quo ».

**Sous-décision, si C ou D** : création du droit `finance.taxes.manage`, attribué au responsable financier (C) ou à l'administrateur des comptes et au compte de secours (D).

**À demander au RAF, quelle que soit l'option** :
- la validation des 25 codes et de leurs taux ;
- le numéro de l'AIR (447200) ;
- les deux comptes contestés (TVA sur transport, impôts retenus à la source).

## Décision
**B puis C**, décidée par la Direction produit le 2026-12-17 (D118), sur la recommandation (« B puis C, comme tu recommandes »).
- **R1** : les codes de taxe sont chargés par un script `importer-taxes`, sur le modèle de `importer-plan`, à partir d'un classeur validé par le RAF. La table s'affiche en lecture seule dans la Finance.
- **Avant la mise en production de la Finance** : un écran « Taxes » tenu par le responsable financier, avec le droit `finance.taxes.manage`, l'audit de chaque action et la revue mensuelle du RCCI. Tant qu'il n'existe pas, la dette D230 reste ouverte.
- **Remplace un point de D117** : D117 sortait R1 sans taxes faute de codes et de taux validés ; les taxes entrent finalement dans R1, avec des codes **provisoires** tant que le RAF ne les a pas validés.
- **Réserves** : les 25 codes restent provisoires jusqu'à leur validation par le RAF ; le numéro de l'AIR (447200) et les deux comptes contestés restent à confirmer. La répartition du droit `finance.taxes.manage` sera soumise au RCCI avec la matrice des rôles.

# Finance — 07. Cahier de paramétrage et cas de test du RAF : confrontation avec la V1 (D96)

> **Mise à jour du 2026-12-11 (D99)** : seuls le cahier de paramétrage et le plan de comptes reçu le 2026-12-11 font foi. Les cas de test ne sont plus une référence : la recette s'appuie sur les cas de validation du cahier de paramétrage (un par section) et sur son jeu de test n° 1. Les passages ci-dessous qui s'appuient sur les cas de test sont conservés pour l'historique.

*2026-12-11 · Synthèse de deux documents remis par le responsable des affaires financières (RAF), conservés **hors du dépôt** : ce texte les reformule, sans les citer. Le troisième document reçu, le cahier des charges du 2026-12-08, est déjà traité par la [note d'orientation](FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md) et a conduit à **D96** ([ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md)). Suite : [plan de releases](FINANCE-08-PLAN-DE-RELEASES.md) et [arbitrage](ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md). **Décidé le 2026-12-11** : noyau comptable d'abord et placement ciblé des quatre écarts (D97).*

## 1. Les deux documents

| Document | Version | Nature | Utilité |
|---|---|---|---|
| **Cahier de paramétrage** du logiciel comptable, SYSCOHADA révisé | 1.1 du 2026-12-11, « à valider ensemble avant le lot 1 » | Spécification destinée au développeur : dix sections de paramétrage (S1 à S10), classées par dépendance et réparties en quatre lots. Chaque section donne les données, les valeurs par défaut, des règles numérotées (RG-xxx-nn) et un cas de validation chiffré | **Référence de construction** : les règles deviennent des tests nommés d'après leur code |
| **Cas de test** comptables, Cameroun, SYSCOHADA révisé | 1.0 du 2026-12-08 | Douze cas chiffrés au franc près (CT-01 à CT-12), tous qualifiés d'**indispensables**, avec l'écriture et le résultat attendus | **Recette** : chaque cas devient un test automatisé et une ligne de fiche de recette |

Ces deux documents **confirment D96** : le RAF attend un vrai logiciel de comptabilité, en droit OHADA et camerounais (le cahier de paramétrage ne cite plus aucune obligation française). Ils **précisent** la V1 bien au-delà du registre des exigences. Ils **débordent** aussi de la V1 sur quatre points (§ 4).

## 2. Ce que le RAF demande

### 2.1 Un ordre de construction en quatre lots
1. **Noyau** (S1 à S4) : dossier et exercices, plan de comptes, taxes, journaux. Résultat : saisir et valider des écritures, éditer journal, grand livre et balance.
2. **Tiers et facturation** (S5 à S8) : clients et fournisseurs, conditions et modes de paiement (mobile money compris), régimes fiscaux des tiers, catégories d'articles. Les factures et avoirs génèrent leurs écritures.
3. **Trésorerie** (S9) : import des relevés de banque et de mobile money, règles d'imputation, lettrage, rapprochement.
4. **Sécurité et clôture** (S10) : droits, verrouillage, clôture d'exercice, à-nouveaux, états financiers SYSCOHADA, données de la DSF.

**Méthode** : démonstration à la fin de chaque lot sur les jeux de test du RAF ; aucun lot ne démarre avant la validation comptable du précédent ; un lot est validé quand le logiciel produit la balance attendue au franc près ; toute règle découverte en route reçoit un code RG. Cette méthode recoupe la charte de tests du projet (fiche de recette, « Je valide »).

Les **budgets et le circuit des dépenses**, en V1 selon D96, n'apparaissent dans aucun des deux documents : ils restent portés par le [cadrage](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) et attendent les réponses du RCCI.

### 2.2 Les règles qui structurent le logiciel
- **Montants** en francs CFA, entiers ; l'écart d'arrondi est porté sur la dernière ligne.
- **Cameroun** : TVA à 19,25 % (17,5 % plus 10 % de centimes additionnels communaux, ventilables à part) ; exigibilité à la livraison pour les biens, à l'encaissement pour les services, au dédouanement pour les importations ; déclaration mensuelle.
- **Aucune valeur fiscale codée en dur** : taux, déclarations, identifiant fiscal (NIU) et retenues sont rattachés à un **pays** paramétrable, avec dates de validité. Cela confirme FIN-SOC-07.
- **Écritures** : pièce équilibrée d'au moins deux lignes ; brouillon modifiable sans consommer de numéro ; numéro continu sans trou, par journal et par exercice, attribué à la validation ; écriture validée ni modifiable ni supprimable, corrigée par contrepassation ; **écritures validées chaînées par empreinte**, avec contrôle d'intégrité disponible à tout moment.
- **Piste d'audit** sur les écritures et sur le paramétrage : qui, quoi, quand, avant et après.
- **Plan de comptes** : compte collectif mouvementé seulement avec un tiers ; compte mouvementé désactivé, jamais supprimé ; chaque compte des classes 1 à 8 rattaché à une **rubrique des états financiers** ; classe 9 exclue de la balance générale.
- **Mobile money** : mode de règlement à part entière, avec son journal et ses frais générés automatiquement.
- **Retenue de TVA à la source** (État, établissements publics, grandes entreprises désignées) et **TVA pour compte** des prestataires non résidents, avec pièce justificative obligatoire et datée.
- **Clôture** : pré-contrôles bloquants (aucun brouillon ; comptes d'attente 471 et de virements internes 585 soldés ; balance équilibrée ; collectifs égaux à leurs tiers) ; à-nouveaux détaillant les factures non lettrées ; exercice clos définitivement figé.

## 3. Correspondance avec le registre des exigences

| Sections et cas du RAF | Exigences du registre | Placement D96 | Remarque |
|---|---|---|---|
| S1 Dossier et exercices | FIN-SOC-06, FIN-SOC-07, FIN-SOC-11, FIN-CPT-02 | V1 | Le RAF autorise deux exercices ouverts (N et N+1) ; le registre parle du précédent jusqu'à sa clôture : à aligner (H6) |
| S2 Plan de comptes | FIN-CPT-01 | V1 | Ajoute la rubrique des états financiers par compte, utile dès la V1 même si les états viennent en V2 |
| S3 Taxes et retenues | FIN-FIS-01 | V1 | Précise les codes (normal, exonéré, export, retenue à la source, non résident, non récupérable) |
| S4 Journaux, CT-07, CT-08 | FIN-CPT-03, FIN-CPT-04, FIN-SOC-04, FIN-SOC-05 | V1 | **Chaînage par empreinte** : nouveau, à ajouter au registre |
| S5 Tiers | FIN-TIE-01 à 04 | V1 | Ajoute la balance auxiliaire égale au collectif |
| S6 Conditions et modes de paiement | FIN-TIE-01, FIN-TRE-05 | V1, sauf balance âgée en V2 | Échéancier fractionné, frais mobile money, plafond des espèces |
| S7 Régimes fiscaux des tiers | FIN-TIE-01, FIN-FIS-01 | V1 | Pièce d'exonération ou de retenue exigée, avec validité |
| S8 Catégories d'articles | FIN-BUD-01 (catégories de budget) | V1 | Rapprocher catégories d'articles et catégories de budget : une seule nomenclature |
| CT-01 à CT-04 (achat, services à l'encaissement, importation, avoir) | FIN-CPT-05, FIN-FIS-01, FIN-CPT-07 | V1 | — |
| CT-05 Règlement et lettrage partiels, relance | FIN-CPT-07, FIN-TRE-09 | V1 ; relance « plus tard » | — |
| S9, CT-06 Import des relevés, règles d'imputation, rapprochement | FIN-TRE-02, FIN-TRE-03, FIN-TRE-04 | Manuel en V1 ; import et règles en **V2** | **Écart** (§ 4) |
| CT-09 Saisie refusée sur une période close | FIN-CLO-01 | V1 | Le logiciel propose une date dans la première période ouverte |
| RG-TVA-08 État préparatoire de TVA | FIN-FIS-02 | **V2** | **Écart** (§ 4) |
| S10, CT-10 Clôture annuelle et à-nouveaux | FIN-CLO-02, FIN-CLO-03 | **V2** | **Écart** (§ 4) |
| CT-11 États financiers et DSF | FIN-EDI-04, FIN-FIS-03 | **V2** | **Écart** (§ 4) |
| CT-12 Ventilation analytique | FIN-CPT-11 | **Plus tard** | **Écart** (§ 4) |

## 4. Les quatre écarts avec D96

Le RAF qualifie d'indispensables des fonctions que D96 place en V2 ou plus tard. Ce n'est pas forcément une contradiction : « indispensable » ne dit pas « avant la mise en production ». Mais chaque écart a une **échéance réelle**, qui ne dépend pas du découpage choisi :

| # | Fonction | Placement D96 | Échéance réelle | Risque si elle manque |
|---|---|---|---|---|
| X1 | **Ventilation analytique** (CT-12) | Plus tard (multi-axes) | Dès la première facture, si la Direction veut suivre ses coûts par activité | Ventilation impossible à refaire après coup sur des écritures validées |
| X2 | **État préparatoire de la déclaration de TVA** (RG-TVA-08) | V2 | La première déclaration mensuelle après la mise en production (date limite à confirmer par le RAF) | Le RAF reconstitue la TVA à la main depuis la balance, chaque mois |
| X3 | **Clôture annuelle, à-nouveaux, états financiers et DSF** (CT-10, CT-11) | V2 | Avant la clôture du premier exercice tenu dans l'application | Exercice impossible à clore et à déclarer dans l'outil |
| X4 | **Import des relevés et règles d'imputation** (CT-06) | V2 | Aucune : la saisie manuelle reste possible | Charge de saisie, mais aucun blocage |

Le [plan de releases](FINANCE-08-PLAN-DE-RELEASES.md) et l'[arbitrage F-2](ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md) fixent le placement de chacun : X1 (forme simple) et X2 en V1, X3 en V2 avant la première clôture d'exercice, X4 en V2 (D97).

## 5. Points à harmoniser (questions au RAF)

| # | Point | Proposition |
|---|---|---|
| H1 | **Longueur des comptes** : 4 chiffres dans les cas de test, 6 dans le cahier de paramétrage | Le logiciel complète par des zéros (cas S2-A du RAF) : les cas de test restent valables |
| H2 | **Compte d'attente de la TVA exigible à l'encaissement** : deux numéros différents selon le document | Le RAF fixe le compte |
| H3 | **Centimes additionnels** : ventilation à part présentée comme facultative | Le RAF dit si Investally la suit à part |
| H4 | **Formats** : relevés de banque et de mobile money, déclaration de TVA mensuelle, DSF | Un exemple anonymisé de chaque |
| H5 | **Exercice de démarrage** : les exemples portent sur 2026 et sur 2027 | Le RAF dit sur quel exercice démarrer ; une bascule en début d'exercice reste préférable (FIN-REP-04) |
| H6 | **Exercices ouverts** : deux (N et N+1) selon le RAF, l'exercice courant plus le précédent jusqu'à sa clôture selon le registre | Autoriser les deux cas : N-1 non clos et N+1 ouvert par anticipation, jamais trois |
| H7 | **Catégories** : catégories d'articles du RAF et catégories de budget du cadrage | Une seule nomenclature, rattachée aux comptes SYSCOHADA |

## 6. Pièces que le RAF doit fournir

Elles complètent la liste de la [note au RAF](FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md) (§ 6). Toutes **anonymisées**, sans numéro de compte bancaire ni salaire individuel.

| # | Pièce | Débloque |
|---|---|---|
| P1 | Plan de comptes SYSCOHADA révisé complet (Excel), avec la **rubrique des états financiers** de chaque compte — *un fichier reçu le 2026-12-11 a été contrôlé et ne convient pas en l'état ([FINANCE-11](FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md))* | R1 |
| P2 | Codes TVA et retenues camerounais, taxes additionnelles, **modèle de déclaration mensuelle** et correspondance codes → rubriques | R1, R2 |
| P3 | Journaux utilisés, numérotation, règle des brouillons (qui valide, quand) | R1 |
| P4 | **Jeu de test n° 1** : une vingtaine d'écritures d'un mois réel et la balance attendue | R1 |
| P5 | Codification des tiers, conditions de paiement réelles, opérateurs de mobile money et leurs frais, plafond légal des espèces | R2 |
| P6 | Situations fiscales des tiers, mentions légales et pièces justificatives par régime | R2 |
| P7 | Catégories et leurs comptes ; seuil d'immobilisation ; usage du compte 481 | R2, R3 |
| P8 | Deux ou trois relevés réels de banque et de mobile money, dans leurs formats | R4 (rapprochement manuel), V2 (import) |
| P9 | Check-list de clôture actuelle ; matrice des droits (avec le RCCI) | R3, R4 |
| P10 | États financiers SYSCOHADA réels et balance correspondante ; format de la DSF | V2 |
| P11 | Réponses aux harmonisations H1 à H7 | R0 |

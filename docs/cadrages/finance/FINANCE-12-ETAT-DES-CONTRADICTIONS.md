# Finance — 12. État des contradictions entre les documents

*2026-12-11 · Lot R0. Relevé établi par l'équipe technique. Il confronte les documents reçus du RAF entre eux, puis à nos décisions (D80, D96 à D98), puis nos propres documents entre eux. Les documents du RAF sont conservés hors du dépôt : ils sont cités par leur titre, sans reproduction.*

> **Mise à jour du 2026-12-11 (D99)** : seuls le **cahier de paramétrage (CP)** et le **plan de comptes (PC)** font désormais foi. Le CDC et les CT ne sont plus des références : les points qui ne venaient que d'eux sont **sans objet** (A4, A5, B1, B2, B3, B5) ; A1 se réduit à l'écart CP / PC (6 chiffres contre 2 à 4) et A2 à l'écart CP / PC (4439 contre 4432). A3 est traité par l'option C : plan rapproché préparé, à compléter par le RAF. Restent ouverts : A1, A2 (questions H1, H2), B6 (aucun cas de test budgétaire, le CP n'en contient pas non plus) et B7.

## 1. Documents confrontés
| Réf. | Document | Version | Rôle |
|---|---|---|---|
| CDC | Cahier des charges du logiciel comptable (repère fonctionnel Sage 100) | 1.0 du 2026-12-08 | Périmètre fonctionnel, rédigé sur une base française |
| CT | Cas de test comptables, Cameroun, SYSCOHADA révisé | 1.0 du 2026-12-08 | Douze cas chiffrés (CT-01 à CT-12), base de la recette |
| CP | Cahier de paramétrage SYSCOHADA révisé | 1.1 du 2026-12-11 (deux copies reçues, identiques) | Spécification du paramétrage, sections S1 à S10 |
| PC | Plan de comptes « SYSCOHADA révisé 2017 » (tableur) | reçu le 2026-12-11 | Candidat à la pièce P1, [contrôlé dans FINANCE-11](FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md) |

## 2. Synthèse
| Famille | Nombre | Qui tranche | Bloque R1 ? |
|---|---|---|---|
| A. Documents du RAF entre eux | 5 | RAF (et expert-comptable pour le plan de comptes) | **Oui** pour A1 à A3 (plan de comptes et TVA) |
| B. Documents du RAF face à nos décisions | 7 | Direction produit, après avis du RAF | Non, sauf B1 à faire accepter avant la recette |
| C. Nos propres documents entre eux | 6 | Équipe technique (C1 : Direction produit) | Non : mises à jour de texte |

Le CP et les CT se contredisent peu entre eux et forment la référence. Le CDC est lu comme un repère fonctionnel ([FINANCE-05](FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md)) et le PC ne peut pas servir en l'état.

## 3. A — Contradictions entre les documents du RAF
| # | Sujet | Ce que disent les documents | Question liée | Proposition |
|---|---|---|---|---|
| A1 | Longueur des comptes | CT : 4 chiffres (6055, 4452) · CP : 6 chiffres (605500) · PC : 2 à 4 chiffres | H1 | Le logiciel complète par des zéros ; le RAF confirme la longueur |
| A2 | Compte d'attente de la TVA exigible à l'encaissement | CP : 4439 · CT : un sous-compte du 4432 · PC : le 4432 lui-même, intitulé « TVA facturée sur encaissements », ce qui confond le compte d'attente et le compte définitif | H2 | Le RAF fixe un seul compte ; la lecture du PC est à écarter : sans compte d'attente distinct, la TVA risque d'être déclarée avant l'encaissement, contrairement au CT-02 |
| A3 | Sens des comptes clés | CP et CT concordent (131 bénéfice, 139 perte, 4432 prestations, 4454 services extérieurs, 571 caisse, 5521 mobile money, 585 virements) · PC diverge sur 16 des 38 comptes indispensables du CP | P1 | Plan de comptes à refaire ou à exporter de l'outil actuel ([FINANCE-11](FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md)) |
| A4 | Exercices | CDC : durée libre jusqu'à 24 mois, plusieurs exercices ouverts · CP : deux exercices ouverts (N et N+1) | H6 | Exercice de 12 mois sauf cas prévus par l'AUDCIF ; deux ouverts au plus |
| A5 | Outil comptable actuel et reprise | CDC : Sage 100 en place, reprise de plusieurs exercices · CP : reprise de tiers par fichier Excel, sans historique · nos documents (ADR-0019) : Sage n'est pas utilisé | Question 1 de FINANCE-05, toujours sans réponse | Le RAF dit quel outil tient la comptabilité aujourd'hui ; la reprise reste limitée à l'exercice en cours (FIN-REP-01) sauf réponse contraire |

## 4. B — Documents du RAF face à nos décisions
| # | Sujet | Document du RAF | Notre décision | Écart | Suite proposée |
|---|---|---|---|---|---|
| B1 | **Critère de mise en production** | CT : « tous les cas notés M conformes avant la mise en production » ; CDC § 8.3 : 100 % des exigences M | D97 : import des relevés (CT-06) en V2 ; clôture annuelle, états financiers et DSF (CT-10, CT-11) en V2, avant la première clôture d'exercice | À la mise en production, 9 cas sur 12 au plus seront passables | **Obtenir l'accord écrit du RAF** sur une recette en deux temps : 9 cas à la mise en production, CT-10 et CT-11 avant la première clôture, CT-06 en V2 (la saisie manuelle des relevés restant possible) |
| B2 | Droits de l'expert-comptable | CDC § 7.2 : saisie autorisée, validation selon la mission | D98 : rôle Contrôle, lecture seule, pour une durée limitée | L'expert-comptable ne pourra pas passer ses écritures d'inventaire | Demander au RAF qui passe les écritures d'inventaire ; si c'est l'expert-comptable, lui ouvrir le rôle Saisie pour une durée limitée, ses pièces étant validées par le RAF (le socle fixe reste respecté) |
| B3 | Administrateur | CDC § 7.2 : un administrateur qui saisit, valide, paramètre et voit tout | D98 : aucun profil cumulant tout ; l'administration des comptes (identité commune) ne donne aucun droit Finance | Divergence de principe | Maintenir D98 ; l'expliquer au RAF (le CP lui-même ne prévoit pas d'administrateur) |
| B4 | Rôles | CP § S10 : quatre rôles cumulatifs (Consultation, Saisie, Comptable, Responsable), le Responsable faisant tout | D98 : huit rôles, socle fixe et paires assouplies avec revue du RCCI | Compatible : les quatre rôles du CP se retrouvent dans les huit ; le Responsable correspond au cumul prévu pour le RAF | Aucun changement ; la matrice adaptée reste demandée au RAF (pièce du CP) |
| B5 | Rôle de la Direction | CDC § 7.2 : tableaux de bord en lecture seule | D98 : DG et DGA approbateurs, signataires, valideurs des coordonnées bancaires | Le RAF ne prévoit pas la Direction dans les circuits | Maintenir D98 (choix de contrôle interne) ; le soumettre au RAF et au RCCI (note FINANCE-10, § 6) |
| B6 | Budgets | CDC : budgets en priorité « importante » (S) ; absents du CP et des CT | D80, D96, D97 : budgets et dépenses en V1 (étape 3) | Aucun jeu de test du RAF pour les budgets | Faire écrire par le RCCI ou la Direction deux ou trois cas de test budgétaires avant l'étape 3 |
| B7 | Hébergement et données personnelles | CDC : hébergement en France ou dans l'UE, RGPD | PP-Q5 (serveur) ouvert ; droit camerounais des données personnelles | Non tranché | Avis juridique (D11) et décision PP-Q5 |

## 5. C — Incohérences dans nos propres documents
Écarts de texte : des documents antérieurs n'avaient pas été mis à jour après D82, D96, D97 et D98. **C2 à C6 corrigés le 2026-12-11** (C6 sous réserve de la réponse à H6) ; C1 attend l'accord de la Direction produit.

| # | Document | Ce qu'il dit | Ce qui est décidé | Correction |
|---|---|---|---|---|
| C1 | `CLAUDE.md` (présentation, tableau des modules, priorités) | Finance = budgets et dépenses d'abord, grand livre ensuite ; « cadrage seulement (D80, ADR-0019) » | V1 = socle comptable SYSCOHADA et dépenses (D96), ordre R1 à R5 (D97), ADR-0024 (D98) ; lot R0 en cours | Mise à jour **soumise à l'accord de la Direction produit** (fichier de configuration) |
| C2 | [État d'avancement](../../livrables/05-ETAT-D-AVANCEMENT.md), ligne 14 | « Finance : budgets et dépenses, cadrage fait » | Idem C1 | Renommer la ligne et indiquer le lot R0 |
| C3 | [ADR-0019](../../adr/0019-finance-solution-propre.md), statut | « Emplacement de l'application : non décidé » | Réglé par D82 (plateforme Finance séparée) et l'ADR-0024 (`finance-api`, `finance-web`) | Ajouter « complété par l'ADR-0024 » au statut |
| C4 | [Arbitrage de l'emplacement](ARBITRAGE-FINANCE-EMPLACEMENT-PREMIERE-TRANCHE.md) | « Le choix de l'emplacement reste ouvert » | Idem C3 | Bandeau « remplacé dans les faits par D82 et l'ADR-0024 » |
| C5 | [Cadrage budgets et dépenses](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md), en-tête | « Aucun code tant que l'emplacement n'est pas choisi » | Le code attend désormais les pièces P1 à P4 ([lot R0](LOT-FINANCE-R0-CADRAGE-TECHNIQUE.md)) | Corriger la condition |
| C6 | [Registre des exigences](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md), FIN-CPT-02 | Un exercice ouvert, plus le précédent jusqu'à sa clôture | [FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md) (RG-DOS-05) : deux au plus, y compris N+1 ouvert par anticipation, comme le demande le CP | Aligner FIN-CPT-02 sur FINANCE-09 après la réponse à H6 |

## 6. Contradictions déjà résolues (pour mémoire)
| Sujet | Résolution |
|---|---|
| Base française du CDC (plan comptable général, FEC, TVA CA3, SEPA, facturation électronique française) | Hors sujet pour Investally ; le CP et les CT sont en droit OHADA et camerounais ([FINANCE-05](FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md), FIN-FIS-06) |
| Fonctions « indispensables » du RAF placées en V2 par D96 (X1 à X4) | Arbitrées par D97 : analytique simple et état de TVA en V1, clôture annuelle avant la première clôture, import bancaire en V2 ([FINANCE-07](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) § 4). Reste B1 |
| Ventilation analytique (CT-12) | Couverte par la forme simple retenue en V1 (un axe, deux sections dans le cas) |
| Chaînage des écritures (CP, RG-SEC-02) | Repris par D97 (FIN-CPT-14) et l'ADR-0024 |
| Verrouillage à deux dates (CP, S10) | Repris dans le modèle de données (table `verrouillage`) |

## 7. Suite proposée
1. **Questionnaire au RAF** : ajouter B1 (accord sur la recette en deux temps), B2 (écritures d'inventaire de l'expert-comptable) et A5 (outil actuel) aux questions H1 à H7 ; redemander la pièce P1.
2. **Correction de nos documents** C2 à C6, dans le lot R0 ; C1 sur accord.
3. **Cas de test budgétaires** (B6) à demander avant l'étape 3.

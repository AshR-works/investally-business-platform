# Arbitrage — Finance : ordre de construction de la V1 (F-1) et placement des indispensables du RAF (F-2)

*2026-12-11 · Méthode : [METHODE-D-ARBITRAGE](../../METHODE-D-ARBITRAGE.md). **Décidé le 2026-12-11 : F-1 B, F-2 C (D97).** Les notes sont des jugements de l'équipe technique, à contester. Suite du [cahier de paramétrage et des cas de test du RAF](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) ; préalable au [plan de releases](FINANCE-08-PLAN-DE-RELEASES.md).*

## 1. Contexte
- **Déjà décidé, sans changement** :
  - application Finance propre à l'entreprise (D80, ADR-0019) ;
  - plateforme séparée derrière l'identité commune (D82, ADR-0021) : la question de l'emplacement posée le 26 novembre dans l'[arbitrage de la première tranche](ARBITRAGE-FINANCE-EMPLACEMENT-PREMIERE-TRANCHE.md) est donc **dépassée** ;
  - contenu de la V1 : socle, contrôle interne, budgets et dépenses, noyau comptable SYSCOHADA, reprise ; une seule mise en production (D96, ADR-0023).
- **Ce qui est nouveau** : le RAF a remis un cahier de paramétrage (11 décembre) et douze cas de test. Il y fixe un **ordre de construction** (le noyau comptable d'abord) et qualifie d'**indispensables** quatre fonctions que D96 place en V2 ou plus tard (écarts X1 à X4).
- **Pourquoi maintenant** : le plan de releases et le modèle de données de R0 en dépendent.

## 2. F-1 — Dans quel ordre construire la V1 ?

L'ADR-0023 indique, comme parade au délai : « livrer d'abord en recette le socle, le contrôle interne et les dépenses, puis le noyau comptable ». Le RAF demande l'inverse.

### Options
| | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Dépenses d'abord** (parade de l'ADR-0023, statu quo) | Budgets, dépenses et contrôle interne en recette d'abord, puis le noyau comptable | Le circuit voulu par le DG est visible tôt ; le RCCI peut recetter le contrôle interne plus vite | Les factures et paiements doivent générer des écritures : sans noyau, il faut une écriture provisoire à refaire ; les catégories de budget pointent vers un plan de comptes pas encore importé ; contraire à la méthode du RAF | 🟡 |
| **B. Noyau comptable d'abord** (ordre du RAF) | Noyau, puis tiers et factures, puis budgets et dépenses, puis trésorerie | Chaque release s'appuie sur la précédente sans provisoire ; le RAF recette dès R1 sur son jeu de test ; les dépenses naissent branchées sur de vraies écritures | Le circuit des dépenses n'arrive en recette qu'en troisième release | 🟡 |
| **C. En parallèle** | Noyau et dépenses menés de front | Les deux avancent | Un seul développeur : deux chantiers, deux recettes, risque de ne finir ni l'un ni l'autre | 🟡 |

### Grille (poids de la méthode, notes de 1 à 5, maximum 160)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Valeur métier | 5 | 4 | 4 | 4 |
| Risque (sécurité, juridique, délai) | 5 | 3 | 4 | 2 |
| Cohérence avec l'architecture et les décisions | 4 | 3 | 4 | 3 |
| Réversibilité | 4 | 3 | 4 | 3 |
| Coût et délai | 3 | 3 | 4 | 2 |
| Coût de maintenance | 3 | 3 | 4 | 3 |
| Expérience utilisateur | 4 | 3 | 3 | 3 |
| Accessibilité et sécurité | 4 | 4 | 4 | 4 |
| **Score pondéré** | | **105** | **124** | **97** |

### Recommandation F-1 : **B**
Le module des dépenses envoie ses écritures au module comptable (ADR-0023) : le construire d'abord oblige à un provisoire. L'ordre du RAF évite cette reprise et lui permet de recetter dès la première release. La date de mise en production ne change pas, puisqu'il n'y en a qu'une à la fin de la V1.

Ce qui ferait changer d'avis : un besoin de la Direction générale de voir le circuit des dépenses en démonstration avant le noyau.

## 3. F-2 — Où placer les quatre indispensables du RAF ?

| # | Fonction | Placement D96 | Échéance réelle |
|---|---|---|---|
| X1 | Ventilation analytique (CT-12) | Plus tard | Dès la première facture : une ventilation ne se refait pas sur des écritures validées |
| X2 | État préparatoire de la déclaration de TVA (RG-TVA-08) | V2 | La première déclaration mensuelle après la mise en production |
| X3 | Clôture annuelle, à-nouveaux, états financiers, DSF (CT-10, CT-11) | V2 | Avant la clôture du premier exercice tenu dans l'application |
| X4 | Import des relevés et règles d'imputation (CT-06) | V2 | Aucune : la saisie manuelle reste possible |

### Options
| | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Statu quo D96** | X1 plus tard ; X2, X3 et X4 en V2 | V1 la plus courte ; aucune décision à modifier | TVA mensuelle reconstituée à la main ; analytique impossible sur l'historique ; aucune échéance pour X3 | 🟡 (X1 irréversible) |
| **B. Tout en V1** | X1 à X4 en V1 | Répond à toute la demande du RAF dès la production | V1 allongée d'environ 9 à 14 semaines ; contredit D96 sur la clôture annuelle et les états | 🟢 |
| **C. Placement ciblé** | X1 en version simple (un axe) et X2 en V1 ; X3 en V2 avec une **échéance** : avant la première clôture d'exercice ; X4 en V2 | Couvre les deux besoins qui commencent le premier jour, pour 2 à 3 semaines de plus ; garde l'esprit de D96 | Petit amendement à D96 ; X3 devient une échéance à tenir | 🟢 |

### Grille (maximum 160)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Valeur métier | 5 | 3 | 5 | 4 |
| Risque | 5 | 2 | 3 | 4 |
| Cohérence avec l'architecture et les décisions | 4 | 5 | 2 | 4 |
| Réversibilité | 4 | 3 | 4 | 4 |
| Coût et délai | 3 | 5 | 1 | 4 |
| Coût de maintenance | 3 | 4 | 3 | 4 |
| Expérience utilisateur | 4 | 2 | 5 | 4 |
| Accessibilité et sécurité | 4 | 4 | 4 | 4 |
| **Score pondéré** | | **108** | **112** | **128** |

### Risques
| Risque | Option | Probabilité | Impact | Parade |
|---|---|---|---|---|
| Déclaration de TVA fausse ou tardive | A | Moyenne | Pénalités | X2 en V1 (option C) |
| Exercice impossible à clore dans l'outil | A, C | Faible si l'échéance est tenue | Retour à l'ancien outil pour la clôture | Échéance de R6 inscrite au plan ; bascule en début d'exercice |
| Analytique demandée après coup | A | Moyenne | Suivi des coûts par activité impossible sur l'historique | Axe simple dès R2 (option C) |
| Mise en production repoussée | B | Forte | V1 tardive | Aucune, sinon renoncer à B |

### Dette induite
- **A** : la TVA mensuelle hors de l'outil ; un historique sans analytique.
- **B** : aucune fonctionnelle, mais une V1 plus longue.
- **C** : l'analytique multi-axes reste à faire, au-dessus de l'axe simple ; R6 devient une échéance.

### Recommandation F-2 : **C**
Les deux fonctions dont le besoin commence le premier jour (TVA mensuelle, ventilation analytique) entrent en V1, sous une forme simple. Celles dont l'échéance est la fin du premier exercice restent en V2, avec cette échéance écrite au plan.

Ce qui ferait changer d'avis : un RAF qui ne suit pas d'analytique aujourd'hui (X1 resterait « plus tard »), ou une bascule en cours d'exercice qui rapproche la première clôture (X3 passerait en V1).

## 4. Décision
**2026-12-11, Direction produit : « F-1 B, F-2 C »** (D97), selon les recommandations.

Suites données : décision consignée au registre (D97), registre des exigences mis à jour (placement de FIN-CPT-11 et FIN-FIS-02, échéance de FIN-CLO-02, FIN-CLO-03, FIN-EDI-04 et FIN-FIS-03, nouvelle exigence de chaînage des écritures), plan de releases confirmé ; la release R0 peut démarrer.

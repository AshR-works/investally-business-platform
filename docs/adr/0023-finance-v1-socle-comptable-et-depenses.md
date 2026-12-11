# ADR-0023 — Finance : la V1 réunit le socle comptable OHADA et les dépenses

| | |
|---|---|
| **Statut** | Accepté (2026-12-08, Direction produit, D96). **Complète et modifie l'[ADR-0019](0019-finance-solution-propre.md)** sur le contenu de la première tranche ; la solution propre est maintenue. Direction générale à informer. **Complété par D97** (2026-12-11) : V1 construite dans l'ordre du RAF (noyau comptable d'abord, ce qui remplace la parade « dépenses d'abord » ci-dessous) ; ventilation analytique simple et état préparatoire de la TVA mensuelle en V1 ; clôture annuelle et états financiers en V2 avant la première clôture d'exercice ([arbitrage](../cadrages/finance/ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md)). |
| **Contexte** | L'ADR-0019 plaçait en première tranche les budgets et dépenses, sans écriture au grand livre. Le responsable des affaires financières a répondu le 2026-12-08 par un cahier des charges de logiciel de comptabilité (base française, repère Sage 100). Selon D81, Finance passe en production quand lui et le RCCI la jugent opérationnelle : une V1 sans comptabilité ne remplirait pas ce critère. Investally travaille comme si l'agrément COSUMAF était acquis (2026-12-07). Développeur seul ; identité commune et RH passent avant Finance (D81, D82). |
| **Lié à** | [Note d'orientation et arbitrage](../cadrages/finance/FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md), [registre des exigences Finance](../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md), [note au responsable des affaires financières](../cadrages/finance/FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md), [cadrage budgets et dépenses](../cadrages/finance/CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md), [référentiel réglementaire](../cadrages/finance/FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md), ADR-0021 |

## Options considérées
1. **A. Statu quo** : budgets et dépenses seuls ; la comptabilité reste dans l'outil actuel, alimentée par export.
2. **B. Cahier des charges intégral** : tout ce que le responsable des affaires financières marque comme indispensable.
3. **C. Socle comptable OHADA et dépenses.**

Grille de la méthode d'arbitrage : A 106, B 83, C 106.

## Décision
**Option C.** La V1, c'est-à-dire tout ce qui doit exister avant la mise en production, comprend :
- le socle : identité commune, MFA, droits par société, fonction et journal, journal d'audit inaltérable, rien n'est supprimé, XAF, paramètres datés sans valeur codée en dur, conservation dix ans, sauvegardes testées, tolérance aux coupures ;
- le contrôle interne : séparation des tâches paramétrable, contrôle compensatoire, signatures des paiements, profils RCCI et auditeur en lecture seule, alertes, délégations ;
- les budgets et le circuit des dépenses (F-B1 à F-B11), avec la petite caisse ;
- le noyau comptable SYSCOHADA : plan de comptes, journaux, partie double, brouillard puis validation irréversible, correction par contre-passation, écritures générées depuis les factures et paiements, tiers fournisseurs et clients, trésorerie (banques, caisses, mobile money) avec rapprochement manuel, lettrage manuel, grand livre et balances, clôture de période, exports ;
- la reprise de l'exercice en cours et un fonctionnement en parallèle avec l'outil actuel pendant au moins une clôture de période.

Viennent en V2 les automatismes (import des relevés, rapprochement et lettrage automatiques), la préparation des déclarations fiscales, les états financiers SYSCOHADA et la clôture annuelle. Le détail, exigence par exigence, est dans le registre des exigences Finance.

## Conséquences
- (+) La V1 répond au besoin central du responsable des affaires financières et peut être déclarée opérationnelle.
- (+) Une seule source de vérité : les écritures naissent du circuit contrôlé, sans ressaisie.
- (−) Délai avant la production plus long qu'avec la première tranche de l'ADR-0019. Parade : livrer d'abord en recette le socle, le contrôle interne et les dépenses, puis le noyau comptable ; une seule mise en production.
- (−) Le moteur comptable (partie double, irréversibilité, clôtures) exige des tests exhaustifs et des tests de mutation sur les contrôles.
- (−) Le plan de comptes, les exports et les obligations fiscales doivent être validés par l'expert-comptable avant d'être construits.
- Le domaine Finance doit isoler un module comptable (écritures, journaux, comptes) distinct du module des dépenses, qui lui envoie ses écritures par son point d'entrée public.

## À revoir si
Le responsable des affaires financières décide de garder durablement son outil comptable actuel (l'option A redevient pertinente), une échéance de production très proche est imposée, ou les réponses du RCCI changent le contrôle interne au point d'exiger un autre découpage.

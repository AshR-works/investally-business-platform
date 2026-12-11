# Application Finance : ce que contiendra la V1

*Note au responsable des affaires financières · 2026-12-08 · Direction produit · Réponse à votre cahier des charges du 2026-12-08 (« logiciel de comptabilité, référentiel fonctionnel Sage 100 »). Le détail figure dans le [registre des exigences](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) et dans la [note d'orientation](FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md).*

## 1. En résumé
Merci pour votre cahier des charges. Nous en retenons l'essentiel : l'application Finance doit être un **vrai outil de comptabilité**, pas seulement un suivi des budgets. La V1, c'est-à-dire ce qui sera en place **avant toute mise en production**, réunira donc :
1. le **circuit des dépenses** avec ses contrôles (demande, approbation, commande, réception, facture, paiement), relié aux **budgets** ;
2. le **noyau comptable SYSCOHADA** : plan de comptes, journaux, saisie en partie double, tiers, trésorerie (banques, caisse, mobile money), grand livre, balance, clôture de période ;
3. le **socle de sécurité et de contrôle interne** attendu dans le cadre de l'agrément COSUMAF en cours.

Les automatismes (import des relevés, lettrage automatique, préparation des déclarations fiscales, états financiers complets) viendront en **V2**, peu après. Comme convenu (D81), c'est **vous et le RCCI** qui direz quand l'application est opérationnelle.

## 2. Trois adaptations à votre cahier des charges
1. **Le droit applicable est celui de l'OHADA et du Cameroun**, non le droit français. Votre texte a été transposé : plan comptable **SYSCOHADA révisé** au lieu du PCG ; obligations de l'**AUDCIF** (exercice de douze mois, écriture validée irréversible, clôture au moins trimestrielle, conservation dix ans) ; **NIU** au lieu du SIREN ; déclarations camerounaises au lieu des CA3, CA12 et du FEC ; réglementation des changes et lutte contre le blanchiment de la **CEMAC**. Le FEC, les formats SEPA, la facturation électronique française et l'indemnité de 40 € sont **sans objet**.
2. **L'application est construite en interne** (décision de la Direction générale, D80) : votre cahier des charges est traité comme une **liste d'exigences**, non comme un appel d'offres. Les parties « réponse du prestataire » et « proposition financière » ne s'appliquent pas.
3. **Sage 100 sert de repère**, non de source de reprise : nous avons noté que l'entreprise ne l'utilise pas aujourd'hui. Merci de nous corriger si ce n'est pas le cas (§ 6, question 1).

## 3. Ce qui est en V1 (incontournable avant la production)
| Domaine | Contenu |
|---|---|
| **Sécurité et traçabilité** | Même compte que les autres applications, double authentification ; droits par société, par fonction et par journal ; journal de toutes les actions sensibles ; rien n'est supprimé (annulation motivée) ; conservation dix ans ; sauvegardes testées ; travail conservé en cas de coupure |
| **Contrôle interne** | Actions incompatibles séparées (nul n'approuve sa propre demande ; réception par une autre personne que le valideur) ; contrôle compensatoire tracé si l'effectif ne permet pas de séparer ; signatures des paiements selon des seuils ; accès en lecture seule pour le RCCI et l'auditeur externe ; alertes (dépassement, doublon de facture, paiement sans justificatif) ; délégation datée en cas d'absence |
| **Budgets** | Budget par exercice, service et catégorie, chaque catégorie rattachée à un compte de charges SYSCOHADA ; révision datée et motivée ; suivi réservé, engagé, réalisé, disponible |
| **Dépenses** | Circuit complet avec justificatif à chaque étape (pièce papier numérisée acceptée) ; seuils d'approbation ; écart facture et commande contrôlé ; facture en double refusée ; **petite caisse** avec plafond et arrêté de caisse |
| **Tiers** | Fournisseurs et clients : NIU, régime fiscal, moyens de paiement (banque, mobile money) ; tout changement de coordonnées de paiement validé par une autre personne |
| **Comptabilité** | Plan SYSCOHADA extensible ; journaux (achats, ventes, banque, caisse, mobile money, opérations diverses, à-nouveaux) ; partie double, brouillard puis validation irréversible, correction par contre-passation ; **écritures générées automatiquement** depuis les factures et paiements ; lettrage manuel ; recherche des écritures et accès au justificatif depuis un état |
| **Trésorerie** | Banques, caisses et portefeuilles mobile money, chacun avec son journal ; rapprochement manuel et état de rapprochement à date ; opérations en devises avec cours daté et justificatifs |
| **Taxes** | Codes taxes paramétrés et datés, calcul automatique à la saisie ; **aucun taux écrit en dur** |
| **Éditions** | Journaux, grand livre, balances ; export de toute liste en PDF, Excel et CSV ; export pour l'expert-comptable au format qu'il indique |
| **Clôture** | Clôture de période (au moins trimestrielle) interdisant toute saisie sur la période |
| **Mise en service** | Reprise de l'exercice en cours (budgets, engagements, factures en attente, soldes d'ouverture, tiers non lettrés), contrôlée au franc près, avec procès-verbal ; fonctionnement en parallèle avec l'outil actuel pendant au moins une clôture de période |

## 4. Ce qui vient ensuite
| Échéance | Contenu |
|---|---|
| **V2** (peu après la production) | Import des relevés bancaires et mobile money ; rapprochement et lettrage automatiques ; échéancier et balance âgée ; préparation des déclarations fiscales périodiques et de la déclaration statistique et fiscale ; états financiers SYSCOHADA ; clôture annuelle et définitive ; comparaison réel, budget et N-1 ; dépenses récurrentes ; commissions des facilitateurs ; tableaux de bord de la direction |
| **Plus tard** | Analytique multi-axes ; immobilisations et amortissements (avec l'application Assets) ; trésorerie prévisionnelle ; relances clients ; fichiers de virement bancaires ; lecture automatique des factures ; télédéclaration ; bilinguisme |
| **À vérifier** | Facturation électronique camerounaise ; système minimal de trésorerie pour une société éligible ; besoin de consolidation |

## 5. Ce qui dépend du RCCI
Les règles de contrôle interne du § 3 sont des **propositions** : les réponses du RCCI (actions incompatibles, contrôle compensatoire, signatures, piste d'audit, contrôles périodiques) les confirmeront ou les corrigeront avant toute construction.

## 6. Ce dont nous avons besoin de vous
**Vos réponses**
1. Quel est l'outil comptable actuel (logiciel, tableurs, cabinet) ? Sage 100 est-il utilisé ?
2. Le contenu de la V1 (§ 3) vous permet-il de travailler ? Qu'y manque-t-il d'indispensable ?
3. Quels moyens de paiement utilisez-vous, et sous quelle forme recevez-vous les relevés (banques, mobile money) ?
4. Investudy et les autres sociétés tiennent-elles des comptes séparés ? Faut-il consolider ?
5. Système normal ou minimal de trésorerie pour chaque société ?
6. Combien d'utilisateurs, et quels volumes mensuels (factures, demandes d'achat, paiements) ?

**Vos documents** (sans montant sensible ni nom)
- Plan de comptes et journaux actuels ; services et catégories de budget.
- Matrice des rôles, des signatures, des seuils et des délégations (avec le RCCI).
- Modèles de bon de commande, d'ordre de paiement et de facture fournisseur.
- Format d'export attendu par l'expert-comptable, et la liste des déclarations fiscales avec leur calendrier.

**Vos validations**
- Le contenu de la V1 et de la V2 (§ 3 et § 4).
- La personne qui fera la recette avec vous, et le critère qui vous fera dire que l'application est opérationnelle.

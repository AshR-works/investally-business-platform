# Application Finance : vos documents reçus, ce que nous en faisons, ce qu'il nous faut encore

*Note au responsable des affaires financières · 2026-12-11 · Direction produit · Version envoyée : document Word mis en page, avec un schéma d'architecture par étape et un questionnaire séparé (hors dépôt) · Suite de la [note du 2026-12-08](FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md). Détail : [synthèse de vos documents](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md), [plan de releases](FINANCE-08-PLAN-DE-RELEASES.md).*

## 1. Merci : vos documents deviennent la référence
Votre **cahier de paramétrage** (version 1.1) et vos **douze cas de test** sont repris tels quels comme référence de construction :
- chaque règle numérotée (RG-…) devient un test automatique qui porte son code ;
- chaque cas (S1-A à S10-A, CT-01 à CT-12) devient un test et une ligne de la fiche de recette ;
- nous suivons votre méthode : une démonstration à la fin de chaque étape sur vos jeux de test, et aucune étape ne commence avant que vous ayez validé la précédente.

## 2. Ce qui a été décidé à partir de vos documents (2026-12-11)
- **Ordre de construction** : le vôtre. D'abord le noyau comptable (dossier, plan de comptes, taxes, journaux, saisie, grand livre, balance), puis les tiers et les factures, puis les budgets et les dépenses, puis la trésorerie et la clôture de période, enfin la reprise de l'exercice en cours et la mise en service.
- **En V1**, donc avant la mise en production, en plus de ce que décrivait la note du 8 décembre : une **ventilation analytique simple** (un axe, répartition en pourcentage) et l'**état préparatoire de la déclaration de TVA mensuelle**.
- **En V2**, à livrer **avant la clôture du premier exercice tenu dans l'application** : la clôture annuelle, les à-nouveaux, les états financiers SYSCOHADA et la DSF. L'import des relevés et le rapprochement automatique viennent aussi en V2 ; le rapprochement manuel est en V1.

## 3. Sept points à trancher avec vous
| # | Question | Notre proposition | Votre réponse |
|---|---|---|---|
| H1 | Vos cas de test utilisent des comptes à 4 chiffres, votre cahier de paramétrage des comptes à 6 chiffres. | Le logiciel complète par des zéros (6055 devient 605500), comme dans votre cas S2-A. | |
| H2 | Quel compte d'attente pour la TVA exigible à l'encaissement ? Deux numéros différents figurent dans vos documents. | Vous fixez le compte. | |
| H3 | Les centimes additionnels communaux sont-ils suivis à part ? | Paramétrable ; à vous de dire si Investally les ventile. | |
| H4 | Sous quelle forme recevez-vous les relevés de banque et de mobile money, et quels sont les modèles de la déclaration de TVA mensuelle et de la DSF ? | Un exemple anonymisé de chacun. | |
| H5 | Sur quel exercice démarrer ? | De préférence au début d'un exercice, après une période en parallèle. | |
| H6 | Combien d'exercices ouverts en même temps ? Vous en prévoyez deux (N et N+1). | Deux au plus : le précédent tant qu'il n'est pas clos, ou le suivant ouvert par anticipation. | |
| H7 | Catégories : vos catégories d'articles et les catégories de budget forment-elles une seule liste ? | Une seule liste, chaque catégorie rattachée à ses comptes SYSCOHADA. | |

## 4. Les pièces qu'il nous faut
Toutes **anonymisées** : sans numéro de compte bancaire, sans salaire individuel, sans nom de client ou de fournisseur réel.

| # | Pièce | Nécessaire pour | Urgence |
|---|---|---|---|
| P1 | Plan de comptes SYSCOHADA révisé complet (Excel) avec, pour chaque compte, la **rubrique des états financiers**. Le fichier reçu le 11 décembre ne convient pas : il contredit votre cahier sur 16 des 38 comptes indispensables et n'a pas de rubriques ([contrôle](FINANCE-11-CONTROLE-DU-PLAN-DE-COMPTES-RECU.md)). Un **plan rapproché** vous est remis (D99) : complétez les rubriques, vérifiez les lignes signalées, puis faites-le valider par l'expert-comptable | Étape 1 | **Avant le démarrage** |
| P2 | Codes de TVA et de retenue camerounais, taxes additionnelles ; modèle de la déclaration de TVA mensuelle et correspondance avec les codes | Étapes 1 et 2 | **Avant le démarrage** |
| P3 | Journaux utilisés, format de numérotation, et qui valide les brouillons, à quel moment | Étape 1 | **Avant le démarrage** |
| P4 | **Jeu de test n° 1** : une vingtaine d'écritures d'un mois réel et la balance attendue | Étape 1 | **Avant le démarrage** |
| P5 | Codification des tiers, conditions de paiement réelles, opérateurs de mobile money et leurs frais, plafond légal des espèces | Étape 2 | |
| P6 | Situations fiscales de vos clients et fournisseurs, mentions légales et pièces exigées par régime | Étape 2 | |
| P7 | Catégories et leurs comptes, seuil d'immobilisation, usage du compte 481 | Étapes 2 et 3 | |
| P8 | Deux ou trois relevés réels de banque et de mobile money | Étape 4 | |
| P9 | Votre check-list de clôture ; la matrice des droits (avec le RCCI) | Étapes 3 et 4 | |
| P10 | États financiers SYSCOHADA réels et balance correspondante ; format de la DSF | V2 | |
| P11 | Vos réponses aux points H1 à H7 | Étape 1 | **Avant le démarrage** |

## 5. Questions de la note du 8 décembre, toujours ouvertes
1. Quel est l'outil comptable actuel ? Sage 100 est-il utilisé ?
2. Quels moyens de paiement utilisez-vous ?
3. Investudy et les autres sociétés tiennent-elles des comptes séparés ? Faut-il consolider ?
4. Système normal ou système minimal de trésorerie pour chaque société ?
5. Combien d'utilisateurs, et quels volumes mensuels (factures, demandes d'achat, paiements) ?

## 6. Pour avis : qui fera quoi dans l'application
L'application aura huit profils, cumulables (décision du 2026-12-11) : **Consultation**, **Demandeur**, **Approbateur**, **Saisie**, **Comptable**, **Responsable financier**, **Signataire** des paiements, **Contrôle** (lecture seule). Avec l'effectif actuel, nous proposons la répartition suivante, qui sera aussi soumise au RCCI ; vos remarques sont attendues dans le questionnaire (partie C).

| Fonction | Profils proposés | Pourquoi |
|---|---|---|
| RAF | Saisie, Comptable, Responsable financier, Signataire (première signature) | Seule personne qui tient la comptabilité |
| Directeur général | Consultation, Approbateur, Signataire | Approuve les dépenses, signe les paiements, valide les coordonnées bancaires des fournisseurs |
| Directeur général adjoint | Consultation, Approbateur et Signataire par délégation | Remplace le DG, sur délégation datée |
| RCCI | Contrôle uniquement | Indépendance : ne doit jamais pouvoir écrire |
| Responsables et collaborateurs autorisés | Demandeur | Expriment les besoins d'achat |
| Expert-comptable, auditeur externe | Contrôle, pour une durée limitée | Revue et certification |

Les profils sont attribués par les administrateurs des comptes, avec validation à deux (D93) ; ni le RAF ni le RCCI ne s'attribuent leurs propres droits.

**Socle, jamais assoupli** : nul n'approuve sa propre demande (une demande du RAF est approuvée par le DG) ; nul ne signe deux fois le même paiement ; nul ne valide un changement de coordonnées bancaires qu'il a proposé (le RAF saisit, le DG valide) ; le profil Contrôle n'écrit jamais.

**Paires assouplies faute d'effectif, et contrôle compensatoire** :
| Situation | Contrôle compensatoire |
|---|---|
| Le RAF saisit et valide la même écriture | Liste produite par l'application, revue et visée chaque mois par le RCCI |
| Le RAF prépare un paiement et le comptabilise | Paiement signé par le DG ou le DGA ; rapprochement bancaire mensuel visé |
| Le RAF clôture la période | Check-list de clôture visée par le RCCI ou le DG |
| Le RAF modifie le paramétrage (plan de comptes, taxes) | Chaque modification tracée et reprise dans la revue mensuelle |

Chaque assouplissement est signalé dans l'application ; le RCCI est alerté si une revue est en retard. Si un assistant comptable est recruté, il reçoit le profil Saisie et la paire « saisir et valider » redevient interdite.

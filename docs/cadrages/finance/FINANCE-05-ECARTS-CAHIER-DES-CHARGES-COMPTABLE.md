# Finance — 05. Note d'écart et d'orientation : le cahier des charges du responsable des affaires financières

*2026-12-08 · Version 2 (la version 1 du même jour traitait le document comme un simple modèle). Objet : prendre en compte le **retour du responsable des affaires financières (RAF)**, un cahier des charges « logiciel de comptabilité, référentiel fonctionnel Sage 100 » (version 1.0, projet, 2026-12-08), l'adapter au contexte OHADA, CEMAC et camerounais, et **orienter le périmètre de la V1** de l'application Finance, c'est-à-dire ce qui est incontournable avant la production. Le document source reste **hors du dépôt**. Les réponses du **RCCI** sont attendues : les exigences de contrôle interne sont proposées en attendant. **Décision du 2026-12-08 (D96, [ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md)) : option C retenue par la Direction produit** ; la Direction générale est à informer.*

**Livrables liés** : [registre des exigences Finance](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) (exigences numérotées FIN-…, priorité proposée) · [cadrage budgets et dépenses](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) · [référentiel réglementaire](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md).

## 1. Ce que dit le retour du RAF
1. Le RAF attend un **vrai logiciel de comptabilité** : plan de comptes, journaux, saisie en partie double, tiers, lettrage, banque, taxes, éditions légales, clôtures, puis immobilisations. Les budgets n'y sont qu'une fonction parmi d'autres.
2. Il prend **Sage 100 comme repère fonctionnel** : retrouver la logique d'un logiciel comptable connu (saisie par pièce, lettrage, éditions), sans en copier les écrans.
3. Le texte est rédigé sur une **base française** (plan comptable général, FEC, TVA CA3 et CA12, facturation électronique française, SEPA, RGPD) : il faut le **transposer** au droit OHADA et au Cameroun (§ 3).
4. Il est écrit comme un **appel d'offres** (réponse d'un prestataire, proposition financière), alors que D80 retient une solution construite en interne : à lire comme une **liste d'exigences**.
5. Il suppose que l'entreprise utilise Sage 100 et prévoit sa reprise ; l'ADR-0019 indique au contraire qu'elle **ne l'utilise pas**. À confirmer : quel est l'outil actuel (logiciel, tableurs, cabinet) ?

## 2. Écarts avec les décisions prises
| Point | Retour du RAF | Ce qui est décidé ou cadré | Source | Conséquence |
|---|---|---|---|---|
| Périmètre de la V1 | Comptabilité générale complète dès le premier lot | Budgets et dépenses d'abord, grand livre ensuite | D80, ADR-0019 | **Décision à prendre** (§ 6) |
| Critère de production | Recette de toutes les exigences « M » | Finance passe en production quand le RAF et le RCCI la jugent opérationnelle | D81 | Le RAF ne jugera pas opérationnelle une V1 sans comptabilité : l'écart pèse sur la date de production |
| Budgets | BUD-01, priorité S, sans circuit | Circuit d'engagement complet (F-B1 à F-B11) | Cadrage | Le circuit est gardé : il porte le contrôle interne |
| Contrôle interne | Absent, sauf journalisation | Travailler comme si l'agrément COSUMAF était acquis | Réponse à O2, 2026-12-07 | Exigences FIN-CTL ajoutées, à confirmer par le RCCI |
| Profils | Administrateur, responsable comptable, comptable, expert-comptable, direction | Demandeur, responsable de service, RAF, DG, RCCI en lecture seule | Cadrage § 5 | Profils fusionnés dans le registre |
| Sociétés | Multi-sociétés ; consolidation hors périmètre | Comptes séparés et consolidation : question ouverte | O3, AUDCIF | Multi-sociétés en V1 si O3 le confirme |
| Exercice | Durée libre jusqu'à 24 mois | Douze mois, année civile | AUDCIF, F-B1 | Douze mois retenus |
| Reprise | Historique Sage 100 sur plusieurs exercices | Pas de Sage en place | ADR-0019 | Reprise limitée à l'exercice en cours (R4), sauf fait nouveau |

## 3. Transposition au contexte OHADA, CEMAC et Cameroun
| Retour du RAF (base française) | Ce qui s'applique à Investally | État |
|---|---|---|
| Plan comptable général | **SYSCOHADA révisé** : plan de comptes, journaux, grand livre, balance, états financiers aux modèles SYSCOHADA | Cadré |
| Code de commerce, dix ans | **AUDCIF** : conservation dix ans, écriture validée irréversible, clôture au moins trimestrielle, états arrêtés dans les quatre mois | Cadré |
| FEC et son outil de contrôle | Pas de FEC : exports demandés par l'expert-comptable et par l'administration fiscale camerounaise | À vérifier (EC) |
| TVA CA3, CA12, DES, EDI-TVA | Déclarations fiscales camerounaises (TVA, acomptes, retenues à la source) et déclaration statistique et fiscale annuelle, sans taux codé en dur | Liste et calendrier à fournir par l'EC |
| Facturation électronique française | Dispositif camerounais éventuel | À vérifier |
| SEPA, LCR, CAMT.053, CFONB | Virements des banques de la zone CEMAC, chèques, **mobile money** ; relevés hétérogènes (fichiers, tableurs, PDF) | À préciser avec le RAF |
| SIREN, SIRET, TVA intracommunautaire | **NIU** et régime fiscal du tiers | À vérifier |
| Indemnité de recouvrement de 40 € | Sans objet | — |
| Devises | **Réglementation des changes CEMAC** (justificatifs) ; parité fixe euro et XAF **paramétrée** | Cadré |
| RGPD, hébergement en France ou dans l'UE | Loi camerounaise sur la protection des données personnelles ; lieu d'hébergement à décider (PP-Q5) | Avis juridique (D11) |
| (absent) | **COSUMAF** : séparation des tâches, piste d'audit, rapport annuel de contrôle interne, aucun fonds de client | Cadré, à confirmer par le RCCI |
| (absent) | **Lutte contre le blanchiment** (CEMAC) : vigilance sur les tiers et les paiements | Cadré, à préciser (C9) |

## 4. Bonne gestion dans le contexte africain : points à ne pas oublier
Ces points n'apparaissent pas dans un cahier des charges français, mais conditionnent l'usage réel au Cameroun. Ils sont intégrés au registre (origine **AFR**).
1. **Espèces et petite caisse** : plafond, pièce pour chaque sortie, arrêté de caisse, réapprovisionnement tracé (FIN-DEP-07).
2. **Mobile money** : portefeuilles traités comme des comptes de trésorerie, avec leur journal, leurs frais et leur rapprochement (FIN-TRE-01, FIN-TRE-02).
3. **Relevés bancaires hétérogènes** : import par format paramétrable et saisie manuelle en secours, plutôt qu'un format européen unique (FIN-TRE-02).
4. **XAF sans décimale** et arrondis maîtrisés (FIN-SOC-06).
5. **Coupures de courant et de réseau** : brouillon conservé, aucune pièce à moitié enregistrée, écrans légers (FIN-SOC-10).
6. **Pièces papier** avec cachet et signature : numérisation acceptée comme justificatif (FIN-DEP-06).
7. **Coordonnées de paiement** : toute modification validée par une autre personne et tracée (FIN-TIE-04), parade courante contre la fraude au changement de coordonnées.
8. **Fiscalité mouvante** : chaque taux, seuil ou échéance est une donnée datée, jamais du code (FIN-SOC-07).
9. **Bilinguisme** français et anglais : utile au Cameroun, non incontournable (FIN-SOC-13).

## 5. Ce qui est incontournable avant la production, quelle que soit l'option
Sans ces éléments, aucune version de l'application Finance ne peut servir légalement, sûrement ou utilement :
- **Socle** : identité commune et MFA, droits vérifiés côté serveur, journal d'audit inaltérable, rien n'est supprimé, XAF, paramètres datés, conservation dix ans, sauvegardes testées, tolérance aux coupures (FIN-SOC-01 à FIN-SOC-10).
- **Contrôle interne** : séparation des tâches, contrôle compensatoire, signatures, profils RCCI et auditeur en lecture seule, anomalies signalées, vigilance minimale sur les tiers, délégations (FIN-CTL-01 à FIN-CTL-04, FIN-CTL-06 à FIN-CTL-09).
- **Exports** vers l'expert-comptable et en PDF, Excel et CSV (FIN-EDI-02, FIN-EDI-03).
- **Recette** par le RAF et le RCCI, avec tests de mutation sur les contrôles critiques (FIN-REC-01 à FIN-REC-04).

## 6. Arbitrage : périmètre de la V1 (décidé : option C, D96)
**Contexte** : D80 et l'ADR-0019 placent en V1 les budgets et dépenses. Le RAF, qui prononcera la mise en production (D81), attend un logiciel de comptabilité. Développeur seul ; identité commune et RH passent avant Finance (D81, D82).

| Option | Contenu de la V1 | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Statu quo** (D80) | Socle, contrôle interne, budgets, dépenses, tiers fournisseurs ; la comptabilité reste dans l'outil actuel, alimentée par export | Plus court ; conforme aux décisions ; le circuit de dépense structure le contrôle interne | Ne répond pas à l'attente du RAF ; double outil et ressaisie ; risque que la V1 ne soit jamais jugée opérationnelle | 🟢 |
| **B. Cahier des charges intégral** | Tout ce que le RAF marque « M » : comptabilité générale, banque automatisée, moyens de paiement, taxes, éditions, clôtures, reprise | Répond entièrement au retour ; un seul outil | Très long pour un développeur seul ; une partie des exigences est française et sans objet ; retarde toute production ; contrôle interne non couvert par le texte | 🔴 |
| **C. Socle comptable OHADA plus dépenses** | A, plus le noyau comptable : plan SYSCOHADA, journaux, partie double, écritures générées depuis les dépenses, trésorerie (banque, caisse, mobile money) avec rapprochement manuel, tiers clients, grand livre, balance, clôture de période, reprise de l'exercice en cours ; le reste en V2 ou plus tard | Répond au besoin central du RAF ; une seule source de vérité ; les écritures naissent du circuit contrôlé ; les automatismes (import bancaire, lettrage automatique, déclarations) viennent ensuite | Plus long que A ; modifie l'ordre décidé par D80 ; exige l'avis de l'expert-comptable sur le plan et les exports | 🟡 |

**Grille** (notes de 1 à 5, poids de la [méthode](../../METHODE-D-ARBITRAGE.md)) :
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Valeur métier | 5 | 1 | 5 | 4 |
| Risque (sécurité, juridique, délai) | 5 | 2 | 1 | 3 |
| Cohérence avec les décisions | 4 | 5 | 2 | 3 |
| Réversibilité | 4 | 5 | 2 | 3 |
| Coût et délai | 3 | 5 | 1 | 2 |
| Coût de maintenance | 3 | 4 | 2 | 3 |
| Expérience utilisateur | 4 | 2 | 4 | 4 |
| Accessibilité et sécurité | 4 | 4 | 3 | 4 |
| **Score pondéré** | | **106** | **83** | **106** |

Le risque de A est noté 2 parce que, sans comptabilité, le RAF risque de ne jamais déclarer la V1 opérationnelle (D81) : la plateforme ne passerait pas en production.

**Risques** : C allonge le délai avant la production (parade : livrer d'abord en recette le socle, le contrôle interne et les dépenses, puis le noyau comptable, la production restant unique) ; le plan de comptes et les exports peuvent être mal compris (parade : validation par l'expert-comptable avant de construire) ; le contrôle interne peut changer après les réponses du RCCI (parade : matrice des actions incompatibles paramétrable).

**Dette induite** : avec A, une passerelle d'export vers l'outil actuel, à jeter ensuite ; avec C, des automatismes renvoyés en V2 (import bancaire, lettrage automatique, déclarations) ; avec B, aucune dette fonctionnelle, mais un retard important.

**Recommandation : C.** A et C ont le même score ; C l'emporte parce que A ne remplit pas le critère de production de D81 (le RAF). C garde l'essentiel de D80 (solution propre, budgets et dépenses en tête, circuit contrôlé), répond au besoin central du RAF et laisse les automatismes et la fiscalité détaillée en V2. Ce qui me ferait changer d'avis : un outil comptable actuel que le RAF souhaite garder durablement (A redevient pertinente), ou une échéance de production imposée très proche.

**Décision** (2026-12-08) : **option C**, retenue par la Direction produit (D96). L'ADR-0019 est complété et modifié par l'[ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md). Réserves : information de la Direction générale (auteur de D80), confirmation du contrôle interne par le RCCI, validation du plan de comptes, des exports et des obligations fiscales par l'expert-comptable.

## 7. Questions à renvoyer au RAF
1. Quel est l'outil comptable actuel ? Sage 100 est-il utilisé, contrairement à ce que retient l'ADR-0019 ?
2. Les équivalences du § 3 et le placement V1, V2, plus tard du [registre](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) vous conviennent-ils ?
3. Quels moyens de paiement utilisez-vous (banques, chèques, espèces, mobile money) et sous quelle forme recevez-vous les relevés ?
4. Quelles déclarations fiscales préparez-vous, à quel rythme, avec quel expert-comptable ?
5. Pouvez-vous compléter les effectifs, volumes et nombres d'utilisateurs laissés à « [x] » ?

## 8. En attente du RCCI
Les exigences FIN-CTL-01 à FIN-CTL-09 sont des propositions. Les réponses aux questions C1 à C10 ([dossier de séance](REUNION-FINANCE-2026-12-07.md) § 5, [fiche RCCI](FICHE-RCCI-REUNION-FINANCE-2026-12-07.md)) les confirmeront, les corrigeront ou les compléteront.

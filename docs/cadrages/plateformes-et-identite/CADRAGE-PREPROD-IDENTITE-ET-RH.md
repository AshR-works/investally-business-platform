# Cadrage — préproduction : identité commune et plateforme RH

*Rédigé le 2026-12-03, après la validation orale de l'architecture par la Direction générale ([D82](../../QUESTIONS-ET-DECISIONS.md), [ADR-0021](../../adr/0021-identite-commune-et-plateformes-separees.md)). **Décisions prises le 2026-12-08 ([D85](../../QUESTIONS-ET-DECISIONS.md))** : CAD-PP-1 = B, CAD-PP-2 = C, CAD-PP-3 = B, CAD-PP-4 = C (critère de fin de la section 6 validé), CAD-PP-5 = A. Texte d'origine : les décisions CAD-PP-1 à CAD-PP-5 étaient des **propositions**, rien n'est décidé tant que la Direction produit n'a pas répondu. Méthode : [METHODE-D-ARBITRAGE](../../METHODE-D-ARBITRAGE.md). Aucune date de mise en production n'est annoncée.*

## 1. Objet
Mettre en place une **préproduction** : un environnement hébergé, au plus près de la future production, où l'on vérifie que l'identité commune et la plateforme RH fonctionnent, se protègent et s'exploitent **avant** d'y mettre des données réelles. La préprod sert à prouver ; elle ne sert pas aux agents au quotidien.

## 2. État de départ (vérifié dans le dépôt, `origin/main` du 2026-11-27)
- L'application actuelle est un **monolithe modulaire** (ADR-0001) : une API, une interface, une base à un schéma par contexte (D70). La V1 de novembre publiait `iam` et `hr` par un drapeau (`RELEASED_DOMAINS`).
- **Aucune identité commune** n'existe : comptes, second facteur et sessions vivent dans le module `iam` de l'application ; le cookie de session est lié à une seule adresse (`SameSite=strict`, sans attribut `domain`), ce qui convient au principe « une session par plateforme ».
- « Connexion commune » signifie **même compte et même écran de connexion, une session par plateforme** (précision confirmée par le DG le 2026-12-03). Interfaces : **option D** décidée, un Next.js par plateforme et une application Administration ([arbitrage des interfaces web](ARBITRAGE-INTERFACES-WEB.md), branche `docs/arbitrage-interfaces-web`, non fusionnée).
- La CI a déjà démarré la pile en mode production et rejoué **une** sauvegarde et **une** restauration (PR #57) ; la composition Docker n'a jamais tourné sur un vrai serveur (dette D166).
- L'envoi d'e-mails prévu passe par le relais Google (D62, ADR-0010) ; le SPF du domaine (relevé du 2026-11-26) ne déclare que Microsoft 365 et Mailjet, en `-all` : **ce relais serait rejeté**. Ni DKIM ni DMARC.
- Les pièces jointes ne sont analysées par aucun antivirus : toute version est « non analysée » (dette D42, bloquante pour la production, CAD-S36-2).
- Aucun serveur acheté ; accès au DNS non obtenu ; question 10 de la fiche (qui crée les sous-domaines et les certificats) sans réponse.

## 3. Périmètre
| Bloc | Contenu dans la préprod |
|---|---|
| **Connexion commune** | Service des comptes (base unique de comptes et de sessions, accès par plateforme, second facteur) et **même écran de connexion**, composant partagé, **sans liste des plateformes**. Pas de fournisseur d'identité, pas de déconnexion unique |
| **Liens par application** | Deux applications déployées, chacune à sa propre adresse : **RH** et **Administration**. Chacune affiche l'écran de connexion commun et ouvre **sa propre session** ; passer de l'une à l'autre demande de se reconnecter. Un compte sans accès RH reçoit une réponse neutre. Finance, CRM et Assets ne sont **pas déployés** (CAD-PP-1) |
| **RH V1** | Selon D81 et la question 7 : **organigramme et absences**. Pas de demandes de formation (D192), pas de contrats, parcours ni présences (D191) |
| **Sessions** | Une session par plateforme ; durée et expiration (IW-3) ; révocation par l'administration, pour toutes les plateformes d'un compte ou une seule (IW-4) ; liste de ses sessions pour chaque utilisateur |
| **Audit** | Journal complet dans chaque service (comptes, RH) : connexions, échecs, changements d'accès, actions RH sensibles ; non effaçable par un administrateur des comptes |
| **Supervision technique** | État des services, erreurs, sessions actives, connexions, journal d'audit **sans contenu des données** (masquage des données personnelles dans ce que voit le superviseur) ; alerte à chaque usage du compte de secours |
| **Administration séparée** | Application **Administration** à part. Administrateurs des comptes (deux personnes nominatives au moins), superviseur, administrateur de la RH, **compte de secours** ; aucun compte ne cumule administration et supervision ; forme des comptes d'administration selon IW-6 (en arbitrage) ; noms tenus **hors du dépôt** |

## 4. Incontournables d'exploitation
| Sujet | Ce qui doit être vrai à la fin | Dépend de |
|---|---|---|
| **Sauvegarde et restauration éprouvées** | Sauvegarde quotidienne, chiffrée, **hors du serveur**, de chaque base (comptes, RH) ; **restauration complète rejouée** sur un environnement jetable, chronométrée, avec une procédure écrite qu'une autre personne peut suivre. Valeurs proposées, à confirmer : perte maximale 24 h, remise en service en 4 h | Hébergement, stockage hors serveur |
| **E-mails par Microsoft 365** | Les e-mails de la plateforme (invitation, réinitialisation, alertes) partent par M365 (CAD-PP-3) ; SPF, **DKIM et DMARC** validés à la réception, chez un destinataire interne et un externe | Administrateur M365, accès DNS ; remplacement de D62 |
| **Antivirus (dette D42)** | Si la RH V1 accepte des fichiers (justificatif d'absence, par exemple) : analyse active et fichier bloqué tant qu'il n'est pas sain. Sinon : dépôt de fichiers **désactivé** dans la préprod, et la dette reste bloquante pour la production | Périmètre exact de la RH V1 |
| **DNS et HTTPS** | Deux adresses au moins (RH, Administration), distinctes de celles de la production ; certificats valides et **renouvellement automatique essayé** ; HTTPS seul (HSTS) ; préprod **non publique** (accès restreint) et non indexée | **Question 10** (qui crée, quand) |
| **Hébergement** | Serveur choisi et payé hors de l'équipe technique (D63) ; réseaux isolés entre services ; limites de ressources par service ; mises à jour de sécurité ; accès d'administration par clé ; pare-feu | Accord de dépense ; CAD-PP-2 |

## 5. Décisions à prendre

Grille commune (sauf CAD-PP-4) : **Isolation et sécurité** 5 · **Charge pour un développeur seul** 5 · **Réversibilité** 4 · **Exploitation** (sauvegarde, supervision, délivrabilité) 4 · **Coût** 3. Maximum : 21 × 5 = **105**. Notes de 1 (mauvais) à 5 (bon) ; ce sont mes appréciations, modifiables, et je recalcule.

### CAD-PP-1 — Que déploie-t-on en préprod ?
**Décidé le 2026-12-08 : B** ([D85](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe | Réversibilité |
|---|---|---|
| **A. Statu quo** | L'application actuelle (monolithe V1, `iam` et `hr`) | Totale |
| **B. Comptes, Administration et RH seulement** | Le service des comptes, l'application Administration et la plateforme RH, chacun séparé | Bonne |
| **C. B et CRM actuel** | B, plus le CRM actuel adapté au minimum pour utiliser le service des comptes | Moyenne |

| Option | Isolation 5 | Charge 5 | Réversibilité 4 | Exploitation 4 | Coût 3 | **Total /105** |
|---|---|---|---|---|---|---|
| A | 1 | 5 | 4 | 3 | 4 | **70** |
| B | 5 | 3 | 4 | 4 | 3 | **81** |
| C | 4 | 1 | 3 | 2 | 2 | **51** |

A contredit D82 (une seule application) : elle ne prouve rien de l'architecture validée. C avance le CRM avant Finance, contre l'ordre de la question 8.
**Recommandation : B.**

### CAD-PP-2 — Jusqu'où isoler les bases ?
**Décidé le 2026-12-08 : C** ([D85](../../QUESTIONS-ET-DECISIONS.md)).
La réponse 1 du DG demande qu'une panne ne traverse pas les plateformes ; une base partagée est un point commun de panne (disque plein, connexions épuisées, mise à jour).

| Option | Principe | Respecte la réponse 1 ? |
|---|---|---|
| **A. Statu quo** | Une instance PostgreSQL, un schéma par contexte (D70), partagée par le service des comptes et la RH | Non |
| **B. Une instance, une base par plateforme** | Bases et rôles séparés dans la même instance | En partie : l'instance reste commune |
| **C. Une instance par plateforme** | Un conteneur PostgreSQL, un volume et des limites de ressources par plateforme | Oui |

| Option | Isolation 5 | Charge 5 | Réversibilité 4 | Exploitation 4 | Coût 3 | **Total /105** |
|---|---|---|---|---|---|---|
| A | 1 | 5 | 4 | 3 | 5 | **73** |
| B | 3 | 4 | 4 | 4 | 5 | **82** |
| C | 5 | 3 | 4 | 3 | 4 | **80** |

**Écart entre la grille et la recommandation** : B devance C de deux points parce qu'elle coûte un peu moins à exploiter. Mais la réponse 1 est une **exigence** du DG, pas un critère à pondérer : B ne la satisfait qu'en partie.
**Recommandation : C.** B reste le repli si la mémoire du serveur ne suffit pas, à condition d'écrire que l'instance commune est une exception à la réponse 1.

### CAD-PP-3 — Par où partent les e-mails ?
**Décidé le 2026-12-08 : B** ([D85](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe | Réversibilité |
|---|---|---|
| **A. Statu quo** | Relais SMTP Google par adresse IP (D62, ADR-0010) | Totale |
| **B. Microsoft Graph** | Application enregistrée dans M365, **permission d'envoi limitée à une boîte d'expédition dédiée** (cf. question D9 du registre) | Bonne (adaptateur d'envoi derrière un port) |
| **C. SMTP authentifié M365** | Boîte d'expédition dédiée, envoi SMTP authentifié | Bonne |

| Option | Isolation 5 | Charge 5 | Réversibilité 4 | Exploitation 4 | Coût 3 | **Total /105** |
|---|---|---|---|---|---|---|
| A | 2 | 4 | 4 | 1 | 4 | **62** |
| B | 5 | 3 | 4 | 5 | 5 | **91** |
| C | 3 | 4 | 4 | 4 | 5 | **82** |

A est rejetée par le SPF actuel et repose sur Google, que l'entreprise quitte. C dépend d'un mode d'authentification que Microsoft restreint progressivement (calendrier **non vérifié** ici, à contrôler à la mise en œuvre).
**Recommandation : B.** Une fois décidée, elle **remplace D62** (« remplacée par » au registre) et l'ADR-0010 pour la partie e-mails.

### CAD-PP-4 — Quand la préprod est-elle terminée, et qui le dit ?
**Décidé le 2026-12-08 : C** ([D85](../../QUESTIONS-ET-DECISIONS.md)).
Grille propre : **Indépendance du verdict** 5 · **Couverture du métier** 5 · **Délai** 4 · **Traçabilité** 4. Maximum : 18 × 5 = **90**.

| Option | Principe |
|---|---|
| **A. Statu quo** | Aucun critère écrit ; le développeur estime que c'est prêt |
| **B. Liste technique, prononcée par la Direction produit** | La liste de la section 6 cochée, Henri Bebey prononce la fin |
| **C. Double prononcé** | La Direction produit prononce la fin technique (liste de la section 6) ; **l'administrateur RH désigné** prononce la recette métier (organigramme, absences) ; la Direction générale est informée et **décide seule** du passage en production |

| Option | Indépendance 5 | Couverture 5 | Délai 4 | Traçabilité 4 | **Total /90** |
|---|---|---|---|---|---|
| A | 1 | 1 | 5 | 1 | **34** |
| B | 2 | 2 | 4 | 4 | **52** |
| C | 4 | 5 | 3 | 5 | **77** |

**Recommandation : C.** Le développeur ne peut pas être le seul juge de son propre travail, et la RH est la seule à pouvoir dire si l'organigramme et les absences correspondent à la réalité.

### CAD-PP-5 — Quelles données dans la préprod ?
**Décidé le 2026-12-08 : A** ([D85](../../QUESTIONS-ET-DECISIONS.md)).
| Option | Principe |
|---|---|
| **A. Statu quo** | Données fictives (seeds nommés, D71) |
| **B. Données réelles** | Organigramme et absences réels du personnel |
| **C. Mixte** | Organigramme réel (noms, postes), absences fictives |

| Option | Isolation 5 | Charge 5 | Réversibilité 4 | Exploitation 4 | Coût 3 | **Total /105** |
|---|---|---|---|---|---|---|
| A | 5 | 3 | 5 | 4 | 5 | **91** |
| B | 2 | 5 | 2 | 3 | 4 | **67** |
| C | 3 | 4 | 3 | 3 | 4 | **71** |

Ici « Charge » note l'effort de préparer des données représentatives : les données réelles n'en demandent pas. Mettre des données personnelles réelles dans un environnement dont la sauvegarde et la sécurité ne sont **pas encore prouvées** inverse l'ordre.
**Recommandation : A.** Les données réelles n'entrent qu'en production.

## 6. Critère de fin (proposé, à valider avec CAD-PP-4)
La préprod est terminée quand **chaque ligne** est vérifiée par un essai réel, consigné dans un cahier de recette :
1. **Connexion** : un même compte se connecte à l'adresse RH puis à l'adresse Administration avec le même écran et le second facteur, **une fois sur chacune** ; une session RH ne donne aucun accès à l'Administration ; un compte sans accès RH reçoit la réponse neutre ; aucune liste des plateformes n'apparaît avant la connexion.
2. **RH V1** : les cas de recette de l'organigramme et des absences sont exécutés, sans anomalie bloquante, et la recette métier est prononcée.
3. **Sessions** : une révocation faite dans l'Administration (toutes plateformes, ou la RH seule) coupe l'accès à la RH.
4. **Droits** : tests rôle × route verts sur les trois services ; test de mutation manuel (retirer un contrôle, vérifier qu'un test échoue) sur l'accès par plateforme, le compte de secours et la règle retenue en IW-6.
5. **Administration séparée** : un administrateur des comptes ne lit pas la RH ; le superviseur ne modifie rien ; l'administrateur RH ne gère pas les comptes ; si IW-6 le retient, le changement des droits d'un administrateur reste en attente tant qu'un second administrateur ne l'a pas validé ; l'usage du compte de secours déclenche une alerte.
6. **Supervision** : aucune donnée personnelle dans ce que voit le superviseur (contrôle sur un échantillon de journaux et d'erreurs).
7. **Isolation des pannes** : RH arrêtée, puis base RH arrêtée : l'Administration et le service des comptes répondent toujours. Service des comptes arrêté : aucune plateforme n'accepte de nouvelle connexion, et chacune l'indique proprement (comportement documenté).
8. **Restauration** : chaque base restaurée entièrement depuis la sauvegarde hors serveur, temps mesuré, procédure suivie par une seconde personne si possible.
9. **E-mails** : réception chez un destinataire interne et un externe ; SPF, DKIM et DMARC « pass ».
10. **Antivirus** : analyse active, ou dépôt de fichiers désactivé (voir section 4).
11. **HTTPS** : certificats valides, renouvellement essayé, accès restreint, pas d'indexation.
12. **Qualité** : CI verte, règles d'architecture vertes, audit des dépendances sans vulnérabilité élevée non triée.

## 7. Hors périmètre
- Plateformes **Finance, CRM (avec Investudy) et Assets** ; ancien module de formation.
- Demandes de formation externes (D192) ; contrats, parcours, présences (D191).
- **Échanges entre plateformes** : aucun événement n'est nécessaire entre le service des comptes et la RH au-delà des accès ; le mécanisme (B ou C) et la liste d'événements se décident avant Finance ou Assets.
- Supervision **fonctionnelle** (activité des agents) : bloquée par l'avis juridique et RH (DEC-006).
- Notifications entre utilisateurs ; API v2 ; productions des analystes (ARB-ANA) ; budgets (arbitrage d'emplacement de la première tranche Finance).
- **La mise en production elle-même**, sa date et la reprise de données réelles.

## 8. Questions ouvertes
| Réf. | Question | Qui répond | Avant | Défaut si pas de réponse |
|---|---|---|---|---|
| PP-Q1 | Trace écrite de la validation du 2026-12-03 (fiche signée ou e-mail) | Direction générale | Premier commit de restructuration | ✅ **Levée le 2026-12-07 (D83)** : le DG étant tenu informé, la Direction produit n'exige plus de trace écrite ; l'ADR-0021 reste « validation orale » |
| PP-Q2 | Question 10 : qui crée les sous-domaines et les certificats, et quand | Direction générale | Installation de la préprod | Préprod bloquée à l'étape DNS |
| PP-Q3 | Confirmation écrite des réponses 4, 7 et 8 (comprises dans la validation globale) | Direction générale | Premier commit | ✅ **Levée le 2026-12-07 (D83)** : considérées validées |
| PP-Q4 | La RH V1 accepte-t-elle des fichiers (justificatifs d'absence) ? | Direction produit, RH | Début du lot RH | ✅ **Répondu le 2026-12-07 (D83)** : non, aucun fichier dans la RH V1 |
| PP-Q5 | Choix et achat du serveur | Direction produit, Direction générale | Installation | Rien n'est acheté par l'équipe technique |
| PP-Q6 | Enregistrement de l'application d'envoi dans M365 et boîte d'expédition dédiée | Administrateur M365 | Essai des e-mails | Ligne 9 du critère de fin non tenue |
| PP-Q7 | Sous-décisions nécessaires à la préprod : organisation du code, audit (ADR-0021), IW-1 à IW-7 de l'arbitrage des interfaces web, dont IW-6 (comptes d'administration) | Direction produit | Début du lot des comptes | ✅ **Levée le 2026-12-08** : IW-1 à IW-7 (D86) ; organisation du code, échanges, audit et hébergement (D87). Suite : [plan du lot des comptes](LOT-COMPTES-IDENTITE-COMMUNE.md) |

## 9. Risques et dette
- **Charge** : service des comptes à extraire, trois applications (comptes, Administration, RH), deux bases au moins, sauvegardes et supervision, pour un développeur seul (R9). C'est le risque principal ; aucune date n'est annoncée.
- **Second opérateur absent** : la procédure de restauration n'est éprouvée que si une autre personne peut la suivre.
- **Dépendances externes** : DNS (question 10), M365, serveur. Chacune peut bloquer la préprod sans que le code soit en cause.
- **Dette créée** : la préprod ne couvre ni Finance ni les échanges ; leur conception reste à faire. Les dettes D42, D165 et D166 doivent être soldées ou requalifiées à la fin de la préprod.

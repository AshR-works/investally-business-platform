# Arbitrage — « Mon compte » dans les plateformes séparées (dette D197)

*2026-12-14 · dette [D197](../../TECH-DEBT.md) · décisions [D88, D93, D193](../../QUESTIONS-ET-DECISIONS.md) · [ADR-0021](../../adr/0021-identite-commune-et-plateformes-separees.md) · méthode : [METHODE-D-ARBITRAGE](../../METHODE-D-ARBITRAGE.md)*

**État** : **décidé le 2026-12-14 ([D107](../../QUESTIONS-ET-DECISIONS.md))**, toutes les sous-décisions selon la recommandation ; livré sur la branche `feature/mon-compte-plateformes`.

## 1. Contexte
Les plateformes séparées (RH, Administration, Finance) n'ont **aucune page « Mon compte »**. Un utilisateur ne peut donc, depuis elles, ni changer son mot de passe (seul « mot de passe oublié » existe), ni remplacer ses codes de secours du second facteur, ni voir ou fermer ses sessions ouvertes. Ces fonctions n'existent que dans le CRM (`apps/web`, pages `account` et `account/sessions`).

Le CRM **ne peut pas servir** de solution de repli :
- il a **sa propre identité** (module `iam` de `apps/api`, D88) : y changer son mot de passe ne change pas celui du service des comptes, qui sert la RH, l'Administration et la Finance ;
- la plupart des utilisateurs des plateformes n'y ont **aucun accès** : les employés (RH), les comptes Finance sans rôle commercial (`comptable@`, `controle@`…), les administrateurs des comptes ;
- ses écrans RH seront retirés à la mise en production de la RH (D193).

**Ce qui existe déjà** (vérifié dans le code le 2026-12-14) :
- le **service des comptes** offre toutes les routes : profil (`GET auth/me/profile`), changement de mot de passe (`POST auth/change-password`, qui ferme toutes les autres sessions, toutes plateformes confondues), codes de secours (`POST auth/mfa/recovery-codes/regenerate`, second facteur récent exigé), sessions (`GET auth/sessions`, chacune avec sa plateforme ; `DELETE auth/sessions/:id` ; `POST auth/sessions/revoke-others`, second facteur récent exigé) et historique des connexions sur 90 jours (`GET auth/sessions/history`) ;
- les **trois applications** relaient déjà `/api/v1/auth/*` vers le service des comptes ;
- **tous les rôles** des plateformes ont les droits `iam.session.read` et `iam.session.revoke` sur leurs propres sessions ;
- `packages/ui` a déjà la fenêtre de second facteur récent (`step-up-dialog`) et des écrans communs (connexion, second facteur, mot de passe oublié).

Le travail est donc **un écran**, pas un service : la question est **où le placer**.

**Contraintes** : identité commune et une session par plateforme (ADR-0021) ; un administrateur des comptes n'entre que dans l'Administration (D93) ; `packages/ui` ne porte aucun écran métier (règle testée par `pnpm arch`) ; aucune nouvelle fonction de comptes dans `apps/api` (D88).

## MC-1 — Où placer « Mon compte » ?

| Option | Description | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **S — Statu quo** | Rien de plus : « mot de passe oublié » seul ; codes et sessions gérés par l'administrateur des comptes (réinitialisation du second facteur, coupure des sessions) | Aucun travail | Un utilisateur ne peut pas couper lui-même une session volée ni remplacer ses codes ; chaque demande passe par un administrateur ; bloquant pour une recette RH crédible | Totale |
| **A — Un écran commun, dans chaque plateforme** | Écran `packages/ui/screens/account-screen.tsx` (profil, mot de passe, codes, sessions, historique), monté à `/compte` dans la RH, l'Administration et la Finance ; lien « Mon compte » dans l'en-tête | Chacun le trouve là où il travaille, y compris l'administrateur des comptes (D93) ; un seul code ; aucune nouvelle application, aucun nouveau sous-domaine ; s'appuie sur les routes et les relais existants | Trois petites pages d'accueil à tenir ; tests et fiches à faire dans les trois applications ; une copie de plus de l'écran du CRM (jusqu'au lot CRM) | Bonne : retirer les pages |
| **B — Une application « Compte » dédiée** | Nouvelle application `apps/compte-web` (port 3005, sous-domaine propre), avec sa propre session (nouvelle plateforme « COMPTE » au service des comptes) ; chaque plateforme y renvoie | Un lieu unique, sans répétition | Une cinquième application à construire, déployer, auditer ; un sous-domaine de plus (PP-Q2 n'est pas tranchée) ; une nouvelle connexion pour gérer son compte ; une plateforme de plus dans le service des comptes | Moyenne : application et plateforme à retirer |
| **C — Dans la RH seulement** | L'écran n'est monté que dans l'application RH, que tous les employés ouvrent | Une seule page ; tout employé y accède | Les **administrateurs des comptes n'y entrent pas** (D93) : ils resteraient sans « Mon compte » ; un compte Finance sans rôle RH aussi ; mélange la gestion du compte avec la RH | Bonne |

### Grille (poids 1 à 5, notes 1 à 5 ; maximum 100)

| Critère | Poids | S | A | B | C |
|---|---|---|---|---|---|
| Couverture : chaque utilisateur peut gérer son compte | 5 | 1 | 5 | 5 | 3 |
| Sécurité : couper une session volée, remplacer ses codes, sans attendre un administrateur | 5 | 2 | 4 | 4 | 3 |
| Coût et délai | 3 | 5 | 4 | 2 | 4 |
| Maintenance (un seul code, peu de copies) | 4 | 5 | 4 | 4 | 5 |
| Exploitation (déploiement, sous-domaines, configuration) | 3 | 5 | 5 | 2 | 5 |
| **Total** | **20** | **65** | **88** | **73** | **77** |

Calcul : S = 5 + 10 + 15 + 20 + 15 = 65 ; A = 25 + 20 + 12 + 16 + 15 = 88 ; B = 25 + 20 + 6 + 16 + 6 = 73 ; C = 15 + 15 + 12 + 20 + 15 = 77.

**Recommandation : A.** Elle couvre tous les utilisateurs, administrateurs des comptes compris, sans nouvelle application ni nouveau sous-domaine, en réutilisant les routes et les relais déjà en place. Le statu quo garde un bon total parce qu'il ne coûte rien, mais il échoue sur les deux critères les plus lourds : il n'est pas acceptable pour une recette ou une mise en production de la RH.

## MC-2 — Que contient la page ?
- **A (recommandée) — Le contenu du CRM, à l'identique** : profil en lecture, changement de mot de passe, remplacement des codes de secours (second facteur récent), sessions actives avec leur **plateforme** (fermer une session, fermer toutes les autres avec second facteur récent), historique des connexions sur 90 jours.
- **B — A, plus le changement d'appareil du second facteur** (réenrôlement par l'utilisateur lui-même) : aujourd'hui seul un administrateur peut réinitialiser le second facteur. Plus pratique, mais c'est une nouvelle fonction de sécurité du service des comptes (nouvelle route, nouveaux tests, nouveau risque : un vol de session suffirait à changer d'appareil s'il n'est pas bien protégé). À traiter à part si le besoin apparaît.

## MC-3 — Quelles sessions la page montre-t-elle ?
- **A (recommandée) — Toutes mes sessions, toutes plateformes**, chacune avec son étiquette (RH, Finance, Administration) : c'est ce que renvoie déjà le service des comptes, et c'est ce qui permet de repérer et couper une session suspecte où qu'elle soit.
- **B — Seulement les sessions de la plateforme courante** : plus simple à lire, mais un utilisateur ne verrait pas une session Finance ouverte depuis la RH.

À savoir dans les deux cas : **changer son mot de passe ferme toutes les autres sessions, sur toutes les plateformes** (comportement actuel du service des comptes). La page le dira avant la validation.

## 2. Risques et dette (avec les recommandations)
- **Copie de l'écran du CRM** : la page commune reprend `apps/web/app/(app)/account` ; les deux vivront jusqu'au lot CRM, comme les écrans d'administration (D211). Dette à ouvrir, soldée au lot CRM.
- **Frontière de `packages/ui`** : « Mon compte » relève de l'identité commune, pas d'un métier, comme les écrans de connexion déjà présents ; la règle d'architecture reste respectée.
- **Essais** : fiches d'écran et audit d'accessibilité dans les trois applications ; écoute au lecteur d'écran toujours à faire (autre partie de D197).
- **Aucun risque de données** : aucune migration, aucune nouvelle route.

## 3. Synthèse des recommandations
| Sous-décision | Recommandation |
|---|---|
| MC-1 Emplacement | **A** — écran commun dans `packages/ui`, monté dans la RH, l'Administration et la Finance |
| MC-2 Contenu | **A** — le contenu du CRM à l'identique (sans réenrôlement du second facteur) |
| MC-3 Sessions | **A** — toutes mes sessions, toutes plateformes, avec leur étiquette |

## 4. Décision de la Direction produit
**2026-12-14, « Applique les recommandations »** : MC-1 = A, MC-2 = A, MC-3 = A ([D107](../../QUESTIONS-ET-DECISIONS.md)). Dette induite ouverte : D226.

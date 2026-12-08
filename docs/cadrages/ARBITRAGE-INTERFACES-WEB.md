# Arbitrage — interfaces web de la restructuration (un seul Next.js ou plusieurs)

*2026-12-03 · Méthode : [METHODE-D-ARBITRAGE](../METHODE-D-ARBITRAGE.md) (options dont le statu quo, grille recalculée, recommandation, **décision laissée à la Direction produit**). **Aucun code n'est écrit** tant que la décision n'est pas inscrite au registre avec son ADR. Les notes de la grille sont des jugements de l'équipe technique, à contester. Cet arbitrage précise la sous-décision 1 de l'[arbitrage d'architecture](ARBITRAGE-ARCHITECTURE-RESTRUCTURATION.md) (« un seul Next.js avec un espace par métier, ou plusieurs interfaces ? ») et une partie de l'[arbitrage du parcours d'entrée](ARBITRAGE-PARCOURS-D-ENTREE-AUX-APPLICATIONS.md).*

**Décision de la Direction produit (2026-12-03) : option D**, après une grille corrigée (section 4) et un poids de 4 ou 5 donné aux mises en production indépendantes. À inscrire au registre des décisions et en ADR.

## 1. La question
Comment découper l'interface web entre les plateformes de la nouvelle architecture : **une seule application Next.js**, **un même code compilé une fois par plateforme**, ou **une application Next.js par plateforme** ?

Plateformes prises en compte : **RH**, **Finance**, **CRM** (Assets était alors rattaché au CRM ; depuis la réponse 3 du DG, D82, Assets est une plateforme à part) et **Administration** des comptes.

> **Mise à jour du 2026-12-03 ([D82](../QUESTIONS-ET-DECISIONS.md), [ADR-0021](../adr/0021-identite-commune-et-plateformes-separees.md))** : la Direction générale a répondu « **quatre séparées** » à la question 3 et « **les deux** » (accès et pannes) à la question 1. Assets a donc sa propre application : l'option D compte **cinq** applications web (RH, Finance, CRM, Assets, Administration), et l'application actuelle devient celle du CRM seul. La grille de la section 4 n'en est pas modifiée : les options sont comparées sur leur principe.

## 2. Ce qui existe et ce qui contraint
| Fait | Source |
|---|---|
| Architecture validée par la Direction générale : compte unique, connexion commune, **un lien propre par plateforme** (question 2 de la fiche de validation) | Fiche de validation annexée au rapport du 2026-12-01 |
| Aucun compte ne réunit tous les droits ; administration et supervision en fonctions séparées (question 5) | Même fiche |
| Ordre de priorité : identité commune, puis RH, puis Finance, puis CRM et Assets (question 8) | Même fiche |
| Aujourd'hui : une seule application Next.js (`apps/web`) pour tous les domaines, une seule réécriture `/api`, une seule politique de sécurité du contenu | `apps/web/next.config.ts`, `apps/web/lib/modules.ts` |
| Cookie de session lié à une seule adresse (`SameSite=strict`, sans attribut `domain`) | `apps/api/src/modules/iam/presentation/auth.controller.ts` |
| Next.js 16.4 et Tailwind CSS 4.3.3 figés ; jetons du design copiés et vérifiés par un test d'identité | `CLAUDE.md`, `docs/design/` |
| Un paquet partagé n'est créé que s'il a un deuxième consommateur | Standard d'architecture commun |
| Dépôt **public** : le code des écrans n'est pas un secret | Dépôt GitHub |
| Un seul développeur | — |

### Précision : le sens de « connexion commune » (Direction produit, 2026-12-03)
« Connexion commune » signifie **un compte unique et un même écran de connexion pour toutes les plateformes**. Elle ne signifie **pas** une session partagée qui permettrait de passer d'une plateforme à l'autre sans se reconnecter. La Direction produit confirme que la Direction générale l'entend dans le même sens.

Conséquences :
- **chaque plateforme a sa propre session** (cookie lié à son adresse, comme aujourd'hui) ; changer de plateforme demande de se reconnecter, second facteur compris ;
- **ni fournisseur d'identité de type OIDC, ni cookie sur le domaine parent, ni déconnexion unique** ;
- **pas d'application de connexion séparée** : l'écran de connexion est un composant partagé, affiché à l'adresse de chaque plateforme ;
- cela remplace les recommandations 3 (second facteur une seule fois), 4 (déconnexion unique) et 6 (lanceur d'applications) de l'arbitrage du parcours d'entrée, qui n'avaient pas été consignées.

Coût assumé : le mot de passe est saisi à plusieurs adresses ; une plateforme compromise pourrait le capturer. Le second facteur exigé partout, la politique de sécurité du contenu stricte et l'isolation des plateformes en limitent la portée.

## 3. Options
| | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Statu quo** | Un seul Next.js, une seule adresse, un espace par métier | Aucun travail | Une seule origine et une seule session : **contredit la question 2** (un lien propre par plateforme) | Sans objet |
| **B. Un code, une compilation par plateforme** | Une variable de compilation choisit les écrans publiés ; un test vérifie qu'aucun écran d'une autre plateforme n'est servi | Réemploi presque total ; pas de paquet partagé à concevoir ; une image par plateforme | Chaque image embarque **toutes les dépendances** de toutes les plateformes ; une livraison RH emporte tout ce qui a été fusionné entre-temps, y compris du travail CRM inachevé | Bonne : une plateforme peut être extraite plus tard |
| **C. Plusieurs Next.js d'emblée** | Une application par plateforme et un paquet `packages/ui`, tout extrait avant la première livraison | Isolation complète ; chaque application n'embarque que ses dépendances | Charge maximale avant de livrer quoi que ce soit | Moyenne |
| **D. Plusieurs Next.js, au fil des plateformes** | `packages/ui` d'abord ; un Next.js par plateforme créé quand elle est construite (RH, puis Finance, puis Administration) ; l'application actuelle devient celle du CRM (Assets aura la sienne, D82) | Même cible que C, sans tout extraire d'un coup ; le paquet partagé naît avec son deuxième consommateur ; l'existant continue de tourner | Pendant la transition, l'application CRM contient encore des écrans RH ; quatre configurations à entretenir | Moyenne |

## 4. Grille
Poids de 1 à 5, notes de 1 à 5. Le poids du dernier critère est celui de la Direction produit (4 ou 5).

| Critère (poids) | A | B | C | D |
|---|---|---|---|---|
| Respect de l'architecture validée : lien propre, isolation, dépendances embarquées (5) | 1 | 4 | 5 | 5 |
| Charge pour un développeur seul (5) | 5 | 4 | 2 | 3 |
| Réemploi de l'existant (3) | 5 | 5 | 3 | 4 |
| Exploitation : compilations, images, CI, mises à jour (3) | 5 | 3 | 2 | 2 |
| Mises en production indépendantes (4 ou 5) | 1 | 3 | 5 | 5 |
| **Total au poids 4 (maximum 100)** | **64** | **76** | **70** | **78** |
| **Total au poids 5 (maximum 105)** | **65** | **79** | **75** | **83** |

Totaux recalculés au poids 4 : A = 5 + 25 + 15 + 15 + 4 ; B = 20 + 20 + 15 + 9 + 12 ; C = 25 + 10 + 9 + 6 + 20 ; D = 25 + 15 + 12 + 6 + 20.
Au poids 5 : A = 5 + 25 + 15 + 15 + 5 ; B = 20 + 20 + 15 + 9 + 15 ; C = 25 + 10 + 9 + 6 + 25 ; D = 25 + 15 + 12 + 6 + 25.

**Sensibilité.** En notant *p* le poids du dernier critère : B = 64 + 3 *p*, D = 58 + 5 *p*. Les deux options sont **à égalité pour *p* = 3** ; B passe devant en dessous, D au-dessus. La décision repose donc sur ce poids, fixé par la Direction produit et non par l'équipe technique.

**A est exclue** malgré ses notes de charge et de réemploi : elle échoue à l'exigence de la question 2, qu'une grille ne peut pas exprimer comme un score.

### Historique de la grille (transparence)
Une première grille, présentée le même jour, donnait D 73, C 70, A 68, B 67 sur 100. Elle a été corrigée après contestation pour deux raisons :
1. B y était pénalisée parce que « chaque image contient le code des écrans des autres plateformes » ; le dépôt étant public, ce code n'est pas un secret. L'argument retenu est celui des **dépendances embarquées** (une bibliothèque compromise utilisée par une seule plateforme se retrouve dans toutes avec B).
2. Le critère « indépendance des versions » était contredit par la recommandation d'un catalogue pnpm commun ; il est remplacé par « mises en production indépendantes », et B y passe de 2 à 3 (une image par plateforme permet déjà de n'en redéployer qu'une).

## 5. Risques et dette de D
- **Dette : écrans RH dans l'application CRM** pendant la transition, à retirer à la mise en production de la RH (à inscrire au registre de la dette avec cette échéance).
- **Glissement du paquet partagé** vers du code métier : une règle `pnpm arch` interdit tout écran ou cas d'usage métier dans `packages/ui`.
- **Code de connexion déployé dans chaque application** : une correction de sécurité de la connexion impose de redéployer toutes les plateformes ; la procédure de livraison doit le prévoir.
- **Test d'identité du design** à exécuter pour chaque application.
- **Durée de la CI** : une compilation de plus par plateforme.

## 6. Recommandation
**Option D**, compte tenu du poids de 4 ou 5 donné aux mises en production indépendantes : la RH puis Finance seront livrées pendant que le CRM continue d'évoluer. Si ce besoin disparaissait (une seule plateforme en chantier à la fois), B redeviendrait moins coûteuse pour un résultat proche.

## 7. Sous-décisions (à trancher)
| N° | Question | Recommandation |
|---|---|---|
| IW-1 | Contenu de `packages/ui` | Jetons, composants, écran et client de connexion, appels à l'API ; aucun écran métier (règle `pnpm arch`) |
| IW-2 | Versions de Next.js, React et Tailwind | Un catalogue pnpm commun ; une sortie du catalogue reste possible au cas par cas |
| IW-3 | Durée des sessions | Politique actuelle partout ; pour Finance, une inactivité de 30 minutes (au lieu de 8 heures) |
| IW-4 | Révocation par l'administration | Les deux : toutes les sessions d'un compte d'un coup, ou celles d'une seule plateforme |
| IW-5 | Service des comptes | Une base unique de comptes et de sessions dans tous les cas ; processus séparé ou intégré à l'API actuelle selon la réponse à la question 1 (isolation des pannes ; réponse « les deux », D82) |
| IW-6 | Comptes d'administration | Chaque administrateur des comptes a un compte d'administration sans accès métier et un compte métier distinct ; toute attribution de rôle est tracée et lisible par l'autre administrateur |
| IW-7 | Compte de secours | Désigner son détenteur et son lieu de conservation (question 9) |

Les personnes de la question 9 sont désignées (D82) ; leurs noms ne figurent pas dans ce dépôt public.

## 8. Décision attendue
**Réponse principale :** « D », donnée par la Direction produit le 2026-12-03.

**Décidé le 2026-12-08 ([D86](../QUESTIONS-ET-DECISIONS.md))** : IW-1, IW-2, IW-4, IW-5 ([ADR-0022](../adr/0022-service-des-comptes-separe.md)) et IW-7 selon les recommandations (IW-7 : enveloppe scellée au coffre) ; IW-6 avec la validation à deux ; **IW-3 modifiée** : 3 heures d'inactivité hors Finance, 1 heure pour la Finance, avertissement avant déconnexion partout.

**À compléter :** IW-1 à IW-7 (« applique les recommandations » vaut décision pour toutes), puis consignation au [registre des décisions](../QUESTIONS-ET-DECISIONS.md) et ADR. Les questions 1 et 3 de la fiche de validation ont reçu leur réponse (D82) ; sa trace écrite reste nécessaire avant le premier commit de restructuration.

# Arbitrage et étude de faisabilité : plusieurs sociétés dans la Finance, et accueils des plateformes

*2026-12-20 · **en attente de décision** · demande du RAF relayée par la direction produit · exigences FIN-SOC-03 et FIN-SOC-11 ([FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md)), EXD-05, CAD-H1-3 · question ouverte M2 de FINANCE-09 et question 4 de la [note au RAF](FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md)*

Le développement de la Finance est suspendu après R1f-1 (`r1f1-validated`), en attendant ces deux décisions. Le document comporte deux parties.

- **Partie 1 :** tenir les comptes de plusieurs sociétés. Il y a Investally, Investudy, et peut-être d'autres sociétés plus tard.
- **Partie 2 :** restructurer l'accueil de la Finance, et vérifier que les plateformes sont réellement harmonisées.

Les deux parties sont liées. Avec plusieurs sociétés, il faut pouvoir choisir sa société dès l'accueil.

---

## Partie 1 : plusieurs sociétés

### 1.1 Contexte et exigences déjà posées
- **La demande.** Le RAF veut gérer plusieurs sociétés. Investudy est une société, distincte d'Investally, et d'autres sociétés pourront être ouvertes.
  - Cette précision répond en partie à la question M2 restée ouverte : Investudy aura des **comptes séparés**.
  - La consolidation des comptes reste une question ouverte.
- **Ce que le cadrage prévoyait déjà** ([FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md), « Dossier partout ») :
  - chaque table de gestion porte le dossier (`dossier_id`) ;
  - les droits et les requêtes filtrent toujours par dossier (FIN-SOC-03, FIN-SOC-11) ;
  - « En V1, un seul dossier est attendu ; le modèle en accepte plusieurs ».
- **Une comptabilité par entité juridique** ([FINANCE-02](FINANCE-02-ARCHITECTURE-CIBLE.md) § 7). Les opérations entre sociétés du groupe passent par des tiers marqués « groupe », avec une double écriture rapprochée.
- **Consolidation.** L'[ADR-0024](../../adr/0024-plateforme-finance.md) prévoit de revoir l'architecture si plusieurs sociétés doivent un jour être consolidées. La consolidation est hors V1 (les grands logiciels du marché la traitent à part).
- **Vocabulaire.** Dans le code, une société s'appelle un **dossier** (un dossier comptable = une entité juridique). Ce document dit « société » quand il parle de l'écran.
- **À ne pas confondre.** Le module **Investudy du CRM** (formations, apprenants) n'est pas la **société Investudy** de la Finance. Cette demande ne touche pas le CRM.

### 1.2 Ce qui existe déjà (vérifié dans le code le 2026-12-20)
| Élément | État |
|---|---|
| Modèle de données | ✅ La table `dossier` est le parent de toutes les autres : exercices, comptes, journaux, pièces, codes de taxe, contrôles. La suppression d'un dossier est interdite tant qu'il a des données (`onDelete: Restrict`). |
| Garanties en base | ✅ Elles valent déjà par dossier : numérotation sans trou par dossier et par journal, chaînage des empreintes propre à chaque dossier, numéro de compte unique dans un dossier. |
| Routes de l'API | ✅ Toutes les routes comptables sont rangées sous `/dossiers/:dossierId/…` (pièces, journaux, exercices, éditions, comptes, taxes, tolérance). |
| Contrôle d'intégrité | ✅ La tâche de nuit contrôle tous les dossiers ; le bandeau d'alerte signale le dossier en défaut. |
| Imports | ✅ `importer-plan` et `importer-taxes` acceptent `--dossier=<id>`. |
| Écrans | 🟡 Chaque écran a son **propre** choix de dossier, qui n'apparaît qu'à partir de deux dossiers et n'est **pas mémorisé** d'un écran à l'autre. |
| Éditions et exports | 🟡 La raison sociale est lue sur le dossier. Elle reste à vérifier sur chaque en-tête de PDF et d'Excel. |

### 1.3 Ce qui manque
1. **Les droits par société.** Les rôles Finance (`FIN_*`) sont attribués à une personne pour **toutes** les sociétés. Aucun contrôle ne réserve une société à certaines personnes : `GET /dossiers` renvoie tous les dossiers à quiconque a le droit de lecture. C'est le seul point **structurant** : il touche la sécurité et chacune des routes.
2. **La création d'une société et sa fiche d'identité.** Elles n'existent ni à l'écran ni dans l'API. Le seul dossier est créé par le script de démonstration. La revue du 2026-12-20 relevait déjà que l'identité du dossier (RCCM, NIU) n'est pas modifiable.
3. **Le plan de comptes et les taxes d'une nouvelle société.** Ils ne s'importent qu'en ligne de commande. Investudy n'est pas une société de bourse : son plan sera le **plan SYSCOHADA général**, pas le plan enrichi COSUMAF, et le RAF doit le fournir.
4. **Un choix de société unique**, dans l'en-tête, gardé pendant toute la session, à la place des cinq choix actuels (un par écran).
5. **Une deuxième société dans la pile de démonstration**, pour tester qu'aucune donnée ne passe d'une société à l'autre.

### 1.4 Options
| | Option | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A** | **Statu quo** : un seul dossier, Investally. Investudy reste tenu hors de l'application. | Aucun travail. Aucun risque sur l'existant. | Ne répond pas à la demande du RAF. Investudy reste sur l'ancien outil, sans garanties. | Totale |
| **B** | **Plusieurs sociétés, droits communs** : un rôle Finance vaut pour toutes les sociétés ; choix de la société dans l'en-tête ; création des sociétés à l'écran. | Peu de travail : le modèle est prêt. Toute l'équipe Finance travaille sur les sociétés du groupe. | Une personne affectée à une seule société voit **toutes** les autres. Les droits ne filtrent pas par dossier, contrairement à FIN-SOC-11. | Bonne : C peut s'ajouter ensuite. |
| **C** | **Plusieurs sociétés, droits par société** : B, plus une **habilitation** par personne et par société. Une société hors habilitation est « introuvable » (règle anti-IDOR). | Respecte FIN-SOC-11. Cloisonne la confidentialité et la séparation des tâches par société. Prêt pour de nouvelles sociétés. | Plus de travail que B. Chaque route doit vérifier l'habilitation : un oubli ferait fuir des données d'une société à l'autre. | Bonne : il suffit d'habiliter tout le monde partout pour revenir à B. |
| **D** | **Une plateforme Finance par société** : une base et une API par société. | Cloisonnement physique total. | Exploitation multipliée par le nombre de sociétés (serveurs, sauvegardes, mises à jour, contrôles de nuit). Un rapprochement entre sociétés, ou une consolidation future, devient difficile. Contraire à « Dossier partout ». | Faible |

### 1.5 Grille pondérée
Les notes vont de 1 à 5. Le maximum possible est **90** (somme des poids, 18, multipliée par 5).

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Séparation et confidentialité entre sociétés | 5 | 1 | 2 | 5 | 5 |
| Effort et délai avant de reprendre R1 | 4 | 5 | 4 | 3 | 2 |
| Exploitation (serveurs, sauvegardes, mises à jour) | 3 | 5 | 5 | 5 | 1 |
| Évolutivité (nouvelles sociétés, consolidation future) | 3 | 1 | 4 | 5 | 2 |
| Risque de régression sur l'existant | 3 | 5 | 4 | 3 | 4 |
| **Total** | | **58** | **65** | **76** | **54** |

Détail des totaux :
- A = 5 + 20 + 15 + 3 + 15 = 58
- B = 10 + 16 + 15 + 12 + 12 = 65
- C = 25 + 12 + 15 + 15 + 9 = 76
- D = 25 + 8 + 3 + 6 + 12 = 54

### 1.6 Sous-décisions (si B ou C)
| Réf. | Question | Recommandation | Raison |
|---|---|---|---|
| **MS-1** | Où vivent les habilitations par société (option C) ? (a) dans la Finance : une table « personne habilitée sur la société », les rôles restant globaux dans le service des comptes ; (b) dans le service des comptes : un rôle attribué pour une société, porté par le jeton. | **(a)** | Ni le jeton ni le service des comptes ne changent, et la RH et l'Administration ne sont pas touchées. Le rôle dit **ce que** la personne peut faire ; l'habilitation dit **sur quelle société**. |
| **MS-2** | Qui crée une société et gère les habilitations ? | L'**administrateur des comptes** et le **compte de secours** (comme D116), sur demande du RAF. Le RAF consulte la liste des habilitations. | Même logique que la création de compte (D116) : la personne qui saisit n'est pas celle qui ouvre les accès. |
| **MS-3** | Plan de comptes et taxes d'une nouvelle société | En R1 : import d'un fichier validé par le RAF (`importer-plan` et `importer-taxes` avec `--dossier`), comme D109. Plus tard : copie depuis une autre société. | Les outils existent déjà, et le plan d'Investudy diffère de celui d'une société de bourse. |
| **MS-4** | Consolidation et opérations entre sociétés | Consolidation **hors V1** (l'ADR-0024 prévoit d'y revenir). Refacturations entre sociétés : tiers « société du groupe » en R2. | La consolidation demande une méthode et un périmètre que le RAF n'a pas demandés. |
| **MS-5** | Choix de la société | Dans l'**en-tête**, gardé pendant la session et affiché en permanence, y compris dans la fenêtre de saisie et sur chaque édition et export. Pas de choix affiché s'il n'y a qu'une seule société. | C'est l'emplacement du sélecteur « Investally Group » de la maquette du CRM. On évite ainsi de saisir dans la mauvaise société. |
| **MS-6** | Habilitation des personnes déjà présentes | À la mise en place, chaque détenteur d'un rôle Finance est habilité sur **Investally**. Ensuite, **refus par défaut** pour toute nouvelle société. | Rien ne change pour l'existant, et une nouvelle société est fermée tant que personne n'y est habilité. |

### 1.7 Faisabilité et découpage (si C)
Ce travail est **faisable sans changer le schéma comptable** ni les garanties en base. On ajoute une table d'habilitations et les champs d'identité manquants.

| Lot | Contenu | Taille relative |
|---|---|---|
| **MS-a** | Habilitations par société. Une garde commune vérifie toutes les routes `/dossiers/:dossierId/…` : société hors habilitation = 404. `GET /dossiers` et les alertes d'intégrité sont filtrés. Habilitation automatique sur Investally à la migration. Droit `finance.companies.manage`. Tests anti-IDOR sur toutes les routes, et un mutant qui retire la garde. | Moyenne |
| **MS-b** | Création d'une société et fiche d'identité : raison sociale, sigle, forme juridique, NIU, RCCM, activité, devise XAF, longueur des comptes. Ouverture du premier exercice et des journaux. Écran « Sociétés » et gestion des habilitations. Audit. Couvre aussi la lacune « identité non modifiable » de la revue. | Moyenne |
| **MS-c** | Choix de la société dans l'en-tête, qui remplace les cinq choix par écran. Nom de la société dans la fenêtre de saisie et sur les éditions. Deuxième société « Investudy (démo) » dans la pile locale. Lot à faire **avec l'accueil** (partie 2). | Petite à moyenne |

**Ordre recommandé.** Faire MS-a, MS-b et MS-c avant les modèles d'écritures, les compléments d'éditions et le tableau de bord : ces trois lots seront propres à chaque société.

**À obtenir du RAF pour Investudy :**
- l'identité de la société (forme juridique, NIU, RCCM, régime fiscal) ;
- la date de début de son exercice ;
- son plan de comptes (SYSCOHADA général) ;
- ses journaux ;
- ses codes de taxe, si son régime diffère de celui d'Investally ;
- la réponse sur la consolidation.

### 1.8 Risques et dette de l'option C
- **Fuite entre sociétés** si une route échappe à la garde. Parade :
  - la garde est posée au niveau du contrôleur, pas route par route ;
  - un test parcourt toutes les routes `/dossiers/:dossierId` ;
  - un mutant vérifie que ce test échoue sans la garde ;
  - le registre anti-IDOR de la Finance est tenu à jour.
- **Saisie dans la mauvaise société.** Parade : la société est affichée en permanence dans l'en-tête et dans la fenêtre de saisie. La contrepassation reste possible.
- **Audit.** Le journal d'audit enregistre l'objet modifié, mais n'a pas de colonne « société ». Il faut ajouter la société dans le détail de chaque entrée, pour pouvoir filtrer.
- **Dette assumée.** Les habilitations vivent dans la Finance et non dans le service des comptes (MS-1 a). Si une autre plateforme a un jour besoin de droits par société, il faudra les remonter dans le service des comptes.
- **ADR à écrire après la décision.** Les droits par société changent la sécurité. Si l'option C est retenue, ce sera l'ADR-0025.

### 1.9 Recommandation
**Option C, en trois lots (MS-a, MS-b, MS-c), avec les sous-décisions MS-1 (a) à MS-6.** C'est la seule option qui respecte la règle déjà posée : les droits filtrent toujours par dossier (FIN-SOC-11). Le modèle de données l'avait prévue : aucune donnée comptable n'est à migrer.

L'option B coûte un peu moins, mais elle laisserait toute l'équipe Finance voir toutes les sociétés. Il faudrait la reprendre dès qu'une personne n'est affectée qu'à une seule société.

---

## Partie 2 : accueils et harmonie des plateformes

### 2.1 Constat (captures sur une pile jetable, 2026-12-20)
Les captures sont rangées hors du dépôt, dans `C:\investally\captures\2026-12-20-finance-multi-societes\`. Le CRM n'a pas été relancé : il est comparé à partir de son code (`apps/web/app/(app)/page.tsx`) et de la capture de référence du design (`docs/design/screens/02-vue-densemble-hub.png`).

| Point | CRM | RH | Administration | Finance |
|---|---|---|---|---|
| Coque (logo, menu latéral, en-tête, thème, « Mon compte », déconnexion) | référence | ✅ identique | ✅ identique | ✅ identique |
| Point d'entrée | **Vue d'ensemble** : salutation, recherche globale, tuiles des modules par domaine, « À venir » (EXD-05, CAD-H1-3) | Aucun accueil : s'ouvre sur l'**Annuaire** | Aucun accueil : s'ouvre sur **Utilisateurs** | « **Accueil** » technique de R1a-1 : longue liste de droits bruts et feuille de route R1 à R5. Rien pour le travail du jour. |
| Menu | Rubriques : Espace de travail, Opérations, Pilotage, Gouvernance (D51) | Plat, 5 entrées | Plat, 5 entrées | Plat, 6 entrées |
| En-tête | Recherche et sélecteur de contexte (« Investally Group ») | Nom et un rôle | Nom et un rôle | Nom et **tous les rôles bout à bout** (« Finance, Finance — Responsable financier, Finance — Signataire ») : illisible |
| Composants | Propres au CRM (`apps/web/components`) | Communs (`packages/ui`) | Communs | Communs |

**Conclusion.**
- La coque est déjà harmonisée.
- Ce qui diffère, c'est le **point d'entrée** : un vrai accueil dans le CRM, aucun en RH et en Administration, un accueil périmé dans la Finance. S'y ajoutent les **rubriques du menu** et la **lisibilité de l'en-tête**.
- La maquette du CRM affiche des chiffres fictifs. L'application réelle n'en affiche pas (CAD-H1-3). La Finance, elle, peut afficher des **chiffres réels**, car leurs sources existent : brouillons à terminer, pièces à valider, exercice ouvert, dernier contrôle d'intégrité.

### 2.2 Options
| | Option | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A** | **Statu quo** | Aucun travail | L'accueil Finance reste inutile au quotidien. Les quatre points d'entrée restent différents. | Totale |
| **B** | **Nouvel accueil pour la Finance seule**, au style du CRM | Rapide. Répond au besoin du RAF. | L'écart avec la RH et l'Administration demeure. Le code n'est pas réutilisable. | Bonne |
| **C** | **Patron d'accueil commun** dans `packages/ui` : salutation, choix du contexte (la société pour la Finance), tuiles des modules **par rubrique**, zone « À faire » alimentée par chaque plateforme avec des chiffres réels. Appliqué à la Finance d'abord, puis à la RH et à l'Administration après leur préproduction. Rubriques de menu partout. En-tête limité au rôle principal, la liste complète au survol et dans « Mon compte ». | Harmonie réelle et durable. Un seul code. Conforme à EXD-05 et CAD-H1-3. | Un peu plus long que B. Touchera la RH et l'Administration, mais plus tard. | Bonne |
| **D** | **Refonte des quatre accueils en une fois**, CRM compris | Harmonie immédiate | Remue la RH et l'Administration, prêtes pour la préproduction (CPT-5), et le CRM, migré au lot CRM. Effort le plus élevé. | Moyenne |

### 2.3 Grille pondérée
Les notes vont de 1 à 5. Le maximum possible est **95** (somme des poids, 19, multipliée par 5).

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Lisibilité pour l'usage quotidien | 5 | 1 | 4 | 5 | 5 |
| Harmonie entre plateformes | 4 | 2 | 3 | 5 | 5 |
| Effort | 4 | 5 | 4 | 3 | 1 |
| Risque pour les plateformes prêtes pour la préproduction | 3 | 5 | 5 | 4 | 1 |
| Conformité aux exigences EXD-05 et CAD-H1-3 | 3 | 2 | 4 | 5 | 4 |
| **Total** | | **54** | **75** | **84** | **64** |

Détail des totaux :
- A = 5 + 8 + 20 + 15 + 6 = 54
- B = 20 + 12 + 16 + 15 + 12 = 75
- C = 25 + 20 + 12 + 12 + 15 = 84
- D = 25 + 20 + 4 + 3 + 12 = 64

### 2.4 Contenu proposé pour l'accueil Finance (option C)
1. **En-tête de page.** Rubrique « Finance », « Bonjour {prénom} », la société choisie et l'exercice ouvert.
2. **À faire**, avec des chiffres réels, chaque carte menant à la liste filtrée :
   - mes brouillons à terminer ;
   - les pièces à valider, pour qui peut valider (c'était aussi une lacune de la revue : « pas de liste À valider ») ;
   - l'état du dernier contrôle d'intégrité, pour qui le lit.
3. **Modules**, en tuiles regroupées par rubrique et affichées selon les droits de la personne :
   - **Saisie** : Écritures, Nouvelle pièce (F2) ;
   - **Consultation** : Éditions (journal, grand livre, balance) ;
   - **Paramétrage** : Société et exercices, Plan de comptes, Codes de taxe, Sociétés et habilitations.
4. **À venir**, grisé comme dans le CRM : Tiers et facturation, Dépenses, Trésorerie. Les codes d'étape R2 à R5 et les numéros Dxxx ne sont pas affichés.
5. **Ce qui disparaît de l'accueil.** La liste brute des droits va dans « Mon compte ». La feuille de route R1 à R5 va dans la documentation.

### 2.5 Risques et dette de l'option C
- Le patron commun doit rester **générique**, sans écran métier dans `packages/ui` (règle testée par `pnpm arch`). Chaque plateforme fournit ses tuiles et ses compteurs.
- L'accueil doit rester **léger** malgré les coupures de réseau (FIN-SOC-10) : un seul appel pour les compteurs, et un accueil qui reste utilisable sans eux.
- **Dette assumée.** La RH et l'Administration gardent leur point d'entrée actuel jusqu'à leur préproduction. Le CRM garde son accueil propre jusqu'au lot CRM.
- **Design.** Le lot doit mettre à jour `docs/design/` : changelog, registre EXD (EXD-05 étendue aux plateformes séparées), captures. Il faut aussi une note de décision de design (DDR).

### 2.6 Recommandation
**Option C.** Elle donne une harmonie réelle, sans remuer maintenant ce qui est prêt pour la préproduction. La Finance passe en premier, avec le choix de la société (lot MS-c). La RH et l'Administration suivront dans un petit lot chacune.

---

## Décision attendue
Une réponse courte suffit, par exemple : « Partie 1 : C avec MS-1 (a) à MS-6 ; partie 2 : C ; ordre recommandé ».

1. **Plusieurs sociétés :** A, B, C ou D ? Et, si B ou C, les sous-décisions MS-1 à MS-6 (« applique les recommandations » vaut pour toutes).
2. **Accueils :** A, B, C ou D ?
3. **Ordre :** MS-a, puis MS-b, puis MS-c avec l'accueil Finance, **avant** les modèles d'écritures, les compléments d'éditions et le tableau de bord ?
4. **Pour le RAF :** identité, exercice, plan de comptes, journaux et taxes d'Investudy, et position sur la consolidation.

Après la décision : les décisions seront consignées dans `docs/QUESTIONS-ET-DECISIONS.md`, l'ADR-0025 sera écrit si l'option C est retenue en partie 1, puis le premier lot démarrera.

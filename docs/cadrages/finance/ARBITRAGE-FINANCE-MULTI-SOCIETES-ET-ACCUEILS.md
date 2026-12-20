# Arbitrage et étude de faisabilité : le groupe Investally dans la Finance, et accueils des plateformes

*2026-12-20, **version 2** · **décidé : partie 1 option C avec G-1 à G-10 (D124, [ADR-0025](../../adr/0025-finance-groupe-de-societes.md)), partie 2 option C (D125), ordre recommandé** · demande du RAF relayée par la direction produit · exigences FIN-SOC-03 et FIN-SOC-11 ([FINANCE-09](FINANCE-09-MODELE-DE-DONNEES.md)), EXD-05, CAD-H1-3 · AUDCIF art. 74 à 77 ([FINANCE-01](FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md)) · question ouverte M2 de FINANCE-09 et question 4 de la [note au RAF](FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md)*

> **Version 2.** Elle remplace la version 1 du même jour (commit `cd4bdb0`), qui traitait les sociétés comme indépendantes les unes des autres. Fait nouveau donné par la direction produit : **même s'il y a plusieurs sociétés, elles restent rattachées à l'entité principale, Investally.** La partie 1 est réécrite. La partie 2 (accueils) est inchangée, sauf l'ajout de la vue groupe (§ 2.4).

Le développement de la Finance reprend par les lots G-a, G-b et G-c (D124, D125). Le document comporte deux parties.

- **Partie 1 :** tenir les comptes d'un **groupe** : Investally en tête, Investudy et les sociétés qui s'ouvriront ensuite, rattachées à Investally.
- **Partie 2 :** restructurer l'accueil de la Finance, et vérifier que les plateformes sont réellement harmonisées.

---

## Partie 1 : le groupe Investally

### 1.1 Ce que « rattachées à Investally » change
Le rattachement fait d'Investally la **tête d'un groupe**. Trois besoins apparaissent, que la version 1 ne couvrait pas :
- **une vue d'ensemble** pour la direction d'Investally, sur toutes les sociétés rattachées ;
- **un paramétrage de référence** commun au groupe (plan de comptes, journaux, codes de taxe), repris par chaque nouvelle société ;
- **des opérations entre sociétés du groupe** fréquentes (refacturations, avances, comptes courants), qu'il faut repérer et rapprocher, et peut-être des **comptes consolidés** : l'AUDCIF (art. 74 à 77) les impose à toute entité qui en contrôle d'autres, sauf exemptions.

**Une question décide de tout le reste : la nature juridique de chaque société rattachée.**
- **Lecture (i) : des filiales.** Investudy est une personne morale distincte (son propre RCCM, son propre NIU), contrôlée par Investally. Le droit impose alors **une comptabilité par société**, et Investally doit peut-être établir des comptes consolidés. C'est la lecture la plus probable : la demande parlait d'« Investudy qui est une société aussi ».
- **Lecture (ii) : des activités d'Investally.** Investudy n'a pas de personnalité juridique propre : c'est une activité, ou un établissement, d'Investally. Il n'y a alors **qu'une seule comptabilité**, celle d'Investally, et le suivi par activité passe par l'analytique, ce que [FINANCE-02](FINANCE-02-ARCHITECTURE-CIBLE.md) § 7 prévoyait déjà : « sinon c'est un centre de profit ».

Le RAF peut trancher sur pièces : chaque société a-t-elle son propre RCCM et son propre NIU ? L'expert-comptable dira si Investally est tenue de consolider (seuils et exemptions).

Les deux lectures peuvent coexister plus tard : une filiale, et des activités suivies en analytique à l'intérieur d'une société.

### 1.2 Ce qui existe déjà (vérifié dans le code le 2026-12-20)
| Élément | État |
|---|---|
| Modèle de données | ✅ La table `dossier` (une société) est le parent de toutes les autres : exercices, comptes, journaux, pièces, codes de taxe, contrôles. La suppression est interdite tant qu'il y a des données (`onDelete: Restrict`). **Aucun lien** entre dossiers : rien ne dit qu'une société est rattachée à une autre. |
| Garanties en base | ✅ Elles valent déjà par société : numérotation sans trou par société et par journal, chaînage des empreintes propre à chaque société, numéro de compte unique dans une société. |
| Routes de l'API | ✅ Toutes les routes comptables sont rangées sous `/dossiers/:dossierId/…`. |
| Contrôle d'intégrité | ✅ La tâche de nuit contrôle toutes les sociétés ; le bandeau d'alerte signale celle qui est en défaut. |
| Imports | ✅ `importer-plan` et `importer-taxes` acceptent `--dossier=<id>`. |
| Écrans | 🟡 Chaque écran a son propre choix de société, visible à partir de deux sociétés et non mémorisé d'un écran à l'autre. |
| Analytique | ❌ Pas encore construite (un axe prévu en V1, FIN-CPT-13). Elle serait nécessaire dans la lecture (ii). |
| Vue groupe, opérations entre sociétés, consolidation | ❌ Rien n'existe. L'architecture cible prévoit un module de consolidation qui **lit les soldes validés et n'écrit jamais dans les livres des sociétés** ([FINANCE-02](FINANCE-02-ARCHITECTURE-CIBLE.md)). |

### 1.3 Options
L'option « une plateforme Finance séparée par société » de la version 1 est **écartée** : elle contredit le rattachement, puisqu'elle rendrait la vue groupe et les rapprochements entre sociétés très difficiles.

| | Option | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A** | **Statu quo** : une seule société, Investally. Investudy reste tenu hors de l'application. | Aucun travail. | Ne répond pas à la demande. Aucune vue de groupe. | Totale |
| **B** | **Une seule comptabilité, celle d'Investally**, avec un axe analytique « activité » (Investally, Investudy, et les activités suivantes). | Une seule saisie, une seule balance. La vue par activité est naturelle. | **Interdit dans la lecture (i)** : on ne mélange pas les livres de deux personnes morales. Demande de construire l'analytique avant de reprendre R1. | Moyenne : séparer après coup des livres mélangés est coûteux. |
| **C** | **Groupe de sociétés** : une comptabilité par société, chacune **rattachée à Investally**. Habilitations par société ou sur tout le groupe. Paramétrage d'Investally copié à la création d'une société. **Vue groupe** combinée, en lecture seule. Opérations entre sociétés repérées. Consolidation réglementaire plus tard, si elle est exigée. | Conforme à la lecture (i). Donne à la direction sa vue d'ensemble sans mélanger les livres. Le modèle de données est presque prêt. | Plus de travail que la version 1 (rattachement, vue groupe). Chaque route doit vérifier l'habilitation. | Bonne |
| **D** | **C, plus la consolidation complète dès maintenant** : périmètre daté, méthodes, éliminations des opérations entre sociétés, retraitements, états consolidés. | Couvre d'emblée l'obligation de l'AUDCIF, si elle s'applique. | L'effort le plus lourd, avant même de savoir si la consolidation est obligatoire. Demande des règles (périmètre, méthodes) que le RAF n'a pas fournies. | Bonne, mais le travail est perdu si la consolidation n'est pas exigée. |

### 1.4 Grille pondérée (lecture (i), des filiales)
Les notes vont de 1 à 5. Le maximum possible est **100** (somme des poids, 20, multipliée par 5).

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Conformité juridique et comptable | 5 | 2 | 1 | 4 | 5 |
| Vue de groupe pour la direction d'Investally | 4 | 1 | 4 | 4 | 5 |
| Séparation et confidentialité entre sociétés | 4 | 3 | 1 | 5 | 5 |
| Effort et délai avant de reprendre R1 | 4 | 5 | 4 | 3 | 1 |
| Risque de régression sur l'existant | 3 | 5 | 4 | 3 | 2 |
| **Total** | | **61** | **53** | **77** | **75** |

Détail des totaux :
- A = 10 + 4 + 12 + 20 + 15 = 61
- B = 5 + 16 + 4 + 16 + 12 = 53
- C = 20 + 16 + 20 + 12 + 9 = 77
- D = 25 + 20 + 20 + 4 + 6 = 75

**Dans la lecture (ii)**, l'ordre s'inverse entre B et C. Une seule comptabilité devient la règle (conformité de B à 5, de C à 2), et la séparation entre sociétés ne se pose plus (3 pour toutes les options). B obtient alors 25 + 16 + 12 + 16 + 12 = **81**, et C obtient 10 + 16 + 12 + 12 + 9 = **59**.

**C et D sont proches** (77 et 75). Ce qui les départage : D engage dès maintenant un travail lourd sur une obligation qui n'est pas encore établie. C laisse la consolidation se brancher ensuite, puisqu'elle ne fait que lire les soldes validés.

### 1.5 Sous-décisions (option C)
| Réf. | Question | Recommandation | Raison |
|---|---|---|---|
| **G-1** | Nature juridique de chaque société rattachée | **Filiale** pour Investudy, à confirmer par le RAF sur pièces (RCCM, NIU). | C'est ce que dit la demande. Si le RAF répond « activité », l'option B s'applique à la place. |
| **G-2** | Lien de rattachement | Chaque société porte sa **société mère**. Investally est la tête du groupe. **Un seul niveau** en V1 : pas de filiale de filiale. | Simple, et suffisant pour le groupe tel qu'il est. Un second niveau pourra s'ajouter. |
| **G-3** | Portée des habilitations | Deux portées : « **groupe** » (toutes les sociétés, y compris les futures) et « **société** » (une société précise). La portée groupe est **attribuée nommément**, jamais déduite d'un rôle. Les habilitations vivent dans la Finance : le service des comptes et le jeton ne changent pas. | La direction et le RAF voient tout le groupe. Le personnel d'une filiale ne voit que la sienne. Le rattachement ne vaut pas, à lui seul, droit de regard. |
| **G-4** | Création d'une société rattachée | Par l'**administrateur des comptes** ou le **compte de secours** (comme D116), sur demande du RAF. À la création, **copie** du plan de comptes, des journaux et des codes de taxe d'Investally (ou d'une autre société), puis chaque société évolue seule. | Le groupe part d'une référence commune, qui garde les numéros de compte alignés pour la vue groupe. Comme c'est une copie, un changement chez Investally ne modifie jamais en silence les livres d'une filiale. Les comptes propres à la société de bourse (COSUMAF) sont retirés de la copie pour Investudy. |
| **G-5** | Exercices | Par défaut, les dates d'exercice d'Investally ; modifiables par société. | Des exercices alignés rendent la vue groupe lisible, et la consolidation possible plus tard. |
| **G-6** | Opérations entre sociétés du groupe | Chaque société du groupe est aussi un **tiers « groupe »** pour les autres. Comptes de liaison à désigner par le RAF. Édition de **rapprochement réciproque** (ce qu'Investally doit à Investudy face à ce qu'Investudy doit à Investally, et l'écart). À faire avec les tiers, en R2. | Prérequis à toute consolidation : les écarts entre sociétés se voient avant la clôture. |
| **G-7** | Vue groupe | **Balance combinée** en lecture seule (somme des soldes validés de chaque société, par numéro de compte), puis bilan et compte de résultat combinés avec D115. Réservée à la portée groupe. Ce n'est **pas** une consolidation : rien n'est éliminé. | La direction obtient sa vue d'ensemble tôt, sans attendre les règles de consolidation. |
| **G-8** | Consolidation réglementaire | **Hors V1**, sauf si l'expert-comptable confirme qu'elle est obligatoire pour Investally. Elle réviserait alors l'ADR-0024, comme prévu. | Tout dépend des seuils et exemptions de l'AUDCIF, qui ne sont pas encore vérifiés pour Investally. |
| **G-9** | Choix de la société | Dans l'**en-tête**, gardé pendant la session, avec une entrée « **Groupe Investally** » pour la vue groupe (portée groupe seulement). Pas de choix affiché pour une personne qui n'a qu'une seule société. | C'est l'emplacement du sélecteur « Investally Group » de la maquette du CRM. On évite de saisir dans la mauvaise société. |
| **G-10** | Personnes déjà en place | À la mise en place, chaque détenteur d'un rôle Finance est habilité sur **Investally**. La portée groupe est ensuite attribuée nommément. **Refus par défaut** pour toute nouvelle société. | Rien ne change pour l'existant, et une filiale reste fermée tant que personne n'y est habilité. |

### 1.6 Faisabilité et découpage (option C)
C'est **faisable sans toucher au schéma comptable** ni aux garanties en base. Trois ajouts suffisent : une colonne « société mère » sur la société, une table d'habilitations (personne, société ou groupe), et les champs d'identité manquants.

| Lot | Contenu | Taille relative | Quand |
|---|---|---|---|
| **G-a** | Rattachement et habilitations : société mère (un seul niveau, contrôlé en base) ; portées groupe et société ; garde commune sur toutes les routes `/dossiers/:dossierId/…` (société hors habilitation = 404) ; `GET /dossiers` et alertes d'intégrité filtrés ; habilitation sur Investally à la migration ; droit `finance.companies.manage`. Tests anti-IDOR sur toutes les routes, et un mutant qui retire la garde. | Moyenne | Avant de reprendre R1 |
| **G-b** | Création d'une société rattachée et fiche d'identité (raison sociale, sigle, forme juridique, NIU, RCCM, activité, devise XAF), avec copie du paramétrage d'Investally et ouverture du premier exercice. Écran « Sociétés du groupe » et gestion des habilitations. Audit. Couvre aussi la lacune « identité non modifiable » de la revue. | Moyenne | Avant de reprendre R1 |
| **G-c** | Choix de la société dans l'en-tête, avec l'entrée « Groupe Investally ». Nouvel accueil Finance (partie 2). Société « Investudy (démo) » rattachée dans la pile locale. | Petite à moyenne | Avant de reprendre R1 |
| **G-d** | Vue groupe : balance combinée, puis bilan et compte de résultat combinés (avec D115). | Moyenne | Après les éditions complémentaires |
| **G-e** | Opérations entre sociétés : tiers « groupe », comptes de liaison, rapprochement réciproque. | Moyenne | Avec R2 (tiers) |
| — | Consolidation réglementaire | Lourde | Seulement si G-8 la rend obligatoire |

**Ordre recommandé :** G-a, G-b et G-c avant les modèles d'écritures, les compléments d'éditions et le tableau de bord. Ces trois lots-là dépendront de la société choisie.

**À obtenir du RAF et de l'expert-comptable :**
- la nature juridique de chaque société rattachée (RCCM et NIU propres ou non) et le lien avec Investally (part détenue) ;
- pour Investudy : identité, régime fiscal, début d'exercice, plan de comptes (SYSCOHADA général), journaux, codes de taxe si son régime diffère ;
- les comptes de liaison entre sociétés du groupe ;
- l'obligation, ou non, d'établir des comptes consolidés.

### 1.7 Risques et dette de l'option C
- **Fuite entre sociétés** si une route échappe à la garde. Parade :
  - la garde est posée au niveau du contrôleur, pas route par route ;
  - un test parcourt toutes les routes `/dossiers/:dossierId` ;
  - un mutant vérifie que ce test échoue sans la garde ;
  - le registre anti-IDOR de la Finance est tenu à jour.
- **Portée groupe trop large.** Une habilitation « groupe » ouvre aussi les sociétés futures. Parade : elle est attribuée nommément, auditée, et listée sur l'écran des habilitations.
- **Saisie dans la mauvaise société.** Parade : la société est affichée en permanence dans l'en-tête et dans la fenêtre de saisie ; la vue groupe est en lecture seule ; la contrepassation reste possible.
- **Vue groupe trompeuse.** Une balance combinée additionne aussi les opérations entre sociétés. Parade : elle est titrée « combinée, sans élimination », et le rapprochement réciproque (G-e) montre ce qui reste à éliminer.
- **Plans qui divergent.** Après la copie, une société peut créer des comptes que les autres n'ont pas. La vue groupe additionne par numéro de compte : un compte propre à une société y apparaît seul, ce qui reste juste.
- **Audit.** Le journal d'audit n'a pas de colonne « société ». Il faut ajouter la société dans le détail de chaque entrée, pour pouvoir filtrer.
- **Dette assumée.** Les habilitations vivent dans la Finance, pas dans le service des comptes. Si une autre plateforme a un jour besoin de droits par société, il faudra les y remonter.
- **ADR à écrire après la décision.** Le rattachement et les habilitations changent l'architecture et la sécurité : ce sera l'ADR-0025.

### 1.8 Recommandation
**Option C, en lots G-a à G-e, avec les sous-décisions G-1 à G-10, sous réserve de G-1.**

Le rattachement à Investally ne supprime pas la règle de base : une comptabilité par personne morale. Il ajoute ce que la direction attend d'un groupe : des droits sur tout le groupe, un paramétrage commun, une vue d'ensemble et le repérage des opérations entre sociétés. C'est ce qu'apporte l'option C, sans mélanger les livres.

La consolidation complète (option D) se branchera ensuite si l'expert-comptable la juge obligatoire.

**Si le RAF répond qu'Investudy n'a pas de personnalité juridique propre** (lecture (ii)), la recommandation devient l'**option B** : une seule comptabilité Investally et un axe analytique « activité ». L'analytique passe alors avant le rattachement.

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
   - **Paramétrage** : Société et exercices, Plan de comptes, Codes de taxe, Sociétés du groupe et habilitations.
4. **Vue groupe** (portée groupe seulement, entrée « Groupe Investally » de l'en-tête) : une carte par société rattachée, avec ses brouillons, ses pièces à valider et l'état de son dernier contrôle d'intégrité, puis le lien vers la balance combinée (lot G-d).
5. **À venir**, grisé comme dans le CRM : Tiers et facturation, Dépenses, Trésorerie. Les codes d'étape R2 à R5 et les numéros Dxxx ne sont pas affichés.
6. **Ce qui disparaît de l'accueil.** La liste brute des droits va dans « Mon compte ». La feuille de route R1 à R5 va dans la documentation.

### 2.5 Risques et dette de l'option C
- Le patron commun doit rester **générique**, sans écran métier dans `packages/ui` (règle testée par `pnpm arch`). Chaque plateforme fournit ses tuiles et ses compteurs.
- L'accueil doit rester **léger** malgré les coupures de réseau (FIN-SOC-10) : un seul appel pour les compteurs, et un accueil qui reste utilisable sans eux.
- **Dette assumée.** La RH et l'Administration gardent leur point d'entrée actuel jusqu'à leur préproduction. Le CRM garde son accueil propre jusqu'au lot CRM.
- **Design.** Le lot doit mettre à jour `docs/design/` : changelog, registre EXD (EXD-05 étendue aux plateformes séparées), captures. Il faut aussi une note de décision de design (DDR).

### 2.6 Recommandation
**Option C.** Elle donne une harmonie réelle, sans remuer maintenant ce qui est prêt pour la préproduction. La Finance passe en premier, avec le choix de la société et l'entrée « Groupe Investally » (lot G-c). La RH et l'Administration suivront dans un petit lot chacune.

---

## Décision attendue
Une réponse courte suffit, par exemple : « Partie 1 : C avec G-1 à G-10 ; partie 2 : C ; ordre recommandé ».

1. **Le groupe :** A, B, C ou D ? Et, si C, les sous-décisions G-1 à G-10 (« applique les recommandations » vaut pour toutes). G-1 reste à confirmer par le RAF : si Investudy n'a pas de personnalité juridique propre, l'option B s'applique.
2. **Accueils :** A, B, C ou D ?
3. **Ordre :** G-a, puis G-b, puis G-c avec l'accueil Finance, **avant** les modèles d'écritures, les compléments d'éditions et le tableau de bord ?
4. **Pour le RAF et l'expert-comptable :** nature juridique de chaque société rattachée, identité et paramétrage d'Investudy, comptes de liaison, obligation de consolider.

Après la décision : les décisions seront consignées dans `docs/QUESTIONS-ET-DECISIONS.md`, l'ADR-0025 sera écrit si l'option C est retenue en partie 1, puis le premier lot démarrera.

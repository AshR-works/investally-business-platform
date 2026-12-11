# Arbitrage — CPT-4 : administration séparée (comptes d'administration, validation à deux, superviseur, compte de secours)

*2026-12-10 · [plan du lot des comptes](LOT-COMPTES-IDENTITE-COMMUNE.md) §4 · décisions [D82 (5), D86 (IW-6, IW-7), D88, D92](../../QUESTIONS-ET-DECISIONS.md) · [arbitrage de l'administration et de la supervision](ARBITRAGE-ADMINISTRATION-ET-SUPERVISION-DES-PLATEFORMES.md) · méthode : [METHODE-D-ARBITRAGE](../../METHODE-D-ARBITRAGE.md).*

**État** : **décidé le 2026-12-10 ([D93](../../QUESTIONS-ET-DECISIONS.md))**, toutes les sous-décisions selon la recommandation ; livraison en deux PR (CPT-4a, CPT-4b).

## 1. Contexte
Les principes de CPT-4 sont **déjà décidés** et ne bougent pas :
- **D82 (5)** : fonctions d'administration séparées, compte de secours, supervision technique sans contenu des données (option C).
- **IW-6** : chaque administrateur des comptes a un **compte d'administration sans accès métier** et un **compte métier distinct** ; toute attribution de rôle est tracée et lisible par l'autre administrateur ; **validation à deux** pour un changement des droits d'un administrateur.
- **IW-7** : compte de secours sous enveloppe scellée au coffre, second facteur sur un appareil dédié, droits limités à l'administration des comptes, **alerte à chaque usage**, essai annuel ; détenteur et emplacement consignés **hors du dépôt**.

Le code laisse toutefois six choix ouverts pour la mise en œuvre. Faits vérifiés dans le code le 2026-12-10 :

| Fait | Source |
|---|---|
| Le rôle **Super administrateur** porte **126 droits**, dont **114 métier** : CRM 49, Investudy 33, RH 15, tableaux de bord 9, documents 6, plus 12 `iam` et 2 `audit`. Un administrateur entre donc aujourd'hui dans la RH avec tous les droits RH, ce qui est contraire à IW-6 | `packages/acces/src/roles.ts` |
| Le catalogue des rôles est **commun** à l'ancienne API (CRM) et au service des comptes : le service des comptes l'enregistre tel quel en base au démarrage. LC-6 laisse le CRM entier sur l'ancienne API jusqu'au lot CRM | `apps/comptes-api/.../seed-core.ts`, D88 |
| La **Direction** détient `audit.log.read` : elle entre dans l'Administration sans y trouver d'écran | D92, point 6 |
| Le service des comptes interdit déjà de retirer le dernier Super administrateur actif et de modifier ses propres rôles ; l'attribution de rôles exige un second facteur récent | `user-management.use-cases.ts` |
| Le journal d'audit du service des comptes ne contient que des actions sur les comptes et les sessions ; le journal RH reste dans l'API RH | CPT-1, CPT-2 |

**Grille commune**, avec les poids de la méthode, ajustés avant notation :

| Critère | Poids |
|---|---|
| Sécurité | 5 |
| Cohérence avec les décisions (IW-6, LC-6) | 4 |
| Réversibilité | 4 |
| Expérience des administrateurs | 3 |
| Coût et délai | 3 |
| Maintenance | 3 |

Maximum : 22 × 5 = **110**. Notes de 1 (défavorable) à 5 (favorable), modifiables.

---

## CPT4-1 — Comment un compte devient-il « d'administration, sans accès métier » ?
| Option | Principe |
|---|---|
| **A. Statu quo** | Le Super administrateur garde ses 126 droits, sur toutes les plateformes |
| **B. Nouveaux rôles d'administration, exclusifs** | Trois rôles ajoutés au catalogue commun : **Administrateur des comptes** (`iam.*`, `audit.*` seulement), **Superviseur** (lecture seule, CPT4-4) et **Secours** (administration des comptes, CPT4-5). Le service des comptes impose que ces rôles **ne se cumulent avec aucun rôle métier**. Le Super administrateur reste dans le catalogue pour l'ancienne API (CRM), mais n'est **plus attribuable** dans le service des comptes, et la commande de création d'administrateur crée un Administrateur des comptes |
| **C. Super administrateur amputé** | On retire ses droits métier au Super administrateur dans le catalogue commun |
| **D. Catalogue propre au service des comptes** | Le service des comptes enregistre un Super administrateur réduit à `iam` et `audit`, tandis que l'ancienne API garde l'ancien. Deux définitions sous le même code |

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 1 | 1 | 5 | 3 | 5 | 4 | **65** |
| B | 5 | 5 | 4 | 4 | 3 | 4 | **94** |
| C | 4 | 2 | 3 | 2 | 4 | 4 | **70** |
| D | 4 | 3 | 4 | 2 | 4 | 1 | **69** |

- **A** viole IW-6 : un compte d'administration volé ouvre toute la RH, demain toute la Finance.
- **C** prive le CRM de son seul administrateur métier (LC-6 : le CRM ne doit pas changer avant son lot). Elle casse aussi de nombreux tests du CRM.
- **D** donne deux sens au même code `SUPER_ADMIN` : source d'erreurs durable.
- **B, impacts** :
  - le catalogue passe de 11 à 14 rôles ;
  - la page Droits et les exports s'élargissent d'eux-mêmes ;
  - le test du CRM qui balaie toutes les combinaisons de rôles (1 024 aujourd'hui, 16 384 avec 14 rôles) devra être ramené aux rôles seuls et aux paires, comme dans l'Administration ;
  - les rôles métier de l'administrateur passent sur un second compte, invité normalement.
- **B, réversibilité** 🟢 : base jetable, aucune donnée réelle.

**Recommandation : B.** C'est la seule option qui respecte à la fois IW-6 et LC-6.

---

## CPT4-2 — Qu'est-ce qui passe par la validation à deux ?
| Option | Principe |
|---|---|
| **A. Statu quo** | Aucune validation à deux |
| **B. Rôles d'administration seulement** | Attribuer ou retirer un rôle d'administration à quiconque (inviter un administrateur compris) crée une **demande en attente**. Un **autre** administrateur l'approuve ou la refuse ; l'auteur ne peut pas approuver sa propre demande |
| **C. B + actions sensibles sur un compte d'administration** | B, plus la réinitialisation du second facteur, la réinitialisation du mot de passe et la **réactivation** d'un compte d'administration. La **désactivation** reste immédiate et sans second avis : couper vite un compte suspect doit rester possible seul |
| **D. Tout changement de rôle** | Même un rôle métier attend un second administrateur |

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 1 | 1 | 5 | 5 | 5 | 5 | **74** |
| B | 4 | 5 | 4 | 4 | 3 | 4 | **89** |
| C | 5 | 5 | 4 | 3 | 3 | 4 | **91** |
| D | 5 | 3 | 4 | 1 | 3 | 3 | **74** |

- La réinitialisation du second facteur ou du mot de passe d'un administrateur est le chemin classique de **prise de contrôle**. Ne pas la soumettre à deux laisserait la porte que B ferme.
- **D** ralentirait chaque arrivée d'un salarié sans gain réel : les rôles métier ne donnent aucun pouvoir sur les comptes.
- **Détails proposés pour C :**
  - une demande expire après **72 heures** ;
  - l'auteur peut l'annuler ;
  - l'approbation exige un second facteur récent ;
  - chaque étape (demande, approbation, refus, expiration, annulation) est auditée et visible des autres administrateurs ;
  - un écran « Demandes en attente » est ajouté à l'Administration.

**Recommandation : C.**

---

## CPT4-3 — Comment naissent le premier et le second administrateur ?
Avec la validation à deux, un administrateur seul ne peut créer personne d'autre ayant un rôle d'administration.

| Option | Principe |
|---|---|
| **A. En ligne de commande seulement** | Le premier et le second sont créés par `admin:create` sur le serveur (accès au serveur requis), comme le prévoit déjà la commande (« le premier, puis le second »). Ensuite, tout passe par les demandes |
| **B. Exception « administrateur seul »** | Tant qu'il n'y a qu'un administrateur actif, ses demandes s'appliquent sans second avis |

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 5 | 5 | 4 | 3 | 5 | 5 | **100** |
| B | 2 | 2 | 4 | 5 | 4 | 3 | **70** |

B rouvre la faille : il suffit de désactiver les autres administrateurs pour redevenir « seul ».

**Recommandation : A.** Règle complémentaire : la désactivation du **dernier** administrateur actif reste interdite, comme aujourd'hui.

---

## CPT4-4 — Que voit le superviseur ?
Le principe est décidé (D82 (5) ; arbitrage de la supervision, point 6 « liste à valider »). Il reste à fixer le contenu.

| Option | Principe |
|---|---|
| **A. Statu quo** | Pas de superviseur |
| **B. Connexions et sessions** | Rôle **Superviseur**, lecture seule, sans aucune action : sessions ouvertes de tous les comptes, par plateforme ; historique des connexions réussies et échouées ; refus d'accès ; état des services (comptes, RH). Il voit **qui, quand, d'où, sur quelle plateforme**, jamais une donnée métier |
| **C. B + journal d'audit du service des comptes** | B, plus la lecture du journal des actions sur les comptes (invitations, rôles, coupures, demandes à deux). Ce journal ne contient aucune donnée métier |
| **D. C + journaux des plateformes** | C, plus les journaux RH, puis Finance. Contraire à « sans contenu des données » tant qu'aucun masquage n'existe |

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 2 | 1 | 5 | 1 | 5 | 5 | **67** |
| B | 5 | 4 | 5 | 3 | 3 | 4 | **91** |
| C | 5 | 5 | 5 | 4 | 3 | 4 | **98** |
| D | 2 | 1 | 3 | 4 | 1 | 2 | **47** |

- **C** sert directement IW-6 (« toute attribution de rôle est tracée et lisible ») sans exposer de donnée métier.
- Les adresses IP et les appareils sont des données personnelles **techniques** : elles restent visibles, car c'est l'objet même de la supervision. **À valider par l'avis juridique (D11)** avant la production.

**Recommandation : C.** Les écrans Sessions, Connexions et Journal sont ajoutés à l'Administration, en lecture seule. Les administrateurs des comptes y ont aussi accès.

---

## CPT4-5 — Compte de secours : quelle alerte, et que peut-il faire ?
| Option | Principe |
|---|---|
| **A. Statu quo** | Pas de compte de secours distinct |
| **B. Alerte dans l'Administration seulement** | Rôle **Secours** : ses droits sont ceux de l'Administrateur des comptes, sans aucun accès métier. Chaque connexion crée une ligne d'audit et un **bandeau rouge** affiché à tous les administrateurs et au superviseur jusqu'à acquittement |
| **C. B + e-mail** | B, plus un **e-mail** immédiat à tous les administrateurs et superviseurs actifs à chaque connexion du compte de secours (fournisseur d'e-mails existant ; journal local en développement) |

Dans B et C, le compte de secours est soumis à la validation à deux **comme un autre administrateur** : il peut approuver la demande d'un autre, jamais la sienne. Sa connexion n'est jamais silencieuse, même si personne n'ouvre l'Administration.

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 1 | 1 | 5 | 3 | 5 | 5 | **68** |
| B | 3 | 3 | 5 | 4 | 4 | 4 | **83** |
| C | 5 | 5 | 5 | 4 | 3 | 4 | **98** |

- IW-7 dit « alerte à chaque usage » : un bandeau seul ne prévient personne si aucun administrateur ne se connecte.
- L'e-mail n'est **pas éprouvé en réel** : aucun envoi réel n'a encore été fait (D62, M365). En local, il apparaît dans le journal.

**Recommandation : C.** Procédure hors outil, à rédiger hors du dépôt : détenteur, coffre, rescellement, essai annuel (IW-7).

---

## CPT4-6 — Qui entre dans l'Administration ?
| Option | Principe |
|---|---|
| **A. Statu quo** | Tout compte qui a un droit `iam.*` ou `audit.*`. La Direction entre (`audit.log.read`) et ne voit rien |
| **B. Comptes d'administration seulement** | Seuls les rôles Administrateur des comptes, Superviseur et Secours ouvrent la plateforme Administration. Les autres comptes reçoivent la réponse neutre. La Direction garde son droit dans le CRM (ancienne API) |
| **C. Retirer `audit.log.read` à la Direction** | Dans le catalogue commun : elle le perd aussi dans le CRM |
| **D. Écran pour la Direction** | La Direction lit le journal d'audit dans l'Administration |

| Option | Sécurité 5 | Cohérence 4 | Réversibilité 4 | Expérience 3 | Coût 3 | Maintenance 3 | **Total /110** |
|---|---|---|---|---|---|---|---|
| A | 3 | 2 | 5 | 1 | 5 | 4 | **73** |
| B | 5 | 5 | 4 | 4 | 4 | 4 | **97** |
| C | 4 | 2 | 3 | 3 | 4 | 3 | **70** |
| D | 2 | 2 | 4 | 3 | 3 | 3 | **61** |

- **B** prolonge IW-6 dans l'autre sens : la plateforme Administration est réservée aux comptes d'administration, et une session métier n'y entre jamais.
- **C** change le CRM, contre LC-6.
- **D** fait entrer un compte métier dans l'Administration, contre l'esprit d'IW-6.

**Recommandation : B.** Si la Direction doit superviser, on lui crée un **second compte** Superviseur, comme le prévoit l'arbitrage de la supervision (deux comptes pour qui cumule).

---

## 2. Risques communs
| Risque | Probabilité | Impact | Parade |
|---|---|---|---|
| Blocage : un seul administrateur, la demande ne peut être approuvée | Moyenne | Moyen | CPT4-3 A : le second est créé sur le serveur ; compte de secours |
| Validation à deux contournée par un chemin oublié (invitation, réactivation, rôle ajouté à l'import) | Moyenne | Élevé | Tous les chemins passent par un seul cas d'usage. **Mutants** prévus au plan : contournement, auto-approbation, secours sans alerte, administrateur qui lit la RH |
| Les e-mails d'alerte ne partent pas en production | Moyenne | Moyen | Bandeau et audit en plus ; essai réel des e-mails avant la préproduction (D62) |
| Charge (risque R9) | Élevée | Moyen | CPT-4 découpé en deux PR : **CPT-4a** (rôles exclusifs, entrée réservée, validation à deux, amorçage), puis **CPT-4b** (superviseur, écrans de lecture, compte de secours et alertes) |

## 3. Dette induite (avec les recommandations)
- Le **Super administrateur** survit dans le catalogue pour l'ancienne API, jusqu'au lot CRM.
- Le test exhaustif des combinaisons de rôles du CRM est ramené aux rôles seuls et aux paires.
- L'avis juridique sur la visibilité des adresses IP par le superviseur est à obtenir (D11).

## 4. Synthèse des recommandations
| Sous-décision | Recommandation |
|---|---|
| CPT4-1 Compte d'administration | **B** : trois rôles d'administration exclusifs ; Super administrateur réservé au CRM |
| CPT4-2 Validation à deux | **C** : rôles d'administration, plus second facteur, mot de passe et réactivation d'un administrateur ; désactivation immédiate |
| CPT4-3 Amorçage | **A** : premier et second administrateurs en ligne de commande |
| CPT4-4 Superviseur | **C** : sessions, connexions, refus, état des services et journal du service des comptes |
| CPT4-5 Compte de secours | **C** : bandeau, audit et e-mail à chaque connexion |
| CPT4-6 Entrée dans l'Administration | **B** : comptes d'administration seulement |

## 5. Décision de la Direction produit
**2026-12-10, Direction produit** : CPT4-1 = **B**, CPT4-2 = **C**, CPT4-3 = **A**, CPT4-4 = **C**, CPT4-5 = **C**, CPT4-6 = **B** ; livraison en **deux PR** : CPT-4a (rôles d'administration exclusifs, entrée réservée, validation à deux, amorçage) puis CPT-4b (superviseur, écrans de lecture, compte de secours et alertes). Réserves : avis juridique sur la visibilité des adresses IP par le superviseur (D11) ; envoi réel des e-mails d'alerte à éprouver avant la préproduction (D62). Trace : [D93](../../QUESTIONS-ET-DECISIONS.md).

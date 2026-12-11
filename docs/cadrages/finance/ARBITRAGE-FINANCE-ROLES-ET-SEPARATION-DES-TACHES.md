# Arbitrage — Finance : rôles (FR0-2) et séparation des tâches (FR0-3)

*2026-12-11 · Lot R0, livrable 3. Méthode : [METHODE-D-ARBITRAGE](../../METHODE-D-ARBITRAGE.md). **Décidé le 2026-12-11 : FR0-2 B, FR0-3 C (D98).** Les notes sont des jugements de l'équipe technique, à contester. Les **valeurs** (qui cumule quoi, seuils, nombre de signatures) restent à confirmer par le RCCI (questions C1 à C3 de la [fiche de séance](FICHE-RCCI-REUNION-FINANCE-2026-12-07.md)) : cet arbitrage fixe le **mécanisme**.*

## 1. Contexte
- **Déjà décidé** : droits vérifiés côté serveur à chaque requête, par objet, refus par défaut (SECURITY) ; catalogue commun de rôles et de permissions (`@investally/acces`) ; attribution des rôles par l'Administration, avec validation à deux pour les rôles sensibles (D93) ; aucun compte ne réunit tous les droits (ADR-0021) ; second facteur obligatoire.
- **Exigences** : séparation des tâches **paramétrable**, appliquée par le serveur (FIN-CTL-01) ; contrôle compensatoire tracé faute d'effectif (FIN-CTL-02) ; signatures des paiements selon des seuils (FIN-CTL-03) ; RCCI et auditeur en lecture seule (FIN-CTL-04) ; délégations datées (FIN-CTL-08) ; nul n'approuve sa propre demande, la réception est faite par une autre personne que le valideur (F-B5, F-B6).
- **Existant** : le rôle `FINANCE` du catalogue sert au **CRM** (préparation de facturation, commissions) et n'ouvre pas la plateforme Finance. Aucune permission `finance.*` n'existe.
- **Contrainte réelle** : l'équipe financière est petite (une seule personne tient la finance selon le [cadrage](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) § 5). Une séparation stricte par personne sera souvent impossible.

## 2. FR0-2 — Quels rôles sur la plateforme Finance ?

### Options
| | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Statu quo : un rôle « Finance »** | Le rôle `FINANCE` reçoit tous les droits de la plateforme | Rien à concevoir | Toute personne Finance peut tout faire : contraire au contrôle interne ; mélange CRM et Finance | 🟢 |
| **B. Rôles par fonction** | Huit rôles propres à la plateforme, cumulables, issus des profils du RAF et du registre (tableau ci-dessous) | Lisible pour l'Administration et le RCCI ; revue des droits simple ; même mécanisme que la RH | Huit rôles à maintenir dans le catalogue | 🟢 |
| **C. Droits à la carte** | Chaque personne reçoit une liste de permissions, sans rôle | Souplesse totale | Illisible, revue des droits difficile ; contraire au catalogue par rôles ; erreurs d'attribution probables | 🟡 |

**Rôles proposés pour l'option B** (codes indicatifs ; tous avec second facteur ; entrée réservée à la plateforme Finance) :
| Rôle | Pour qui (à confirmer) | Peut |
|---|---|---|
| **Consultation** (`FIN_VIEWER`) | DG, DGA | Lire les états, le suivi budgétaire et les tableaux de bord |
| **Demandeur** (`FIN_REQUESTER`) | Collaborateurs autorisés à demander un achat | Créer et suivre ses propres demandes, réceptionner ce qu'il a demandé |
| **Approbateur** (`FIN_APPROVER`) | Responsables de service, DG | Approuver ou refuser les demandes, dans ses seuils et pour son service |
| **Saisie** (`FIN_CLERK`) | Assistant comptable | Saisir des brouillons de pièces et de factures, joindre les justificatifs |
| **Comptable** (`FIN_ACCOUNTANT`) | Comptable | Valider et contrepasser des pièces, lettrer, rapprocher, préparer les paiements, produire les éditions |
| **Responsable financier** (`FIN_MANAGER`) | RAF | Tout ce que fait le comptable, plus : paramétrage, budgets, clôture de période, verrouillage, contrôle de la chaîne |
| **Signataire** (`FIN_SIGNATORY`) | RAF, DG, DGA | Signer les paiements selon les seuils |
| **Contrôle** (`FIN_CONTROLLER`) | RCCI, auditeur externe, expert-comptable | Tout lire, y compris le journal d'audit ; exporter ; ne rien écrire |

### Grille (poids de la méthode, notes de 1 à 5, maximum 160)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Valeur métier | 5 | 2 | 5 | 3 |
| Risque (sécurité, juridique, délai) | 5 | 1 | 4 | 2 |
| Cohérence avec l'architecture et les décisions | 4 | 2 | 5 | 3 |
| Réversibilité | 4 | 3 | 4 | 3 |
| Coût et délai | 3 | 5 | 3 | 3 |
| Coût de maintenance | 3 | 4 | 4 | 2 |
| Expérience utilisateur | 4 | 3 | 4 | 2 |
| Accessibilité et sécurité | 4 | 1 | 5 | 3 |
| **Score pondéré** | | **78** | **138** | **84** |

### Recommandation FR0-2 : **B**
Des rôles par fonction, cumulables, donnent au RCCI une revue des droits lisible (« qui est Comptable, qui est Signataire ») et reprennent le mécanisme déjà éprouvé pour la RH. Le rôle `FINANCE` du CRM reste inchangé jusqu'à la séparation du CRM. Ce qui ferait changer d'avis : un RCCI qui préfère moins de rôles (fusion de Saisie et Comptable, par exemple) ; la fusion reste simple.

## 3. FR0-3 — Comment appliquer la séparation des tâches ?

Les rôles étant cumulables (une même personne peut être Comptable et Signataire), la séparation doit se vérifier **sur chaque objet** : qui a fait quoi sur cette pièce, cette demande, ce paiement.

### Options
| | Principe | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|---|
| **A. Par les rôles seulement** | Interdire qu'une personne cumule deux rôles incompatibles | Simple à vérifier | Impossible avec une petite équipe ; ne contrôle pas l'objet (le même comptable peut valider sa propre saisie) | 🟢 |
| **B. Règles fixes par objet** | Le serveur applique une liste fixe : nul ne valide sa propre saisie, n'approuve sa propre demande, ne réceptionne ce qu'il a approuvé, ne paie sur des coordonnées qu'il a modifiées, ne signe deux fois le même paiement | Sûr et testable | Rigide : si l'effectif ne le permet pas, l'activité est bloquée ; contraire à « paramétrable » (FIN-CTL-01) | 🟡 |
| **C. Socle fixe et matrice paramétrable** | Un **socle non désactivable** (nul n'approuve sa propre demande, nul ne signe deux fois, le Contrôle n'écrit jamais, nul ne valide un changement de coordonnées qu'il a proposé) et une **matrice** des autres paires incompatibles, réglée par le responsable financier avec le RCCI. Quand une paire est assouplie faute d'effectif, chaque cas est **signalé** et entre dans une **revue périodique visée** (contrôle compensatoire) | Respecte FIN-CTL-01 et FIN-CTL-02 ; s'adapte à l'effectif sans perdre la trace ; le socle protège des erreurs de réglage | Plus de travail (écran de matrice, file de revue) ; chaque changement de la matrice doit être audité | 🟡 |

### Grille (maximum 160)
| Critère | Poids | A | B | C |
|---|---|---|---|---|
| Valeur métier | 5 | 2 | 4 | 5 |
| Risque | 5 | 2 | 4 | 4 |
| Cohérence avec l'architecture et les décisions | 4 | 2 | 3 | 5 |
| Réversibilité | 4 | 3 | 3 | 4 |
| Coût et délai | 3 | 4 | 4 | 3 |
| Coût de maintenance | 3 | 4 | 4 | 3 |
| Expérience utilisateur | 4 | 2 | 4 | 4 |
| Accessibilité et sécurité | 4 | 2 | 4 | 5 |
| **Score pondéré** | | **80** | **120** | **135** |

### Risques
| Risque | Option | Probabilité | Impact | Parade |
|---|---|---|---|---|
| Matrice trop assouplie | C | Moyenne | Fraude ou erreur non détectée | Socle non désactivable ; tout assouplissement signalé et revu ; changement de matrice audité et visible du RCCI |
| Activité bloquée faute de deuxième personne | B | Forte | Paiements en retard | Aucune dans B |
| Revue compensatoire non faite | C | Moyenne | Contrôle de façade | Alerte au RCCI quand une revue est en retard |

### Dette induite
- **B** : un passage ultérieur à une matrice paramétrable, avec reprise des règles.
- **C** : l'écran de matrice et la file de revue sont à construire en R3 (dépenses et contrôle interne). En R1 et R2, la seule paire utile, « saisir et valider la même pièce », est appliquée avec sa valeur par défaut (interdite) tant que l'écran n'existe pas.

### Recommandation FR0-3 : **C**
Elle répond telle quelle aux exigences du registre (paramétrable, appliquée par le serveur, contrôle compensatoire tracé) et tient compte de la petite taille de l'équipe sans renoncer à la trace. Ce qui ferait changer d'avis : un RCCI qui veut une liste fixe sans assouplissement possible (option B).

## 4. Décision
**2026-12-11, Direction produit : « FR0-2 B, FR0-3 C »** (D98), selon les recommandations. Les valeurs (personnes, seuils, paires assouplies) seront fixées avec le RCCI avant R3.

## 5. Application à l'effectif actuel (proposition du 2026-12-11, à soumettre au RCCI)
L'équipe financière compte aujourd'hui un RAF et un RCCI. La matrice de FR0-3 est réglée comme suit ; les seuils (approbation, double signature, petite caisse) restent à fixer avec le RAF et le RCCI.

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

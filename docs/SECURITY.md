# Sécurité — CRM Investally

> Statut : conception Sprint 2 ; **S3.1 a implémenté** §2.1 (mots de passe), §2.2 (jetons), §2.4 (force brute) et §3 (sessions, score de risque) ; **S3.3 a implémenté** §4 (autorisation, voir §4.1) et l'invitation par lien (ferme la dette D13) ; **S3.2 a implémenté** §2.3 (MFA TOTP, codes de secours, step-up, anti-rejeu) et §2.6 (port e-mail, adaptateur Microsoft Graph testé contre un faux serveur uniquement) ; reste : OTP par e-mail (écarté pour l'instant), autorisation (S3.3), exploitation (S7). **Décisions produit du 2026-10-20 intégrées** : MFA obligatoire pour tous, SuperAdmin à accès complet, durées de session confirmées, e-mail via Microsoft 365, audit conservé 10 ans. Les valeurs encore marquées (H) restent des hypothèses à confirmer avec le RSSI.
> Périmètre : le produit CRM. L'ERP aura son propre document ; l'authentification est conçue pour être réutilisable (SSO) — ADR-0005.

## 1. Principes
1. **Moindre privilège** : aucun droit par défaut, tout accès passe par une permission explicite (voir `RBAC.md`).
2. **Défense en profondeur** : validation d'entrée → autorisation → règle de domaine → contrainte SQL.
3. **Tout est traçable** : action sensible = ligne d'audit (ADR-0004) dans la même transaction.
4. **Échec sûr** : en cas de doute (token invalide, session inconnue, erreur d'autorisation), on refuse.
5. **Pas de secret dans le code, les logs, les URL ni les journaux d'audit.**
6. **L'API n'est pas propriétaire de sa base** (D220) : elle se connecte avec un rôle d'exécution sans attribut privilégié, qui lit et écrit des lignes sans pouvoir désactiver un déclencheur ni vider une table ; les migrations gardent le propriétaire. Gabarits par plateformes seulement ; la V1 d'un bloc reste à aligner (dette D222).

## 2. Authentification

### 2.1 Mots de passe
| Règle | Valeur | Justification |
|---|---|---|
| Algorithme | **argon2id** (m ≥ 19 MiB, t ≥ 2, p = 1 — minimum OWASP) | Résiste au GPU ; paramètres relevés tant que la latence de connexion reste < 500 ms |
| Longueur | ≥ 12 caractères, plafond 128 | NIST SP 800-63B : la longueur prime sur la complexité |
| Composition | Pas de règle « 1 majuscule 1 symbole » | Produit des mots de passe prévisibles |
| Mots de passe courants/compromis | Refus si dans une liste locale (top 10 000) | Mitigation du credential stuffing |
| Dérivés de l'identité | Refus si contient l'e-mail ou le nom | |
| Réutilisation | Refus des 5 derniers (table `password_history`) | |
| Expiration périodique | **Non** (changement sur suspicion de compromission) | NIST 800-63B : la rotation forcée dégrade la qualité |
| Comparaison | Temps constant ; message d'erreur unique « Identifiants invalides » | Pas d'énumération de comptes |

### 2.2 Jetons
- **Access token** : JWT **ES256** (asymétrique), durée **15 min**, `kid` pour la rotation des clés. Asymétrique pour que l'ERP puisse **valider** les jetons sans connaître le secret de signature (prépare le SSO). Claims : `sub` (UUID utilisateur), `sid` (UUID session), `amr` (méthodes d'authentification, ex. `pwd`, `otp`), `iat`, `exp`, `iss`, `aud`. **Aucune permission dans le jeton** : elles sont résolues côté serveur (cache court) pour que la révocation soit immédiate.
- **Refresh token** : valeur opaque aléatoire de 256 bits, **stockée hachée** (SHA-256) ; **rotation à chaque usage** avec détection de réutilisation : un jeton déjà utilisé présenté de nouveau révoque toute la famille et la session (vol probable) et déclenche une alerte.
  - Inactivité maximale **8 h**, durée absolue **7 jours** ; **12 h absolues** pour les rôles privilégiés (SuperAdmin, Direction, Finance). *Valeurs confirmées le 2026-10-20 ; configurables par environnement.*
- **Stockage côté navigateur** : refresh token en cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` ; access token **en mémoire uniquement** (jamais `localStorage`). Même origine grâce au proxy Next.js : pas de CORS ouvert.
- **Clés de signature** : hors dépôt (variable d'environnement / coffre), rotation planifiée (tous les 90 jours) ; l'ancienne clé reste valide pour la vérification le temps de la durée de vie d'un access token.

### 2.3 MFA et OTP
| Élément | Décision |
|---|---|
| Facteur principal | **TOTP** RFC 6238 (application d'authentification), 6 chiffres, fenêtre ±1 pas |
| Obligatoire pour | **Tous les rôles** (décision produit du 2026-10-20). Première connexion : enrôlement TOTP obligatoire avant tout accès. L'indicateur `mfaRequired` de chaque rôle permet d'assouplir si besoin |
| Secret TOTP | Chiffré au repos (AES-256-GCM, clé hors base) ; jamais loggé |
| Codes de secours | 10 codes à usage unique, hachés, régénérables |
| OTP e-mail | Réservé à la **récupération** et à la validation d'action sensible ; 6 chiffres, validité 10 min, 3 essais, haché |
| SMS | **Non retenu** comme facteur d'authentification (SIM swap) ; éventuel canal de notification seulement |
| Step-up | Action à risque (export massif, changement de rôle, suppression) ⇒ ré-authentification MFA récente (< 10 min) |

### 2.4 Protection contre la force brute
- **Par compte** : 5 échecs consécutifs ⇒ verrouillage progressif (1, 5, 15, 60 min), **jamais définitif** (un verrou permanent permet de bloquer volontairement un compte). Déverrouillage par un administrateur ou par réinitialisation.
- **Par IP et par couple IP+e-mail** : limitation de débit — connexion **5 tentatives/min**, API générale **100 req/min/IP** (valeurs de départ, H), réponse 429 avec `Retry-After`.
- Mêmes temps de réponse que le compte existe ou non (hachage factice si compte inconnu).
- Toutes les tentatives échouées et réussies sont journalisées (table `login_attempts` + audit `LOGIN`).

### 2.5 Compte SuperAdmin (accès complet)
> **D93 (CPT-4a)** : ce compte n'existe plus que dans le CRM actuel (`apps/api`). Le service des comptes ne l'attribue plus ; l'administration des comptes passe au rôle exclusif **Administrateur des comptes** et à la validation à deux (§ 3.3).

Décision produit : le SuperAdmin accède à tout le CRM (administration, métier, audit). Un compte qui voit tout est la cible n°1 ; les mesures compensatoires suivantes sont **obligatoires** :
- MFA obligatoire et **step-up** (MFA < 10 min) pour attribuer un rôle, réinitialiser un MFA, exporter massivement ou supprimer.
- **Interdiction de modifier ses propres rôles** (un second SuperAdmin doit le faire) ; au moins **deux** comptes SuperAdmin nominatifs pour la continuité, **aucun compte partagé**.
- Session absolue **12 h**, niveau de risque ≥ `HIGH` ⇒ nouvelle authentification.
- Toutes ses actions sont auditées ; les **actions sensibles du SuperAdmin** (attribution de rôle, export, accès au journal d'audit) déclenchent une notification à la Direction (S7).
- Revue trimestrielle de la liste des SuperAdmin et de leurs actions.
- Le « bris de glace » n'est plus nécessaire (accès permanent), mais l'accès direct à la base reste réservé à l'exploitation et séparé de l'application.

### 2.6 Envoi d'e-mails (Microsoft 365)
Invitations de compte, réinitialisation de mot de passe, codes de récupération. Décision : **Microsoft 365**.
- Interface `EmailSender` (port de l'Application) ; adaptateur `Microsoft365EmailSender` dans l'Infrastructure. En développement et en test : adaptateur qui écrit dans un journal, **jamais d'envoi réel**.
- Mode d'envoi retenu : **API Microsoft Graph** (`sendMail`) avec une **application enregistrée** dans votre Entra ID (identifiants applicatifs, boîte d'envoi dédiée, permission limitée à l'envoi). Raison : Microsoft retire progressivement l'authentification basique de SMTP ; à confirmer avec l'administrateur Microsoft 365 (disponibilité d'une boîte technique, politique d'accès conditionnel).
- Liens à usage unique, durée courte (invitation 48 h, réinitialisation 30 min), jamais de mot de passe dans un e-mail.
- Configuration SPF, DKIM et DMARC du domaine d'envoi (côté administrateur DNS).
- **Informations à fournir plus tard** : identifiant du locataire, identifiant et secret de l'application, adresse d'expédition. Ces secrets ne sont jamais committés (variables d'environnement / coffre).

### 2.7 Mot de passe oublié (S3.5)
Deux déclencheurs, **un seul mécanisme** de lien (même table que l'invitation, champ `purpose = PASSWORD_RESET` : un lien d'invitation ne réinitialise jamais un mot de passe, et inversement).

| Point | Mesure |
|---|---|
| Demande libre-service (`POST /auth/password-reset/request`, publique) | Réponse **identique** (202 et même texte) que l'adresse existe, soit inconnue, mal formée, désactivée ou en attente ; le traitement se poursuit **après** la réponse (ni le contenu ni le temps de réponse ne trahissent l'existence d'un compte) |
| Limitation | 3 demandes / minute par couple IP + adresse (429 ensuite) ; **3 liens / heure / compte** quelle que soit l'IP (les suivants sont refusés en silence et audités `THROTTLED`) ; verrou de ligne : deux demandes simultanées ne dépassent pas le plafond |
| Lien | Jeton 256 bits, **empreinte SHA-256 seule** en base, **fragment d'URL** (`#token=`), **60 minutes** en libre-service, **48 h** si déclenché par un administrateur, **usage unique** (consommation atomique), un nouveau lien **révoque** les précédents |
| Compte éligible | Actif (ou verrouillé) **avec** mot de passe ; jamais un compte en attente (→ renvoyer l'invitation) ni désactivé |
| Nouveau mot de passe | Même politique que partout (12 caractères, pas d'identité, liste de mots de passe courants) **et** refus des 5 derniers ; un mot de passe refusé **ne consomme pas** le lien |
| Effet | Mot de passe changé, **toutes les sessions et tous les jetons coupés**, autres liens révoqués, verrouillage levé ; **le MFA est conservé** : le lien ne donne **aucun accès** (la connexion exige toujours le second facteur) |
| Prévention de l'usurpation | Un **e-mail de confirmation** (date, adresse IP) prévient le titulaire après chaque changement |
| Déclenchement par un administrateur | Permission `iam.user.reset_password` (SuperAdmin), **MFA récent exigé**, **jamais pour soi-même** |
| Traçabilité | Action d'audit dédiée `PASSWORD_RESET` : demande (issue `ISSUED`, `UNKNOWN`, `INELIGIBLE`, `THROTTLED`, `EMAIL_FAILED`), émission par un administrateur, usage (`password_reset_completed`), refus de lien (`ACCESS_DENIED`, motif interne) ; adresse IP et appareil de chaque appel ; **jamais** le jeton, le mot de passe ni une adresse saisie qui ne correspond à aucun compte |
| Risques résiduels | (1) Quelqu'un qui **contrôle la boîte e-mail** de la victime peut changer son mot de passe et couper ses sessions, mais **ne peut pas se connecter sans le second facteur** ; la victime est prévenue par l'e-mail de confirmation. (2) Quelqu'un qui redemande des liens pour une adresse connue peut **invalider le lien légitime** de la victime (3 fois par heure au plus) : nuisance acceptée et tracée (D25). (3) Si le **téléphone est aussi perdu**, un administrateur doit en plus réinitialiser le MFA (D14) |

### 2.8 Historique des connexions et révocation des autres sessions (H2b)
| Point | Mesure |
|---|---|
| Historique (`GET /auth/sessions/history`) | **Toujours le sien** : l'identité vient du jeton, aucun identifiant n'est accepté dans la requête (`userId` → 400) ; 90 jours ; pagination bornée (≤ 100, curseur) ; `no-store` |
| Source | Le journal d'audit (ajout seul), lu par un port d'**API publique du module Audit** (`AUDIT_READER`, lecture seule) : aucune table de plus, aucune donnée dupliquée |
| Minimisation | Réussite ou échec **et étape** seulement (mot de passe / second facteur) ; **jamais** le motif précis (compte inconnu, verrouillé, inactif), ni identifiant de session, ni valeurs d'audit, ni localisation ; pas de tentative sur adresse inconnue |
| Données personnelles | Adresse IP et appareil visibles par leur seul titulaire ; **avis juridique à obtenir** (Étape 0) ; pas de vue administrateur |
| Révocation des autres sessions (`POST /auth/sessions/revoke-others`) | Cible = l'appelant (jamais lue dans la requête) ; **MFA récent exigé** ; la permission est vérifiée avant le step-up ; sessions et jetons de rafraîchissement révoqués dans une transaction ; **audité** (`SESSION_REVOKE`, nombre) ; la session courante est conservée |
| Preuves | Tests unitaires et d'intégration, matrice rôle × route, 4 mutants tués (voir `SPRINT-H2B-RECETTE.md`) |

## 3. Sessions
Une ligne `UserSession` par connexion : IP, appareil, navigateur, système, dates de connexion/déconnexion/dernière activité/expiration, **niveau de risque**, état MFA, motif de révocation.

**Niveau de risque** (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) calculé à la connexion et à chaque renouvellement :
| Signal | Poids |
|---|---|
| Nouvel appareil / navigateur jamais vu pour ce compte | +1 |
| Nouvelle plage IP jamais vue | +1 |
| Échecs de connexion récents avant ce succès | +1 à +2 |
| Connexion hors horaires habituels (H) | +1 |
| Rôle privilégié | +1 |
| Réutilisation de refresh token détectée | CRITICAL immédiat |
Seuils : 0–1 `LOW` · 2 `MEDIUM` · 3 `HIGH` (step-up MFA exigé) · ≥ 4 ou réutilisation `CRITICAL` (session révoquée, alerte sécurité).

Contrôles : liste des sessions actives consultable et révocable par l'utilisateur ; **révocation globale** par un administrateur (« kill switch » d'incident) ; toute révocation est auditée.

### 3.1 Service des comptes : une session par plateforme (CPT-1, D82, D88, IW-3, IW-4)
Dans `apps/comptes-api` (service des comptes), chaque session appartient à **une plateforme** (`RH`, `FINANCE`, `CRM`, `ASSETS`, `ADMINISTRATION`) :
- **Plateforme déduite de l'origine** du navigateur (`Origin`, table `PLATFORM_ORIGINS`, https obligatoire en production). Origine absente ou inconnue sur la connexion et le rafraîchissement : **403**.
- **Entrée** : un compte n'entre que sur une plateforme où il détient au moins un droit propre (les droits transverses `iam.session.*` ne suffisent pas). Sinon, la réponse est **identique à un mauvais mot de passe** ; le compteur d'échecs n'augmente pas ; la tentative est journalisée (`PLATFORM_NOT_GRANTED`).
- **Jeton d'accès** : émetteur `investally-comptes`, audience `investally:<plateforme>`, claim `droits` = permissions de cette plateforme et permissions transverses, avec leur portée (LC-2). Un jeton n'est accepté que pour une session de **sa** plateforme ; un jeton à plusieurs audiences ou aux droits mal formés est refusé.
- **Cookie de rafraîchissement par plateforme** : `inv_session_<plateforme>` (HttpOnly, SameSite=Strict, chemin `/api/v1/auth`). Présenté depuis une autre plateforme, il est refusé ; à chaque rafraîchissement, les droits sont relus, et une session dont le compte a perdu l'accès à sa plateforme est révoquée.
- **Routes d'administration** (`/admin/*`) : jeton de la plateforme Administration exigé, même pour une permission transverse ; tout refus de plateforme est audité (`ACCESS_DENIED`).
- **Inactivité** : 3 h, et 1 h sur la Finance (IW-3) ; durées absolues inchangées (7 jours, 12 h pour les rôles privilégiés).
- **Révocation** par un administrateur : toutes les plateformes ou une seule (`{ "plateforme": "RH" }`), auditée (`all_sessions_revoked` ou `platform_sessions_revoked`) (IW-4). Effet sur les autres plateformes : en une minute au plus, la durée du cache de l'état de session (LC-1).
- **Interface interne** (`/interne/v1`, hors du préfixe `/api` que relaie l'aiguilleur) : état d'une session et lecture des comptes (nom, e-mail, statut), pour les autres services. Accès par **jeton de service** dont seule l'empreinte SHA-256 est configurée (`SERVICE_TOKENS`). Une requête portant `X-Forwarded-For` ou `X-Forwarded-Host` (donc relayée par l'aiguilleur) reçoit 404. Réponses `Cache-Control: no-store`.

### 3.3 Administration séparée et validation à deux (CPT-4a, D93)
Dans le service des comptes :
- **Rôle exclusif** : `ACCOUNTS_ADMIN` (Administrateur des comptes) porte `iam.*` et `audit.*` en portée Tous, aucun droit métier, et ne se cumule avec aucun autre rôle (invitation, attribution, création en ligne de commande : 400). `SUPER_ADMIN` n'est plus attribuable. Le premier et le second administrateur sont créés en ligne de commande (`admin:create`).
- **Entrée réservée** : seul un compte portant un rôle d'administration entre dans l'Administration, même si d'autres rôles lui donnaient des droits `iam.*` ou `audit.*` ; un administrateur n'entre dans aucune autre plateforme. Réponse identique à un mauvais mot de passe, refus journalisé (`PLATFORM_NOT_GRANTED`).
- **Validation à deux** : attribuer ou retirer un rôle d'administration, inviter un administrateur, réinitialiser le second facteur ou le mot de passe d'un administrateur, ou réactiver un administrateur crée une **demande** (table `iam.admin_requests`, réponse **202**) au lieu d'appliquer l'opération. Un **second** administrateur l'approuve avec un MFA récent (step-up) ; il doit détenir la permission de l'opération ; ni l'auteur (règle du domaine **et** contrainte `CHECK` en base) ni la personne visée ne peuvent approuver. L'approbation rejoue l'opération dans **la même transaction** que le passage de la demande à « approuvée » : si l'opération échoue, rien n'est appliqué et la demande reste en attente. Les e-mails partent après validation de la transaction. Une demande expire au bout de **72 h** ; une seule demande en attente par opération et par compte (index unique partiel). Dépôt, approbation, refus et annulation sont audités (`AdminRequest`), et l'opération appliquée porte l'identifiant de la demande.
- **Désactivation immédiate** (pour couper vite un compte compromis) ; le dernier administrateur des comptes actif ne peut être ni désactivé ni privé de son rôle (verrou en base).
- **Supervision et compte de secours** : voir §3.4 (CPT-4b).

### 3.4 Supervision et compte de secours (CPT-4b, D93)
- **Superviseur** (`SUPERVISOR`) : lecture seule. Cinq écrans dans l'Administration : sessions ouvertes de tous les comptes (toutes plateformes), connexions réussies et échouées, refus d'accès, journal des actions sur les comptes, état des services. Qui, quand, d'où, sur quelle plateforme : **jamais une donnée métier** (le service des comptes n'en détient pas). Aucune action : il ne coupe que ses propres sessions. Les administrateurs des comptes lisent les mêmes écrans. Routes `/api/v1/admin/supervision/*` : portée **Tous** exigée et session **Administration** imposée (les droits `iam.session.*` étant transverses), réponses `no-store`, colonnes sélectionnées une à une (aucun hachage, secret ni jeton). Journal borné à **90 jours**, pages de 100 lignes au plus. Les adresses IP et appareils visibles par le superviseur sont des données personnelles techniques : **avis juridique à obtenir** avant la production (D11).
- **État des services** : le service des comptes vérifie sa base et les sondes `health/ready` déclarées dans `SERVICE_HEALTH_URLS` (réseau interne ; délai de 2 s ; seul le code HTTP compte, le corps n'est ni lu ni renvoyé, aucune redirection suivie).
- **Compte de secours** (`EMERGENCY_ADMIN`, IW-7) : droits de l'administrateur des comptes ; créé **seulement** sur le serveur (`admin:create --role=secours`), refusé par l'API (400). **Chaque connexion** (mot de passe vérifié, session ouverte) crée, dans la **même transaction**, une alerte (`iam.emergency_alerts`) et une ligne d'audit ; un e-mail part ensuite, **après** la transaction, à chaque compte d'administration actif (administrateurs, superviseurs) ; le bilan d'envoi est audité ; un échec d'envoi ne bloque pas la connexion et le bandeau reste. Le bandeau rouge s'affiche à tous les administrateurs et superviseurs jusqu'à **acquittement** par un administrateur des comptes (`iam.user.update`, portée Tous), jamais par le compte de secours lui-même (règle du domaine **et** contrainte `CHECK` en base) ; acquittement audité, une seule fois. Il est soumis à la validation à deux comme un autre administrateur. Détenteur, emplacement de l'enveloppe et essai annuel : consignés **hors du dépôt**.
- **Un compte d'administration porte un seul rôle** : administrateur, superviseur ou secours. L'invariant « au moins un administrateur actif » compte l'administrateur des comptes et le compte de secours, pas le superviseur.

### 3.2 API RH séparée : aucun secret d'identité (CPT-2, D88 LC-1 à LC-4)
`apps/rh-api` ne connaît ni mot de passe, ni second facteur, ni clé privée, ni cookie :
- **Jeton** : vérifié avec la clé **publique** du service des comptes (ES256 seul), émetteur `investally-comptes`, audience **unique** `investally:rh`, échéance (tolérance 5 s). Un jeton d'une autre plateforme, d'une autre clé, expiré ou aux droits mal formés : **401** avec `WWW-Authenticate: Bearer error="invalid_token"`. Les droits hors RH qu'il porterait sont ignorés. Second facteur exigé (`amr` contient `otp`), sinon 403 `MFA_REQUIRED`.
- **Session** : active, du même compte, ouverte sur la RH, selon l'interface interne du service des comptes ; réponse **mémorisée 60 s** (positive ou négative) : une révocation ou une désactivation agit en une minute au plus.
- **Panne du service des comptes** (LC-1 = C) : une session jamais vue est acceptée sur la seule signature du jeton (15 min au plus) ; une session vue inactive reste refusée ; lier un compte répond 503 plutôt que « introuvable ».
- **Configuration** : refus de démarrer si `JWT_PRIVATE_KEY_PEM` est fournie ; en production, clé publique, origine https, adresse et jeton de service obligatoires. Le jeton de service de la RH (32 à 512 caractères) n'est connu du service des comptes que par son empreinte.
- **Droits** : ceux du jeton ; portée « Équipe » = organigramme RH (LC-3) ; refus audités `ACCESS_DENIED` dans le journal de la RH.

## 4. Autorisation
Voir `RBAC.md` : contrôle **à chaque requête** côté serveur (jamais seulement dans l'interface), vérification du **rôle**, de la **permission**, puis de la **portée** (propre / équipe / tout) sur l'objet concerné (prévention de l'IDOR). Refus par défaut. Les contrôles se font dans la couche Application (use case), les Guards de Presentation ne font que l'authentification et l'extraction de l'identité.

### 4.1 Mise en œuvre (S3.3)
- **Décorateur `@Protected('permission', { stepUp?, minScope? })`** sur toute route métier ou d'administration : identité (jeton valide, session active) → **MFA vérifié** → **permission** → (optionnel) **MFA récent**. La permission est vérifiée **avant** le step-up. Une garde sans permission déclarée refuse. Un test parcourt **toutes** les routes montées et échoue si l'une est ouverte par oubli ou cite une permission absente du catalogue.
- **Droits lus en base à chaque requête**, jamais dans le jeton : un changement de rôle ou une désactivation agit immédiatement, y compris sur un jeton déjà émis.
- **Portée appliquée objet par objet** : liste filtrée selon Propre / Équipe (subordonnés **directs**) / Tous ; un objet hors portée est **introuvable (404)**, indiscernable d'un identifiant inexistant (OWASP A01, IDOR) ; un objet sans propriétaire n'est visible que de la portée Tous.
- **Contrat anti-IDOR testé** (`apps/api/test/idor-contract*.spec.ts`, registre `test/support/idor-registry.ts`) : toute route à paramètre de chemin ou recevant un identifiant d'objet en requête doit être **classée** (`objet`, `admin`, `portee-tous`), sinon la CI échoue. Les routes `objet` ont chacune une sonde : un acteur qui a la permission mais pas la portée reçoit **le même statut et le même corps** que pour un objet inexistant, rien n'est écrit, et le propriétaire, lui, réussit. Les routes `admin` n'exigent que des permissions `iam.user.*` détenues par le seul Super administrateur ; les routes `portee-tous` exigent `minScope: 'ALL'` dès la garde.
- **`minScope`** : une route qui agit sur *n'importe quel* utilisateur exige la portée **Tous** dès la garde (détenir la permission pour soi-même ne suffit pas).
- **Refus audités** (`ACCESS_DENIED`) avec la permission demandée ; le propriétaire d'un objet vient de l'identité, jamais du corps de la requête.
- **Invitation** : compte créé *sans mot de passe*, lien à usage unique de 48 h, jeton 256 bits haché, transmis dans le **fragment d'URL** ; l'utilisateur choisit son mot de passe, puis enrôle son MFA. **Aucun mot de passe connu d'un tiers n'existe avant l'activation.** Inviter avec des rôles exige le droit d'attribuer des rôles et un MFA récent.
- **Garde-fous d'administration** : pas d'auto-attribution de rôle, pas d'auto-désactivation, pas d'auto-réinitialisation du MFA, **au moins un SuperAdmin actif en permanence** (verrou de ligne : deux administrateurs agissant en même temps ne peuvent pas retirer les deux derniers), pas de cycle hiérarchique.
- **Défense CSRF globale** : toute requête qui *modifie* avec une origine non autorisée est refusée, sur toutes les routes (garde globale), en plus de `SameSite=Strict`.

### 4.2 Interface web (S3.4)
- **Jeton d'accès uniquement en mémoire JavaScript** (jamais `localStorage`, `sessionStorage` ni URL) ; le jeton de rafraîchissement est dans le cookie `HttpOnly` que le script ne voit jamais. Un rechargement de page redonne un jeton par le cookie.
- **Rafraîchissement automatique seulement si le jeton est en cause** : l'API répond `401` avec `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750). Un `401` d'un autre type (mauvais code MFA, mauvais mot de passe) n'est **jamais rejoué** : une tentative rejouée serait comptée deux fois contre le verrouillage (défaut trouvé en recette réelle, corrigé et testé).
- **Menus et boutons conditionnés aux droits** (`/auth/me/profile`) : confort uniquement ; **le serveur re-contrôle chaque requête**. Les pages d'administration affichent « Accès refusé » sans droit.
- **Lien d'invitation** : jeton lu dans le fragment `#`, **effacé de la barre d'adresse et de l'historique** dès la lecture, gardé en mémoire seulement ; `Referrer-Policy: no-referrer`.
- **QR code généré dans le navigateur** (bibliothèque `qrcode` 1.5.4, épinglée) : le secret TOTP n'est transmis à aucun service tiers.
- **Codes de secours** : affichés une seule fois, case « conservés » obligatoire, avertissement du navigateur avant de quitter la page.
- **Codes de secours (S3.7)** : régénération précédée d'une **confirmation explicite** (focus sur Annuler) puis du MFA récent ; affichage **limité à l'écran de génération**, copie, fichier texte et impression sans nom ni e-mail, **garde de sortie** (fermeture, rechargement, liens internes) tant que « J'ai conservé ces codes » n'est pas coché, codes **uniquement en mémoire** de la page. Limites : D47, D48.
- **Actions sensibles** : si l'API répond `MFA_STEP_UP_REQUIRED`, une fenêtre demande un code frais puis l'action est rejouée une seule fois ; plusieurs actions simultanées ne posent qu'**une** question.
- **En-têtes** : CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` (caméra, micro, géolocalisation, paiement, USB interdits), `Cross-Origin-Opener-Policy: same-origin`. L'API n'est jamais appelée depuis un autre site : le navigateur parle à Next.js, qui relaie `/api` vers l'API locale (même origine, pas de CORS).

## 5. Audit et traçabilité (synthèse ADR-0004)
- `AuditLog` : id, userId, sessionId, module, entityType, entityId, action, oldValue, newValue, ipAddress, device, createdAt. Append-only (déclencheur SQL ; rôle applicatif sans `UPDATE/DELETE` en production, voir §10), **partitionné par mois**.
- **Champs masqués** dans `oldValue/newValue` : `passwordHash`, secrets MFA, jetons, codes OTP, numéros de pièce d'identité complets. Liste centralisée, testée.
- Événements à auditer obligatoirement : connexion/déconnexion/échec, changement de mot de passe ou de MFA, création/modification/suppression d'utilisateur ou de rôle, toute modification de donnée métier, **consultation, téléchargement, export** de document, export de données, révocation de session, accès refusé (403) sur une ressource sensible.
- **Traçabilité documentaire** : pour chaque document, l'historique complet (création, consultation, modification, téléchargement, export, suppression) se lit dans `AuditLog` (`entityType = 'Document'`) ; les versions de fichier sont conservées avec empreinte SHA-256. Source unique de vérité, pas de second journal.
- Lecture du journal réservée (`audit.log.read`) ; aucune permission d'écriture/suppression n'existe dans le catalogue.

## 6. Menaces OWASP Top 10 (2021) → mesures
| # | Risque | Mesures |
|---|---|---|
| A01 | Contrôle d'accès défaillant | RBAC avec portée, refus par défaut, vérification serveur par objet, tests d'autorisation par rôle (S3) |
| A02 | Défaillances cryptographiques | argon2id, TLS 1.2+ partout, HSTS, secrets chiffrés au repos (AES-256-GCM), aucune donnée sensible en clair dans les logs |
| A03 | Injection | Prisma (requêtes paramétrées), `$queryRaw` en *tagged template* uniquement, validation stricte des DTO (`whitelist`, `forbidNonWhitelisted`), aucun SQL concaténé (règle de revue) |
| A04 | Conception non sécurisée | Ce document, revue d'architecture, ADR, tests d'architecture automatiques |
| A05 | Mauvaise configuration | `helmet`, pas de CORS ouvert, écoute locale tant que non authentifié, configuration par environnement validée au démarrage, Swagger **désactivé en production** |
| A06 | Composants vulnérables | `pnpm audit` en CI, lockfile versionné, versions épinglées, suivi des dépendances (dette D6) |
| A07 | Identification et authentification | §2 et §3 |
| A08 | Intégrité des logiciels et des données | CI obligatoire, images Docker reproductibles, `frozen-lockfile`, empreintes de documents |
| A09 | Journalisation et supervision | §5 + métriques et alertes (S7) |
| A10 | SSRF | Aucune URL fournie par l'utilisateur n'est appelée côté serveur ; si besoin futur : liste blanche |

### XSS
React échappe par défaut ; **interdit** : `dangerouslySetInnerHTML` sans assainissement (aucune occurrence dans le front, vérifié par recherche) ; CSP sur le frontend (`default-src 'self'`, `frame-ancestors 'none'`, `connect-src 'self'`, `object-src 'none'`). **Écart assumé (dette D20)** : `script-src` contient `'unsafe-inline'`, car Next.js sans nonce injecte des scripts en ligne ; le passage à une CSP à nonce est prévu en S7 ; en-têtes `X-Content-Type-Options: nosniff`. Les documents téléchargés sont servis avec `Content-Disposition: attachment` et un type MIME contrôlé (jamais exécutés dans l'origine de l'application).

### CSRF
Refresh token en cookie `SameSite=Strict` + vérification des en-têtes `Origin`/`Referer` sur les routes d'authentification ; les appels de données utilisent l'en-tête `Authorization` (non envoyé automatiquement par le navigateur), donc non CSRF-able.

### Injection SQL
Aucune requête SQL concaténée. Les migrations SQL brutes sont relues. Test automatisé (recette S1 E2) : tentative d'injection dans les paramètres de recherche.

### Téléversement de fichiers (S3.6)
Voir §6.1 pour la mise en œuvre.

### 6.1 Documents (S3.6)
| Point | Mesure |
|---|---|
| Réception | Le fichier est le **corps** de la requête (`application/octet-stream`), jamais un champ de formulaire ; taille bornée **avant** réception complète (en-tête puis cumul des octets) : 10 Mo au plus ; autre type de contenu : 415 ; trop gros : 413 |
| Format | Reconnu par la **signature du contenu** (PDF, JPEG, PNG, DOCX, XLSX), jamais par le type déclaré par le client ; l'**extension doit correspondre** au contenu (un `.pdf` qui contient un PNG, un exécutable renommé, sont refusés) ; **macros refusées** (`vbaProject.bin`) ; archive Office sans `[Content_Types].xml` refusée |
| Nom de fichier | Assaini (chemins, caractères de contrôle et réservés retirés, borné) et **jamais utilisé comme chemin** : la clé de stockage est aléatoire (`xx/yy/` + 48 hexadécimaux) |
| Stockage | Derrière un port (ADR-0008) ; dossier **hors racine web**, absolu et obligatoire en production, droits 0700/0600, écriture atomique, clé contrôlée à chaque appel (aucune sortie du dossier) |
| Intégrité | **SHA-256** calculé à l'envoi, **revérifié à chaque téléchargement** : un contenu altéré ou perdu n'est jamais servi (refus, incident audité) ; **versions immuables** : la base refuse (déclencheurs) toute modification de contenu et toute suppression |
| Suppression | **Logique seulement** (archivage) : versions et fichiers conservés ; aucune suppression définitive |
| Droits | Permissions `docs.document.*` **et** accès à l'objet propriétaire (résolveur déclaré par chaque module métier ; type inconnu = refus) : un document n'est jamais plus accessible que son dossier ; tout refus est « introuvable » (404) |
| Téléchargement | Via l'API uniquement (aucune adresse directe), `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `Cache-Control: no-store` ; **chaque téléchargement est audité** (qui, version, empreinte) |
| Limitation | 20 envois et 60 téléchargements par minute et par adresse |
| Antivirus | **Pas encore** : chaque version porte `scan_status = PENDING` (« non analysé »), signalé dans l'API (`X-Document-Scan-Status`) et l'interface. **Condition bloquante de la mise en production (S7.2)** : service d'analyse, mise à jour du statut (le déclencheur autorise ce seul changement), blocage des fichiers infectés |

## 7. Données personnelles
Cartographie à établir (apprenants, contacts, employés dans l'ERP) ; minimisation ; accès restreint par rôle ; droit d'accès/effacement via soft delete puis **anonymisation** programmée (les lignes d'audit conservent l'identifiant technique, pas les données). **Conservation de l'audit : 10 ans** (décision du 2026-10-20), dont les **2 dernières années en ligne** (partitions mensuelles actives) et le reste **archivé à froid** (partitions détachées, chiffrées, restaurables) — découpage recommandé, à ajuster. À faire valider par le juridique au titre de la réglementation applicable. Volume estimé pour ~20 utilisateurs : ≈ 5 Mo/jour, soit moins de 2 Go par an. Autres durées (apprenants, contacts) : à valider avec le juridique.
Les apprenants **n'ont pas de compte** et n'interagissent pas avec le CRM : ce sont des fiches gérées par le personnel, d'où une exposition limitée (aucun portail, aucune authentification apprenant).

## 8. Réponse aux incidents
| Niveau | Exemple | Délai de prise en charge (H) |
|---|---|---|
| SEV1 | Compromission de compte privilégié, fuite de données, session `CRITICAL` en série | immédiat |
| SEV2 | Pic de connexions échouées, export anormal, réutilisation de refresh token | 1 h |
| SEV3 | Vulnérabilité de dépendance sans exploitation connue | 3 jours |
Étapes : **détecter** (alertes §5) → **contenir** (révocation globale des sessions, verrouillage de comptes, rotation des clés de signature, coupure du service si nécessaire) → **éradiquer** (corriger la cause, réinitialiser les identifiants concernés) → **récupérer** (restauration depuis sauvegarde si besoin) → **post-mortem sans blâme** (skill `incident-response`) → mesures correctives suivies dans `TECH-DEBT.md`. Les journaux d'audit servent de preuve : leur intégrité est une priorité (copie périodique hors base, S7).

## 9. Sauvegardes
Quotidiennes chiffrées + archivage continu des journaux de transaction (RPO ≤ 15 min, RTO ≤ 4 h, H) ; conservation 30 jours en ligne + mensuelles 12 mois ; **test de restauration trimestriel documenté** ; clés de sauvegarde séparées des clés applicatives ; copie hors site.

## 10. Exigences d'exploitation différées
- Rôle PostgreSQL applicatif **sans** `UPDATE/DELETE` sur `audit.audit_logs` et sans droits DDL (propriétaire séparé pour les migrations) : script `prisma/ops/` + procédure (S7). D'ici là, le déclencheur SQL est l'unique garde (un propriétaire de table peut le désactiver).
- Création automatique des partitions mensuelles d'audit : fonction fournie en S2, appel planifié en S7.
- Détection d'anomalies et tableaux de bord sécurité (S6/S7).

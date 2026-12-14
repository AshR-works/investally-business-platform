# Fiche de test — Supervision et bandeau du compte de secours (application Administration)

| | |
|---|---|
| **Routes** | `/supervision` (sessions ouvertes), `/supervision/connexions`, `/supervision/refus`, `/supervision/journal`, `/supervision/services` de l'application Administration (`apps/admin-web`, port 3003 en local) ; bandeau rouge en haut de toutes les pages |
| **Livrée par** | CPT-4b (D93, CPT4-4 et CPT4-5 ; valeurs par défaut D94) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; `iam.session.read` (sessions, connexions) et `audit.log.read` (refus, journal, services, bandeau) en portée **Tous** ; acquitter une alerte exige `iam.user.update` en portée Tous |
| **Rôles de test** | `superviseur@` (Superviseur), administrateur local et `admin2@` (Administrateurs des comptes), `secours@` (Compte de secours), `rh@` (compte métier, pour provoquer des refus) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de ces écrans. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`. Mots de passe dans `administrateur.json` et `demo-accounts.json` du dossier de la pile. Second facteur enrôlé à la première connexion de chaque compte.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Accueil du superviseur** | Se connecter avec `superviseur@`. | Arrivée directe sur « Sessions ouvertes » ; le menu ne montre que « Supervision » ; aucun bouton d'action nulle part | ☐ (audit : ✔ si joué) | |
| 2 | **Sessions ouvertes** | Ouvrir une session RH avec `rh@`, puis recharger la vue. | La session de `rh@` apparaît : plateforme RH, date d'ouverture, dernière activité, adresse IP, appareil, risque ; compteur annoncé | ☐ (API : ✔) | |
| 3 | **Connexions** | Échouer une connexion avec `rh@` (mauvais mot de passe), puis ouvrir « Connexions ». | Ligne « Échouée · Mot de passe incorrect · plateforme RH » ; les réussites en vert ; « Afficher les suivantes » au-delà de 50 lignes | ☐ (API : ✔) | |
| 4 | **Refus d'accès** | Avec `rh@`, appeler une route d'administration (ou constater le refus d'entrée). Ouvrir « Refus d'accès ». | Le refus apparaît avec le droit demandé et la raison (droit absent, portée, plateforme) | ☐ (API : ✔) | |
| 5 | **Journal des comptes** | Avec l'administrateur local, désactiver puis réactiver un compte métier. Ouvrir « Journal des comptes ». | Les deux actions apparaissent, au nom de l'administrateur ; aucune connexion ni refus dans ce journal | ☐ (API : ✔) | |
| 6 | **État des services** | Ouvrir « État des services », puis arrêter l'API RH et « Vérifier de nouveau ». | D'abord « Tous les services répondent » ; ensuite « API RH » en panne, annoncé | ☐ (API : ✔) | |
| 7 | **Connexion du compte de secours** | Se connecter avec `secours@`. | Un e-mail d'alerte par compte d'administration actif apparaît dans le journal des e-mails de la pile ; le bandeau rouge s'affiche chez le superviseur et les administrateurs (dans la minute) | ☐ (API : ✔) | |
| 8 | **Acquittement** | Superviseur, puis `secours@`, puis l'administrateur local. | Ni le superviseur ni `secours@` n'ont le bouton « Acquitter » (le serveur refuse aussi : 403) ; l'administrateur acquitte, le bandeau disparaît pour tous ; l'acquittement est au journal | ☐ (API : ✔) | |
| 9 | **Rôle Superviseur** | Administrateur local : « Modifier les rôles » d'un compte métier, cocher Superviseur. | Rôle exclusif (les autres sont décochés) ; « Demande enregistrée » : un second administrateur doit approuver | ☐ (API : ✔) | |
| 10 | **Compte de secours non proposé** | Même fenêtre. | « Compte de secours » n'apparaît pas dans les rôles ; l'API refuse ce rôle (400) | ☐ (API : ✔) | |
| 11 | **Refus pour un compte métier** | Ouvrir `/supervision` avec une session qui n'y a pas droit. | « Accès refusé » ; le serveur répond 403 | ☐ (API : ✔) | |

## Accessibilité
- ☐ Clavier : sous-menu des vues atteignable, vue courante annoncée (`aria-current`) ; « Afficher les suivantes » et « Vérifier de nouveau » atteignables ; la fenêtre d'acquittement garde le focus et se ferme avec Échap.
- ☐ Lecteur d'écran : compteurs et résumés annoncés (`role="status"`) ; le bandeau est annoncé comme une alerte (`role="alert"`), son titre est un titre de niveau 2 ; chaque bouton « Acquitter » porte la date de l'alerte.
- ☐ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration` (cinq vues de la supervision).

## Tests automatisés qui couvrent ces écrans
- `apps/admin-web/test/admin-web.test.ts` : menu et accueil du superviseur, droits de chaque vue, libellés des connexions, refus et journal, résumé des services, règle d'acquittement, place du bandeau.
- Service des comptes : `test/emergency-access.spec.ts` (alerte, e-mails, échec d'envoi, acquittement, rôles), `test/supervision.integration.spec.ts` (HTTP et PostgreSQL : cinq vues, droits, sessions fermées, curseur, sondes, alerte et acquittement, contrainte en base, rôle de secours refusé), matrice `test/rbac-http.integration.spec.ts` ; mutants `scripts/mutants/cpt4b-supervision.py`.

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Fenêtre des rôles : Superviseur exclusif, compte de secours non proposé — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4b-captures/roles-dialogue-superviseur-exclusif-sans-compte-de-secours.png)
- [/supervision (sessions ouvertes), menu réduit à la supervision — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-accueil-sessions-ouvertes.png)
- [/supervision/connexions — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-connexions.png)
- [/supervision/refus — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-refus-d-acces.png)
- [/supervision/journal — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-journal-des-comptes.png)
- [/supervision/services — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-etat-des-services.png)
- [Bandeau rouge, sans bouton « Acquitter » — Compte de secours](../../accessibilite/cpt-4b-captures/secours-bandeau-sans-acquitter.png)
- [Bandeau rouge chez le superviseur — Superviseur](../../accessibilite/cpt-4b-captures/superviseur-bandeau-du-compte-de-secours.png)
- [Bandeau rouge avec « Acquitter » — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4b-captures/administrateur-bandeau-avec-acquitter.png)
- [Fenêtre « Acquitter l'alerte » — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4b-captures/administrateur-dialogue-acquitter.png)
- [Alerte acquittée, bandeau disparu — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4b-captures/administrateur-alerte-acquittee.png)

## Limites connues
- La supervision ne lit que le journal du service des comptes (D215) ; les journaux RH restent dans l'API RH.
- Pas de filtre ni de recherche dans les vues ; 90 jours au plus.
- L'e-mail d'alerte n'a jamais été envoyé par un relais réel (D62, D214).
- Visibilité des adresses IP par le superviseur : avis juridique à obtenir (D11).

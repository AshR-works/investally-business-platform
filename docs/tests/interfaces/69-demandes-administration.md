# Fiche de test — Demandes de validation à deux (application Administration)

| | |
|---|---|
| **Route** | `/requests` de l'application Administration (`apps/admin-web`, port 3003 en local) |
| **Livrée par** | CPT-4a (D93, CPT4-2) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; droit `iam.user.read` pour la liste ; approuver exige en plus la permission de l'opération visée et un second facteur récent |
| **Rôles de test** | administrateur local et `admin2@` (Administrateurs des comptes), compte1 (compte visé) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`. Deux administrateurs des comptes : l'administrateur local (`administrateur.json`) et `admin2@demo.investally.test` (`demo-accounts.json`). Second facteur enrôlé à la première connexion de chacun. Une demande en attente déposée par l'administrateur local (fiche [66](66-utilisateurs-administration.md), scénario 9).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Liste** | Ouvrir « Demandes » avec l'administrateur local. | Compteur annoncé (« 1 demande en attente ») ; colonnes Demande, Demandée par, Statut, Décision ; la demande décrit le compte visé et les rôles demandés ; échéance à 72 h | ✔ (audit, 2026-12-10) | CPT-4a |
| 2 | **L'auteur ne s'approuve pas** | Même compte. | Seul « Annuler » est proposé ; « Approuver » est absent (et refusé par le serveur : 403) | ✔ (audit et API, 2026-12-10) | CPT-4a |
| 3 | **Annuler sa demande** | « Annuler » › « Annuler la demande ». | « Demande annulée » ; statut « Annulée » ; rien n'est appliqué | ✔ (audit, 2026-12-10) | CPT-4a |
| 4 | **Approuver** | Déposer une nouvelle demande ; se connecter avec `admin2@` ; « Approuver » › « Approuver et appliquer » (code du second facteur redemandé s'il date de plus de 10 minutes). | « Demande approuvée : l'opération est appliquée » ; statut « Approuvée », décision au nom de `admin2@` ; les rôles du compte ont changé | ☐ (API : ✔) | |
| 5 | **Refuser** | `admin2@` refuse une demande. | « Demande refusée » ; rien n'est appliqué | ☐ (API : ✔) | |
| 6 | **Personne visée** | Demande portant sur `admin2@` (réinitialisation de son second facteur, par l'administrateur local) ; l'ouvrir avec `admin2@`. | « Approuver » absent ; « Refuser » possible ; le serveur refuse l'approbation (403) | ☐ (API : ✔) | |
| 7 | **Expiration** | Demande de plus de 72 h. | Statut « Expirée » ; aucune action ; une nouvelle demande identique est acceptée | ☐ (tests : ✔) | |
| 8 | **Doublon** | Déposer deux fois la même demande. | La seconde est refusée : « Une demande identique attend déjà l'accord d'un second administrateur » | ☐ (API : ✔) | |
| 9 | **Échec à l'approbation** | Invitation d'un administrateur, puis l'adresse est prise par un autre compte avant l'approbation. | Approbation refusée (409) ; la demande reste « En attente » ; rien n'est appliqué | ☐ (API : ✔) | |

## Accessibilité
- ☐ Clavier : chaque bouton atteignable ; nom accessible complet (« Approuver : Changement de rôles : … ») ; la fenêtre de confirmation garde le focus et se ferme avec Échap.
- ☐ Lecteur d'écran : compteur et messages annoncés (`role="status"`, `role="alert"`).
- ✔ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration` (page vide, une demande en attente, fenêtre d'annulation).

## Tests automatisés qui couvrent cet écran
- `apps/admin-web/test/admin-web.test.ts` : menu, libellés de chaque type et statut du service des comptes, boutons selon l'auteur et la personne visée, description de la demande, réponse « en attente ».
- Service des comptes : `test/admin-requests.spec.ts` (18 scénarios), `test/admin-requests.integration.spec.ts` (HTTP et PostgreSQL : 202, auteur refusé, second administrateur, approbations simultanées, demandes simultanées, annulation en cas d'échec, second facteur récent, contrainte en base, entrée réservée, cumul refusé) ; mutants `scripts/mutants/cpt4a-administration-separee.py`.

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/requests : l'auteur ne peut qu'annuler — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4a-captures/demandes-vue-de-l-auteur.png)
- [Fenêtre « Annuler la demande » — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-4a-captures/demandes-dialogue-annuler.png)
- [/requests : Approuver, Refuser — Second administrateur des comptes (`admin2@`)](../../accessibilite/cpt-4a-captures/demandes-vue-du-second-administrateur.png)
- [Fenêtre « Approuver et appliquer » — Second administrateur des comptes (`admin2@`)](../../accessibilite/cpt-4a-captures/demandes-dialogue-approuver.png)
- [/requests : demande approuvée — Second administrateur des comptes (`admin2@`)](../../accessibilite/cpt-4a-captures/demandes-approuvee.png)

## Limites connues
- Le bandeau et l'e-mail d'alerte portent sur les connexions du compte de secours (CPT-4b, fiche [70](70-supervision-administration.md)), pas sur chaque action d'administration (lisible dans le journal des comptes).
- La liste montre les 100 demandes les plus récentes, sans filtre ni pagination.

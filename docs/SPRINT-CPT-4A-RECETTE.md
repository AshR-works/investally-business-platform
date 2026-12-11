# CPT-4a — Administration séparée et validation à deux : recette

*Branche `sprint/cpt-4-administration-separee` · 2026-12-10 · décision [D93](QUESTIONS-ET-DECISIONS.md) ([arbitrage](cadrages/plateformes-et-identite/ARBITRAGE-CPT-4-ADMINISTRATION-SEPAREE.md)) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-4a.md).*

Première moitié de CPT-4 (D93 : deux PR). Elle couvre CPT4-1 (rôles d'administration exclusifs), CPT4-2 (validation à deux), CPT4-3 (premier et second administrateur en ligne de commande) et CPT4-6 (seuls les comptes d'administration entrent dans l'Administration). CPT-4b apportera le superviseur et ses écrans de lecture (CPT4-4), le compte de secours, ainsi que le bandeau et l'alerte par e-mail (CPT4-5).

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Rôle Administrateur des comptes** (`ACCOUNTS_ADMIN`, catalogue `@investally/acces`) | Droits `iam.*` et `audit.*` en portée Tous, aucun droit métier, second facteur obligatoire. **Exclusif** : un cumul avec un rôle métier est refusé (400) à l'invitation, à l'attribution et à la création en ligne de commande. Le Super administrateur n'est plus attribuable par le service des comptes : il ne vit que dans le CRM actuel (dette D212) |
| **Entrée réservée** (`peutEntrerAvecRoles`) | Seul un compte d'administration entre dans l'Administration, même si d'autres rôles lui donnaient des droits `iam.*` ou `audit.*` (la Direction n'y entre plus). Un administrateur n'entre dans aucune autre plateforme, faute de droits. Le contrôle est rejoué à la connexion et au rafraîchissement. La réponse est identique à un mauvais mot de passe |
| **Validation à deux** (table `iam.admin_requests`) | Attribuer ou retirer un rôle d'administration, inviter un administrateur, réinitialiser son second facteur ou son mot de passe, ou le réactiver répond **202** avec une demande ; rien n'est appliqué. **Désactiver reste immédiat.** Un second administrateur approuve (`POST /admin/requests/:id/approve`, second facteur récent, permission de l'opération) ou refuse ; l'auteur peut annuler. Ni l'auteur (domaine **et** contrainte `CHECK`) ni la personne visée n'approuvent. Expiration à 72 h ; une seule demande en attente par opération et par compte (index unique partiel). L'approbation rejoue l'opération dans la transaction qui clôt la demande : en cas d'échec, rien n'est appliqué et la demande reste en attente ; les e-mails partent après validation. Chaque étape est auditée, et l'opération appliquée porte `requestId` |
| **Dernier administrateur** | L'invariant porte désormais sur les administrateurs des comptes actifs (verrou en base) |
| **Amorçage** (CPT4-3) | `admin:create` crée un Administrateur des comptes ; le seed `demo` ajoute un second administrateur (`admin2@demo.investally.test`) pour essayer la validation à deux |
| **Application Administration** | Nouvelle page **Demandes** (`/requests`) : liste des 100 plus récentes, compteur annoncé, approuver, refuser ou annuler selon la personne connectée, fenêtre de confirmation. Page Utilisateurs : une réponse 202 affiche « Demande enregistrée : un second administrateur doit l'approuver ». Sélecteur de rôles : rôle d'administration exclusif, Super administrateur masqué, annonce de la validation à deux |
| **CRM actuel** | Libellé du nouveau rôle, famille « Administration » ; tests mis à jour (le rôle porte les droits d'administration du catalogue commun ; D212) |

## Preuves (dossier de travail, 2026-12-10)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre (huit projets) |
| Architecture | `pnpm arch` : aucune violation (923 modules) |
| Catalogue commun (Jest) | **50** réussis, dont 5 nouveaux (exclusivité, entrée réservée) |
| Service des comptes, unitaires | **476** réussis (30 suites), dont **18** nouveaux (`test/admin-requests.spec.ts`) |
| Service des comptes, intégration (base jetable) | **168** réussis, dont **9** nouveaux en HTTP (`test/admin-requests.integration.spec.ts`) : 202 sans effet, auteur refusé, second administrateur qui applique, deux approbations simultanées (une seule passe), deux demandes simultanées (une seule enregistrée), échec à l'approbation sans effet, second facteur récent exigé, contrainte en base, entrée réservée, cumul et Super administrateur refusés. Les tests existants ont été adaptés : matrice rôle × route lue depuis les droits de la plateforme du jeton, garde de plateforme éprouvée par un cumul forcé en base |
| API RH | unitaires **249**, intégration **52** : inchangés |
| CRM actuel | unitaires **1 530** (3 tests adaptés) ; intégration **550** : 548 au premier passage, puis le fichier des exports (2 tests adaptés : le nouveau rôle porte l'export, D212) relancé seul, 11 sur 11. Depuis un dossier `.claude/`, Jest ne trouve pas les tests avec la configuration du dépôt : ils ont été lancés avec une configuration équivalente hors dépôt, sur la base jetable de `test-db.mjs --keep` |
| Interfaces (Vitest) | Administration **20** (6 nouveaux), application RH **33**, CRM **846** |
| Mutants (`scripts/mutants/cpt4a-administration-separee.py`) | **16 tués sur 16** : contournement de la porte pour chacune des cinq opérations, auto-approbation, droit de l'opération non vérifié, approbation sans second facteur récent, expiration ignorée, doublon accepté, cumul (invitation et attribution, ligne de commande), Super administrateur attribuable, compte métier entrant dans l'Administration (connexion et catalogue commun), administrateurs actifs mal comptés |
| Audit axe (`a11y-audit-plateformes.mjs --application administration`, pile neuve, seed demo) | **15 états, 0 violation** : en plus des 11 états de CPT-3b, la page Demandes vide, la fenêtre des rôles avec le rôle d'administration (sélection exclusive et annonce de la validation à deux constatées), la page Demandes avec une demande en attente (l'auteur ne voit qu'« Annuler », constaté), la fenêtre d'annulation. Le parcours a réellement déposé puis annulé une demande sur la pile jetable. axe signale **1 point « à vérifier »** sur la fenêtre d'annulation (non détaillé par le script) : contrôle manuel à faire |

## Limites et écarts
- **CPT-4b** : superviseur et écrans de lecture (sessions, connexions, refus, état des services, journal des comptes), compte de secours, bandeau et alerte par e-mail.
- **Super administrateur** : il n'existe plus que dans le CRM actuel. Le nouveau rôle y porte les mêmes droits d'administration, sans exclusivité (D212).
- **Demande rejouée telle quelle** : si les rôles du compte ont changé entre le dépôt et l'approbation, les rôles demandés s'appliquent quand même (D213).
- **Parcours d'approbation à l'écran** : il est prouvé par l'API et par les tests d'interface. Sur la pile locale, il n'a été joué que jusqu'au dépôt et à l'annulation, car l'approbation demande un second navigateur avec `admin2@`.
- **Écoute au lecteur d'écran** non faite.

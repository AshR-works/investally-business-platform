# Documentation Investally : index

*Point d'entrée de toute la documentation. Chaque document existe en Markdown (source, versionné) et en page HTML (lecture, impression PDF). Régénération : `python scripts/md-to-html.py`.*

## Pour démarrer
| Document | Contenu |
|---|---|
| [Guide d'exécution locale](GUIDE-EXECUTION-LOCALE.md) | Lancer l'application sur votre poste, comptes de démonstration, scénarios |
| [Tester en local : aide-mémoire](TESTER-EN-LOCAL.md) | Une page : lancer les piles, se connecter, lancer les tests |
| [Exploitation de la V1](EXPLOITATION-V1.md) | Installer, démarrer, mettre à jour et sauvegarder le serveur de production |
| [Stratégie d'exécution](EXECUTION-LOCALE.md) | Options comparées, environnements, feuille de route |
| [Vision](VISION.md) | Produit, périmètre, priorités |
| [État d'avancement](livrables/05-ETAT-D-AVANCEMENT.md) | Où en est le projet |
| [Suivi des sessions](livrables/04-SUIVI-DES-SESSIONS.md) | Sessions livrées et validées |
| [Reste à faire sur le développement](RESTE-A-FAIRE-DEVELOPPEMENT.md) | Feuille de route restante, décisions en attente par lot, actions hors code, dette avant mise en production |
| [Diagramme de Gantt](GANTT-PROJET.md) | Projet depuis son lancement (20/10/2026) : lots réalisés avec leurs dates, prochaines sessions en prévision, échéances de décision |

## Décider
| Document | Contenu |
|---|---|
| [Méthode d'arbitrage](METHODE-D-ARBITRAGE.md) | Comment les décisions structurantes sont présentées |
| [Cas d'usage des flux transverses](CAS-D-USAGE-FLUX-TRANSVERSES.md) | 7 flux, 29 cas d'usage, schémas par acteur ([workflows](workflows/index.html)) ; propositions à valider |
| [Cas d'usage du module commercial](CAS-D-USAGE-MODULE-COMMERCIAL.md) | 5 flux (C1 à C5), 24 cas d'usage, droits actuels, points à trancher ; propositions à valider |
| [Cas d'usage du module Investudy](CAS-D-USAGE-MODULE-INVESTUDY.md) | 5 flux (I1 à I5), 36 cas d'usage (catalogue, sessions, apprenants, inscriptions, présences, certifications), droits, événements, points à trancher ; propositions à valider |
| [Questions et décisions](QUESTIONS-ET-DECISIONS.md) | Registre des questions ouvertes et des décisions prises |
| [Dette technique](TECH-DEBT.md) | Dettes connues et leur échéance |
| [Risques](RISKS.md) | Registre des risques |
| [Cadrages](cadrages/README.md) | Cadrages de session et arbitrages |
| [Exigences fonctionnelles](exigences/README.md) | Registre des exigences par plateforme (Finance : premier jet du 2026-12-08, priorité V1 = incontournable avant la production) |

## Architecture et sécurité
| Document | Contenu |
|---|---|
| [Architecture](ARCHITECTURE.md) | Monolithe modulaire, couches, règles de dépendance |
| [Modèle de données](DATA-MODEL.md) | Schémas et tables |
| [Sécurité](SECURITY.md) | Authentification, MFA, sessions, documents |
| [Droits (RBAC)](RBAC.md) | Rôles, permissions, portées |
| [Fiabilité](RELIABILITY.md) | Sauvegardes, reprise, audit |
| [Stratégie de tests](TESTING.md) | Pyramide de tests, règles d'architecture |
| [Charte de tests](CHARTE-DE-TESTS.md) | Règles de test, définition de « terminé » d'un lot, recette, données, mutants, accessibilité |
| [Fiches de test](tests/README.md) | Une fiche par interface (17) et par session (29) : scénarios à rejouer, preuves, réserves |
| [Plan conception, code, architecture](DESIGN-CODE-ARCHITECTURE-PLAN.md) | Plan de référence |

## Décisions d'architecture (ADR)
| Document | Sujet |
|---|---|
| [ADR-0001](adr/0001-modular-monolith.md) | Monolithe modulaire |
| [ADR-0002](adr/0002-prisma-in-infrastructure-only.md) | Prisma confiné à l'infrastructure |
| [ADR-0003](adr/0003-domain-model-separate-from-persistence.md) | Domaine distinct de la persistance |
| [ADR-0004](adr/0004-audit-strategy.md) | Stratégie d'audit |
| [ADR-0005](adr/0005-crm-erp-separation.md) | CRM séparé de l'ERP |
| [ADR-0006](adr/0006-access-and-security-decisions.md) | Décisions d'accès et de sécurité |
| [ADR-0007](adr/0007-stocks-module-autonome-heberge.md) | Module Stocks |
| [ADR-0008](adr/0008-stockage-des-documents-derriere-un-port.md) | Stockage des documents |
| [ADR-0009](adr/0009-rh-legere-dans-le-crm.md) | RH légère dans le CRM, RH sensible à l'ERP (amende ADR-0005) |
| [ADR-0010](adr/0010-hebergement-v1-serveur-virtuel-et-relais-google.md) | Hébergement de la V1 : serveur virtuel et Docker Compose ; envoi d'e-mails par le relais Google |
| [ADR-0019](adr/0019-finance-solution-propre.md) | Finance : solution propre (complété par ADR-0023) |
| [ADR-0023](adr/0023-finance-v1-socle-comptable-et-depenses.md) | Finance : la V1 réunit le socle comptable OHADA et les dépenses (D96) |
| [ADR-0024](adr/0024-plateforme-finance.md) | Finance : applications, modules et garanties comptables (D98) |
| [ADR-0025](adr/0025-finance-groupe-de-societes.md) | Finance : groupe de sociétés rattachées à Investally, habilitations par société ou groupe (D124) |

## Recettes par session
| Document | Session |
|---|---|
| [Sprint 1](SPRINT-1-RECETTE.md) | Tranche verticale entreprises |
| [Sprint 2](SPRINT-2-RECETTE.md) | Socle identité, documents, audit |
| [S3.1](SPRINT-3.1-RECETTE.md), [S3.2](SPRINT-3.2-RECETTE.md), [S3.3](SPRINT-3.3-RECETTE.md), [S3.4](SPRINT-3.4-RECETTE.md), [S3.5](SPRINT-3.5-RECETTE.md) | Authentification, MFA, invitations, sessions, réinitialisation |
| [S3.6](SPRINT-S3-6-RECETTE.md) | Documents |
| [A11Y-1](SPRINT-A11Y-1-RECETTE.md) | Accessibilité |
| [H1](SPRINT-H1-RECETTE.md), [H2a](SPRINT-H2A-RECETTE.md), [H2b](SPRINT-H2B-RECETTE.md) | Habillage, authentification et sessions |
| [V1](SPRINT-V1-DEPLOIEMENT-RECETTE.md) | Déploiement : images, e-mails par Google, publication par domaine, sauvegardes |
| [RH-2a](SPRINT-RH-2A-RECETTE.md) | Absences et congés (API) |
| [RH-2b](SPRINT-RH-2B-RECETTE.md) | Absences et congés (écrans et démonstration) |
| [RH-2c](SPRINT-RH-2C-RECETTE.md) | Absences et congés (recette, mutants, fiches de test) |
| [Lot B](SPRINT-LOT-B-RECETTE.md) | Apprenant étudiant ou particulier (sans entreprise, payeur désigné) |
| [Lot C](SPRINT-LOT-C-RECETTE.md) | Exports d'administration pour les audits (utilisateurs, droits, sessions en CSV) |

## API et base de données
| Document | Contenu |
|---|---|
| [API : guide et tests Postman](api/README.md) | Type d'API (REST/JSON, OpenAPI), connexion, conventions, collection Postman avec tests, Newman |
| [Pas à pas : charger l'API et la tester](api/GUIDE-CHARGER-ET-TESTER-L-API.html) | Démarrer l'API, préparer un compte, Postman, Newman, base de données, dépannage (page HTML autonome) |
| [Catalogue des tests (JSON)](api/tests-api.json) | Toutes les requêtes de test et leurs vérifications, lisibles sans Postman |
| [Référence des routes](api/REFERENCE-DES-ROUTES.md) | Les 180 routes, avec la permission de chacune (générée) |
| [Base de données : guide](base-de-donnees/README.md) | PostgreSQL, schémas par contexte, intégrité, vérifications |
| [Dictionnaire de la base](base-de-donnees/DICTIONNAIRE.md) | Tables, colonnes, règles, index, relations (généré) |

## Design et livrables
| Document | Contenu |
|---|---|
| [Design : mode d'emploi](design/README.md) | Design system, spécifications, prototype, exigences |
| [Récapitulatif des réalisations](livrables/01-RECAPITULATIF-REALISATIONS.md) | Ce qui est livré |
| [Guide du code](livrables/02-GUIDE-DU-CODE.md) | Organisation du code |
| [Index des fonctions](livrables/03-INDEX-DES-FONCTIONS.md) | Fonctions et responsabilités |
| [Protocole lecteur d'écran](accessibilite/PROTOCOLE-LECTEUR-D-ECRAN.md) | Test d'accessibilité avec un lecteur d'écran |

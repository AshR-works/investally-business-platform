# Cahier de recette — Formateur

| | |
|---|---|
| **Profil** | Formateur (`TRAINER`) |
| **Compte de test** | `formateur@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Anime **ses** sessions (présences, évaluations). Accès restreint côté métier.

## 2. Préconditions
- Le compte est **lié à une fiche formateur** (sinon aucune session ne lui est visible) ; au moins une session lui est affectée et une autre à un autre formateur.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (8)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Catalogue (T)
- Sessions de formation (O)
- Apprenants (O)
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (15)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Entreprises
- Contacts
- Opportunités
- Offres
- Agréments
- Relances
- Agenda
- Ambassadeurs
- Inscriptions
- Commissions
- Personnel
- Soldes de congé
- Paramètres des congés
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| TRN-A-01 | **Hub du formateur** | Ouvrir la Vue d’ensemble. | Catalogue, Sessions de formation, Apprenants, Annuaire, Organigramme, ses absences ; **aucun module commercial, ni Inscriptions, Commissions, Personnel, Administration**. | 09 | ☐ | |
| TRN-A-02 | **Mes sessions seulement** | Ouvrir « Sessions de formation », puis la fiche d’une session. | Seules **ses** sessions sont listées et s’ouvrent. | 20, 23 | ☐ | |
| TRN-A-03 | **Catalogue en lecture** | Ouvrir « Catalogue ». | Programmes et salles lisibles ; **aucune** création, modification ou archivage ; certificats, modules et formateurs : pas de droit de lecture (noter ce que l’écran affiche). | 19 | ☐ | |
| TRN-A-04 | **Mes apprenants** | Ouvrir « Apprenants ». | Seuls les apprenants de **sa portée** (Propre) sont visibles, en lecture seule ; noter lesquels apparaissent. | 21 | ☐ | |
| TRN-A-05 | **Documents de ses sessions** | Lire et télécharger un document rattaché à sa session. | Possible ; ni dépôt, ni suppression. | 11 | ☐ | |
| TRN-A-06 | **Présences et évaluations** | Chercher l’écran de saisie. | Non livré (S5.3 « à venir ») : droits déjà prévus sur **ses** sessions ; à rejouer à la livraison. | RBAC | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| TRN-R-01 | **Session d’un autre formateur** | Ouvrir par adresse directe une session non affectée. | Répond « introuvable ». | 23 | ☐ | |
| TRN-R-02 | **Inscriptions, entreprises, offres** | Taper les adresses à la main. | Accès refusé, aucune donnée. | 09 | ☐ | |
| TRN-R-03 | **Écriture du catalogue ou des sessions** | Chercher les boutons ; appeler directement. | Absents ; appel direct refusé. | 19, 20 | ☐ | |
| TRN-R-04 | **Exporter** | Chercher un export. | Absent (aucun export massif pour le formateur). |  | ☐ | |

## 6. Portée des données
Portée **Propre** (ses sessions, ses apprenants, ses documents) ; lecture **Tous** limitée aux programmes et aux salles. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

## 7. Reprise du socle commun
| Bloc | Cas | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|
| Accès et compte | SOC-01 à SOC-06 | ☐ | |
| Navigation | SOC-07 à SOC-10 | ☐ | |
| Ressources humaines de base | SOC-11 à SOC-14 | ☐ | |
| Accessibilité | SOC-15 | ☐ | |
| Version publiée (V1) | SOC-16 | ☐ | |

## 8. Écarts constatés
| Date | Cas | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

## 9. Signatures
| Rôle | Nom | Date | Signature |
|---|---|---|---|
| Testeur | | | |
| Direction produit | | | |

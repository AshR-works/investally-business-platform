# Cahier de recette — Finance

> **Profil du CRM** (rôle `FINANCE` de l'application d'origine). La **plateforme Finance séparée** (`apps/finance-web`, huit rôles `FIN_*`) se teste avec ses propres fiches : [71](../interfaces/71-accueil-finance.md) et [73 à 76](../README.md), et les fiches de session `fin-r1a1` à `fin-r1d2`.

| | |
|---|---|
| **Profil** | Finance (`FINANCE`) |
| **Compte de test** | `finance@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Accès CRM limité à la préparation de la facturation : constater les agréments, débloquer les commissions. Ses droits fins sont encore **à valider** (RBAC § 6).

## 2. Préconditions
- Jeu de démonstration : agréments signés, commissions « dues » et « en attente ».
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (10)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (T)
- Agréments (T)
- Sessions de formation (T)
- Inscriptions (T)
- Commissions (T)
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (13)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Contacts
- Opportunités
- Offres
- Relances
- Agenda
- Ambassadeurs
- Catalogue
- Apprenants
- Personnel
- Soldes de congé
- Paramètres des congés
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| FIN-A-01 | **Hub de la Finance** | Ouvrir la Vue d’ensemble. | Entreprises, Agréments, Sessions, Inscriptions, Commissions, Annuaire, Organigramme, ses absences ; **ni Contacts, Opportunités, Offres, Relances, Agenda, Ambassadeurs, Catalogue, Apprenants, Personnel, Administration**. | 09 | ☐ | |
| FIN-A-02 | **Entreprises en lecture** | Ouvrir « Entreprises » et une fiche. | Toutes les entreprises lisibles, sans action d’écriture. | 10, 11 | ☐ | |
| FIN-A-03 | **Agréments : constater** | Ouvrir « Agréments », choisir un agrément signé, le « constater » (honorer). | Action disponible pour ce profil ; tracée ; les autres actions (créer, annuler) sont absentes. | 11 | ☐ | |
| FIN-A-04 | **Commissions : débloquer** | Ouvrir « Commissions » ; débloquer les fonds d’une commission due. | Statut « Fonds débloqués » ; la Finance voit **toutes** les commissions ; **ni gestion, ni paiement**. | 18 | ☐ | |
| FIN-A-05 | **Sessions et inscriptions en lecture** | Ouvrir Sessions et Inscriptions. | Lisibles (agrément et montant compté visibles) ; aucune action. | 20, 22 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| FIN-R-01 | **Apprenants et contacts** | Taper les adresses à la main. | Accès refusé (la Finance ne lit pas les fiches d’apprenants ni les contacts). | 09 | ☐ | |
| FIN-R-02 | **Créer ou modifier une entreprise, une offre** | Chercher les boutons. | Absents ; appel direct refusé. | 10, 13 | ☐ | |
| FIN-R-03 | **Payer une commission** | Chercher l’action « payer ». | Absente pour la Finance ; appel direct refusé. | 18 | ☐ | |
| FIN-R-04 | **Exporter** | Chercher un export. | Absent. |  | ☐ | |

## 6. Portée des données
Lecture **Tous** sur entreprises, agréments, facilitateurs, commissions, sessions, inscriptions ; écriture limitée au constat et au déblocage. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

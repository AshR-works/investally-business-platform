# Cahier de recette — Support

| | |
|---|---|
| **Profil** | Support (`SUPPORT`) |
| **Compte de test** | `support@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Consultation pour assister les utilisateurs et les clients : **lecture seule**.

## 2. Préconditions
- Jeu de démonstration chargé.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (10)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (T)
- Contacts (T)
- Sessions de formation (T)
- Inscriptions (T)
- Apprenants (T)
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (13)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Opportunités
- Offres
- Agréments
- Relances
- Agenda
- Ambassadeurs
- Catalogue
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
| SUP-A-01 | **Hub du support** | Ouvrir la Vue d’ensemble. | Entreprises, Contacts, Sessions, Inscriptions, Apprenants, Annuaire, Organigramme, ses absences ; **ni Opportunités, Offres, Agréments, Relances, Agenda, Ambassadeurs, Catalogue, Commissions, Personnel, Administration**. | 09 | ☐ | |
| SUP-A-02 | **Entreprises et contacts** | Ouvrir « Entreprises », une fiche, puis « Contacts ». | Toutes les entreprises et tous les contacts lisibles ; aucune offre, aucun agrément ni relance n’est accessible depuis la fiche (noter ce qui s’affiche). | 10, 11, 12 | ☐ | |
| SUP-A-03 | **Sessions, inscriptions, apprenants** | Parcourir les trois écrans et la fiche d’une session. | Tout est lisible (tous apprenants, toutes inscriptions) ; **aucune action** d’inscription, de confirmation ou d’annulation. | 20 à 23 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| SUP-R-01 | **Écrire quoi que ce soit** | Parcourir chaque écran visible. | Aucun bouton de création, modification, archivage ou suppression ; appel direct refusé (403). |  | ☐ | |
| SUP-R-02 | **Exporter** | Chercher un export. | Absent ; appel direct refusé. |  | ☐ | |
| SUP-R-03 | **Documents** | Ouvrir une fiche d’entreprise. | Aucun document n’est listé ni téléchargeable (le rôle n’a aucun droit sur les documents). | 11 | ☐ | |
| SUP-R-04 | **Opportunités, offres, catalogue** | Taper les adresses à la main. | Accès refusé, aucune donnée. | 09 | ☐ | |

## 6. Portée des données
Lecture **Tous** sur entreprises, contacts, sessions, inscriptions, apprenants ; aucune écriture. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

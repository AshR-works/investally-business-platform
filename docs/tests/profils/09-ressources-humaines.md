# Cahier de recette — Ressources humaines

| | |
|---|---|
| **Profil** | Ressources humaines (`HR`) |
| **Compte de test** | `rh@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Gère l’annuaire et les fiches du personnel et les congés (types, règles, jours fériés, soldes). La paie et les données sensibles relèvent de l’ERP à venir.

## 2. Préconditions
- **Données fictives uniquement** (la conservation de vraies données du personnel attend un avis juridique, D11/D65).
- Jeu de démonstration : personnel, organigramme, demandes d’absence en attente.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (8)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Annuaire (T)
- Organigramme (T)
- Personnel (T)
- Mes absences (T)
- Absences à valider (T)
- Calendrier d’équipe (T)
- Soldes de congé (T)
- Paramètres des congés (T)

**Modules absents (15)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Entreprises
- Contacts
- Opportunités
- Offres
- Agréments
- Relances
- Agenda
- Ambassadeurs
- Catalogue
- Sessions de formation
- Inscriptions
- Apprenants
- Commissions
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| HR-A-01 | **Hub de la RH** | Ouvrir la Vue d’ensemble. | Annuaire, Organigramme, Personnel, Mes absences, Absences à valider, Calendrier, Soldes de congé, Paramètres des congés ; **aucun module CRM ni Investudy, ni Administration**. | 09 | ☐ | |
| HR-A-02 | **Annuaire et organigramme** | Parcourir l’annuaire et l’organigramme. | Tout le personnel visible, identité professionnelle. | 24, 25 | ☐ | |
| HR-A-03 | **Personnel : créer** | Créer une fiche d’employé (poste, service, responsable). | Fiche créée, visible dans l’annuaire et l’organigramme ; champs obligatoires signalés par un message écrit. | 26, 27 | ☐ | |
| HR-A-04 | **Personnel : modifier, sortie** | Modifier une fiche ; enregistrer la sortie d’un employé (archivage). | Modification tracée ; archivage possible ; l’employé sort de l’annuaire courant. | 26, 27 | ☐ | |
| HR-A-05 | **Soldes de congé** | Ouvrir « Soldes de congé » ; ajuster un solde avec un motif. | Soldes de **tout** le personnel ; ajustement motivé obligatoire, tracé. | 31 | ☐ | |
| HR-A-06 | **Paramètres des congés** | Modifier une règle, un type d’absence, un jour férié. | Changements enregistrés et audités ; les valeurs de départ sont « à confirmer » (D64). | 32 | ☐ | |
| HR-A-07 | **Saisir une absence pour un autre** | Dans « Mes absences », poser une absence **pour un collaborateur**, y compris dans le passé. | Absence validée d’emblée ; possible seulement pour la RH. | 28 | ☐ | |
| HR-A-08 | **Valider toutes les demandes** | Ouvrir « Absences à valider » ; valider puis refuser une demande d’un employé quelconque. | La RH voit **toutes** les demandes ; chaque décision est tracée ; sa propre demande ne peut pas être validée par elle-même. | 29 | ☐ | |
| HR-A-09 | **Annuler une absence en cours** | Annuler une absence déjà commencée. | Possible pour la RH seulement. | 28 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| HR-R-01 | **Commercial et Investudy** | Taper les adresses à la main (`/companies`, `/training`…). | Accès refusé, aucune donnée. | 09 | ☐ | |
| HR-R-02 | **Administration** | Chercher « Utilisateurs » et « Droits ». | Absents ; accès direct refusé. | 08 | ☐ | |
| HR-R-03 | **Données sensibles de paie** | Chercher salaire, pièce d’identité, bulletins. | Aucune donnée de paie ni pièce d’identité n’est attendue (hors périmètre CRM) ; tout champ de ce type est noté comme écart. | 27 | ☐ | |

## 6. Portée des données
Portée **Tous** sur tout le personnel et les congés ; aucun accès au CRM ni à Investudy. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

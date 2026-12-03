# Cahier de recette — Fiscalité

| | |
|---|---|
| **Profil** | Fiscalité (`TAX`) |
| **Compte de test** | `fiscalite@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Aucun accès métier dans le CRM (le périmètre fiscal viendra avec l’ERP). Le profil ne dispose que des fonctions communes à tout utilisateur.

## 2. Préconditions
- Compte actif et lié à une fiche employé.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (5)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (18)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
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
- Personnel
- Soldes de congé
- Paramètres des congés
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| TAX-A-01 | **Hub de la Fiscalité** | Ouvrir la Vue d’ensemble. | Seuls Annuaire, Organigramme, Mes absences, Absences à valider (ses collaborateurs directs, souvent aucun) et Calendrier d’équipe ; le module Fiscalité est « À venir » et non cliquable. | 09 | ☐ | |
| TAX-A-02 | **Socle commun complet** | Rejouer tous les cas du [socle commun](00-socle-commun.md). | Tous conformes : connexion, second facteur, compte, sessions, absences, accessibilité. | SOC | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| TAX-R-01 | **Tout le CRM et Investudy** | Taper les adresses `/companies`, `/contacts`, `/opportunities`, `/offers`, `/approvals`, `/followups`, `/agenda`, `/ambassadors`, `/commissions`, `/training/*`. | Accès refusé, **aucune donnée**, aucune action. | 09 | ☐ | |
| TAX-R-02 | **Ressources humaines de gestion** | Taper `/hr/employees`, `/hr/leave/balances`, `/hr/leave/settings`. | Accès refusé ; seule sa propre fiche reste lisible. | 26, 31, 32 | ☐ | |
| TAX-R-03 | **Administration** | Taper `/admin/users` et `/admin/rights`. | Accès refusé. | 08 | ☐ | |
| TAX-R-04 | **Appel direct à l’API** | Avec le jeton du compte, appeler une route CRM (liste des entreprises). | Réponse 403 ; aucune donnée ; refus tracé (`ACCESS_DENIED`). |  | ☐ | |

## 6. Portée des données
Aucune portée métier : « refus par défaut ». Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

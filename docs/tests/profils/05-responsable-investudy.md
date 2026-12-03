# Cahier de recette — Responsable Investudy (formation)

| | |
|---|---|
| **Profil** | Responsable Investudy (formation) (`TRAINING_MANAGER`) |
| **Compte de test** | `investudy@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Gère programmes, sessions, salles, formateurs, apprenants, inscriptions et certifications.

## 2. Préconditions
- Jeu de démonstration : 15 inscriptions (confirmées, en attente, annulée, replacée, à replacer), plusieurs sessions et formateurs.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (13)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (T)
- Contacts (T)
- Opportunités (T)
- Ambassadeurs (T)
- Catalogue (T)
- Sessions de formation (T)
- Inscriptions (T)
- Apprenants (T)
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (10)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Offres
- Agréments
- Relances
- Agenda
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
| TM-A-01 | **Hub du Responsable Investudy** | Ouvrir la Vue d’ensemble. | Entreprises, Contacts, Opportunités, Ambassadeurs (lecture), Catalogue, Sessions, Inscriptions, Apprenants, Annuaire, Organigramme, absences ; **ni Offres, Agréments, Relances, Agenda, Commissions, Personnel, Administration**. | 09 | ☐ | |
| TM-A-02 | **Catalogue : écrire** | Créer, modifier, archiver puis réactiver un programme, un certificat, un module ; gérer salles et formateurs. | Toutes les actions disponibles ; les rythmes sont en lecture seule. | 19 | ☐ | |
| TM-A-03 | **Sessions : cycle de vie** | Planifier, modifier, ouvrir, reporter, annuler, clôturer une session. | Possible ; une session annulée place ses inscrits « À replacer » (aucune inscription supprimée). | 20, 23 | ☐ | |
| TM-A-04 | **Apprenants : tout gérer** | Créer, modifier, supprimer (logiquement) un apprenant d’une entreprise quelconque. | Possible sur **tous** les apprenants, suppression comprise (seul profil avec le Super administrateur). | 21 | ☐ | |
| TM-A-05 | **Inscrire** | Inscrire un apprenant à une session ouverte. | Contrôle de l’agrément (demandé, expiré, plafond de places et de somme) ; refus avec message ; session complète, doublon et recouvrement refusés. | 22 | ☐ | |
| TM-A-06 | **Confirmer une inscription** | File « En attente » → « Confirmer ». | Inscription « Confirmée » ; l’action disparaît. | 22 | ☐ | |
| TM-A-07 | **Annuler et replacer** | Annuler avec motif ; replacer sur une autre session. | Motif obligatoire ; place et agrément libérés ; replacement : nouvelle inscription « En attente », ancienne « Annulée », payeur conservé ; en cas d’échec rien ne change. | 22 | ☐ | |
| TM-A-08 | **Lecture du commercial** | Ouvrir Entreprises, Contacts, Opportunités, Ambassadeurs. | Tout est lisible, **sans aucune action d’écriture**. | 10, 12, 16, 17 | ☐ | |
| TM-A-09 | **Documents Investudy** | Joindre, versionner, télécharger, supprimer, exporter un document. | Possible sur tout objet visible. | 11 | ☐ | |
| TM-A-10 | **Présences, évaluations, certifications** | Chercher l’écran de suivi pédagogique. | Non livré (S5.3 « à venir ») : à rejouer à la livraison ; les droits existent déjà dans la matrice. | RBAC | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| TM-R-01 | **Créer une entreprise ou une offre** | Chercher les boutons ; appeler directement. | Absents ; appel direct refusé. | 10, 13 | ☐ | |
| TM-R-02 | **Agréments, relances, agenda, commissions** | Taper les adresses à la main. | Accès refusé, aucune donnée. | 09 | ☐ | |
| TM-R-03 | **Personnel de l’entreprise** | Chercher « Personnel ». | Absent (lecture limitée à son équipe, pas le module de gestion). | 26 | ☐ | |

## 6. Portée des données
Portée **Tous** sur Investudy (écriture comprise) ; lecture **Tous** sur entreprises, contacts, opportunités, ambassadeurs et documents. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

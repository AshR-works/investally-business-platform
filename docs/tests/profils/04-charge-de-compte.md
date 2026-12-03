# Cahier de recette — Chargé de compte

| | |
|---|---|
| **Profil** | Chargé de compte (`ACCOUNT_MANAGER`) |
| **Compte de test** | `compte1@demo.investally.test` (acteur) ; `compte2@` et `compte3@` pour les contrôles de portée |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Mène **ses propres** entreprises, offres, relances, rendez-vous et inscriptions. Aucun export massif.

## 2. Préconditions
- Jeu de démonstration : `compte1` possède des entreprises, des offres, des agréments et des apprenants ; `compte2` en possède d’autres.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (18)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (O)
- Contacts (O)
- Opportunités (O)
- Offres (O)
- Agréments (O)
- Relances (O)
- Agenda (O)
- Ambassadeurs (O)
- Catalogue (T)
- Sessions de formation (T)
- Inscriptions (O)
- Apprenants (O)
- Commissions (O)
- Annuaire (T)
- Organigramme (T)
- Mes absences (O)
- Absences à valider (O)
- Calendrier d’équipe (O)

**Modules absents (5)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Personnel
- Soldes de congé
- Paramètres des congés
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| AM-A-01 | **Hub du chargé de compte** | Ouvrir la Vue d’ensemble. | CRM complet, Catalogue, Sessions, Inscriptions, Apprenants, Commissions, Annuaire, Organigramme et absences ; **ni Personnel, ni Administration**. | 09 | ☐ | |
| AM-A-02 | **Mes entreprises** | Ouvrir « Entreprises ». | Seules **ses** entreprises sont listées. | 10 | ☐ | |
| AM-A-03 | **Créer et modifier une entreprise** | Créer une entreprise, la modifier. | Elle lui est attribuée ; modification possible ; **pas d’archivage, pas de réattribution**. | 10, 11 | ☐ | |
| AM-A-04 | **Contacts** | Créer et modifier un contact de son entreprise. | Possible ; **pas de suppression** de contact. | 12 | ☐ | |
| AM-A-05 | **Offres et décharges** | Créer une offre, la modifier, la retirer ; joindre une décharge signée. | Possible sur ses entreprises. | 13 | ☐ | |
| AM-A-06 | **Relances et agenda** | Créer, modifier, terminer une relance ; créer, modifier, annuler un rendez-vous et une visite. | Possible sur ses entreprises. | 14, 15 | ☐ | |
| AM-A-07 | **Opportunités : avancer ou perdre** | Créer une opportunité, la faire avancer, la clore « perdue ». | Possible ; **la clôture « gagnée » et le forçage sont absents**. | 16 | ☐ | |
| AM-A-08 | **Agréments : saisir** | Créer un agrément (promesse de paiement) pour son entreprise. | Possible ; **annulation et constat absents**. | 11 | ☐ | |
| AM-A-09 | **Ambassadeurs et facilitateurs** | Lire ses ambassadeurs ; en créer un ; créer un facilitateur. | Création possible ; **pas de modification** d’un ambassadeur. | 17 | ☐ | |
| AM-A-10 | **Commissions : verser** | Ouvrir « Commissions » ; payer une commission dont les fonds sont débloqués. | Il ne voit que **les siennes** ; le paiement est possible seulement si les fonds sont débloqués ; ni gestion ni déblocage. | 18 | ☐ | |
| AM-A-11 | **Apprenants et inscriptions** | Créer un apprenant de son entreprise ; l’inscrire à une session ouverte avec un agrément. | Possible ; les agréments incompatibles sont marqués « indisponibles » avec la raison ; **confirmer, annuler, replacer sont absents**. | 21, 22, 23 | ☐ | |
| AM-A-12 | **Apprenant sans entreprise (étudiant, particulier)** | Créer un étudiant, l’inscrire avec un payeur (lui-même ou un tiers). | Aucun agrément demandé ; payeur et nature obligatoires pour un tiers ; montant dû = prix complet. | 22 (Lot B) | ☐ | |
| AM-A-13 | **Catalogue et sessions en lecture** | Ouvrir Catalogue, Sessions, fiche d’une session. | Lisibles ; aucune action d’écriture. | 19, 20, 23 | ☐ | |
| AM-A-14 | **Documents de ses entreprises** | Joindre, nouvelle version, télécharger un document. | Possible ; suppression absente. | 11 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| AM-R-01 | **Entreprise d’un autre chargé de compte** | Ouvrir par adresse directe la fiche d’une entreprise de `compte2`. | Répond « introuvable », identique à un objet inexistant ; aucune écriture. | 11 | ☐ | |
| AM-R-02 | **Offre, opportunité, contact d’un autre** | Ouvrir par adresse directe un objet de `compte2`. | Même réponse « introuvable ». | 13, 16 | ☐ | |
| AM-R-03 | **Exporter** | Chercher un bouton d’export. | Absent ; appel direct refusé (aucun export massif pour ce rôle). | 10 | ☐ | |
| AM-R-04 | **Archiver ou réattribuer** | Ouvrir une de ses fiches. | Actions absentes ; appel direct refusé. | 11 | ☐ | |
| AM-R-05 | **Apprenant d’un autre** | Ouvrir par adresse directe un apprenant d’une entreprise de `compte2`. | « Introuvable ». | 21 | ☐ | |

## 6. Portée des données
Portée **Propre** sur tout le commercial et sur ses apprenants et inscriptions ; lecture **Tous** sur le catalogue et les sessions. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

# Cahier de recette — Responsable commercial

| | |
|---|---|
| **Profil** | Responsable commercial (`HEAD_OF_SALES`) |
| **Compte de test** | `commercial@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Pilote l’équipe commerciale et le pipeline global : voit et agit sur **son équipe** (lui et ses subordonnés directs), lit tout le pipeline.

## 2. Préconditions
- Jeu de démonstration : le Responsable commercial a au moins deux chargés de compte directs (`compte1`, `compte2`) et une entreprise hors équipe (`compte3`).
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (18)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (E)
- Contacts (E)
- Opportunités (T)
- Offres (E)
- Agréments (E)
- Relances (E)
- Agenda (E)
- Ambassadeurs (T)
- Catalogue (T)
- Sessions de formation (T)
- Inscriptions (E)
- Apprenants (E)
- Commissions (E)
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
| HOS-A-01 | **Hub du Responsable commercial** | Ouvrir la Vue d’ensemble. | CRM complet, Catalogue, Sessions, Inscriptions, Apprenants, Commissions, Annuaire, Organigramme et ses absences ; **ni Personnel, ni Utilisateurs, ni Droits**. | 09 | ☐ | |
| HOS-A-02 | **Entreprises de l’équipe** | Ouvrir « Entreprises ». | Seules les entreprises de l’équipe (siennes et celles de ses subordonnés) sont listées. | 10 | ☐ | |
| HOS-A-03 | **Créer, modifier, archiver** | Créer une entreprise, la modifier, l’archiver. | Possible dans la portée Équipe ; une entreprise archivée passe en lecture seule. | 10, 11 | ☐ | |
| HOS-A-04 | **Réattribuer le responsable** | Changer le responsable d’une entreprise de l’équipe vers un autre chargé de compte. | Second facteur **récent** exigé ; changement tracé. | 11 | ☐ | |
| HOS-A-05 | **Exporter** | Exporter les entreprises et les opportunités de l’équipe. | Export disponible, limité à la portée Équipe. | 10, 16 | ☐ | |
| HOS-A-06 | **Contacts, offres, décharges, relances, agenda** | Créer, modifier, supprimer un contact ; créer et retirer une offre ; relances ; rendez-vous et visites. | Possible sur les objets de l’équipe. | 12 à 15 | ☐ | |
| HOS-A-07 | **Pipeline : lire tout, agir sur l’équipe** | Ouvrir « Opportunités » ; avancer, clore « perdue », clore « **gagnée** », forcer (override). | Toutes les opportunités sont **lisibles** ; les actions portent sur l’équipe ; la clôture « gagnée » est réservée à ce profil et au Super administrateur. | 16 | ☐ | |
| HOS-A-08 | **Agréments** | Créer et annuler un agrément de l’équipe. | Possible ; **« constater » (honorer) est absent** (réservé à la Finance et au Super administrateur). | 11 | ☐ | |
| HOS-A-09 | **Commissions** | Ouvrir « Commissions » ; gérer une commission (par exemple l’annuler). | Gestion possible dans l’équipe ; **« débloquer les fonds » absent** (Finance seule). | 18 | ☐ | |
| HOS-A-10 | **Ambassadeurs** | Lire tous les ambassadeurs ; créer, modifier celui de l’équipe. | Lecture sur tous ; écriture dans l’équipe. | 17 | ☐ | |
| HOS-A-11 | **Investudy en lecture** | Parcourir Catalogue, Sessions, Inscriptions, Apprenants. | Sessions et programmes lisibles ; inscriptions et apprenants **de l’équipe** ; aucune création ni confirmation. | 19 à 23 | ☐ | |
| HOS-A-12 | **Documents de l’équipe** | Joindre, télécharger, supprimer un document d’une entreprise de l’équipe. | Possible dans l’équipe. | 11 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| HOS-R-01 | **Entreprise hors équipe** | Ouvrir par adresse directe la fiche d’une entreprise de `compte3`. | Répond comme un objet **inexistant** (« introuvable »), sans fuite d’information. | 11 | ☐ | |
| HOS-R-02 | **Constater un agrément / débloquer des fonds** | Chercher ces actions. | Absentes ; appel direct refusé (403). | 18 | ☐ | |
| HOS-R-03 | **Modifier le catalogue ou inscrire un apprenant** | Chercher les boutons de création. | Absents ; appel direct refusé. | 19, 22 | ☐ | |
| HOS-R-04 | **Personnel** | Chercher « Personnel ». | Absent (réservé à la RH, à la Direction et au Super administrateur). | 26 | ☐ | |

## 6. Portée des données
Portée **Équipe** (lui et ses subordonnés directs, un seul niveau) ; **Tous** en lecture sur opportunités, ambassadeurs, programmes et sessions. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

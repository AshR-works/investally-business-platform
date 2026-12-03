# Cahier de recette — Direction

| | |
|---|---|
| **Profil** | Direction (`DIRECTION`) |
| **Compte de test** | `direction@demo.investally.test` |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Supervision en **lecture** de tout le CRM (consulter, télécharger, exporter). Ne crée ni ne modifie rien dans le métier.

## 2. Préconditions
- Jeu de démonstration chargé.
- Le compte est lié à une fiche employé (pour tester « Mes absences »).
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (19)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
- Entreprises (T)
- Contacts (T)
- Opportunités (T)
- Offres (T)
- Agréments (T)
- Relances (T)
- Agenda (T)
- Ambassadeurs (T)
- Catalogue (T)
- Sessions de formation (T)
- Inscriptions (T)
- Apprenants (T)
- Commissions (T)
- Annuaire (T)
- Organigramme (T)
- Personnel (T)
- Mes absences (T)
- Absences à valider (O)
- Calendrier d’équipe (T)

**Modules absents (4)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- Soldes de congé
- Paramètres des congés
- Utilisateurs
- Droits

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| DIR-A-01 | **Hub de la Direction** | Ouvrir la Vue d’ensemble. | Modules du CRM, d’Investudy, Commissions et Ressources humaines proposés ; **ni Utilisateurs, ni Droits**. | 09 | ☐ | |
| DIR-A-02 | **Entreprises : tout voir** | Ouvrir « Entreprises » puis une fiche. | Toutes les entreprises, tous les responsables ; fiche 360° complète (contacts, offres, relances, agréments, documents). | 10, 11 | ☐ | |
| DIR-A-03 | **Exporter** | Exporter le tableau des entreprises et une fiche ; exporter les opportunités. | Exports disponibles (la Direction fait partie des rares profils autorisés à exporter). | 10, 11, 16 | ☐ | |
| DIR-A-04 | **Pipeline en lecture** | Ouvrir « Opportunités », puis le détail d’une opportunité. | Toutes les opportunités visibles, **sans** bouton avancer, clore ou forcer. | 16 | ☐ | |
| DIR-A-05 | **Offres, relances, agenda, agréments, ambassadeurs, commissions** | Parcourir chaque module. | Tout est lisible ; aucune action de création, modification, annulation ou paiement n’est proposée. | 13 à 15, 17, 18 | ☐ | |
| DIR-A-06 | **Investudy en lecture** | Ouvrir Catalogue, Sessions, Inscriptions, Apprenants, fiche d’une session. | Tout est lisible ; aucun bouton de création, d’inscription, de confirmation ou d’annulation. | 19 à 23 | ☐ | |
| DIR-A-07 | **Documents : lire et télécharger** | Sur une fiche, ouvrir et télécharger un document. | Possible ; ni dépôt, ni nouvelle version, ni suppression. | 11 | ☐ | |
| DIR-A-08 | **Personnel en lecture** | Ouvrir « Personnel » et une fiche d’employé. | Toutes les fiches lisibles ; pas de bouton créer, modifier, archiver. | 26, 27 | ☐ | |
| DIR-A-09 | **Absences : voir toutes les demandes** | Ouvrir « Absences à valider » et « Calendrier d’équipe ». | La Direction **voit toutes les demandes** ; elle ne valide que celles de ses collaborateurs directs. | 29, 30 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| DIR-R-01 | **Créer une entreprise** | Chercher le bouton « Nouvelle entreprise » ; appeler directement l’écran de création si possible. | Aucun bouton ; toute tentative directe est refusée (403). | 10 | ☐ | |
| DIR-R-02 | **Modifier ou archiver une entreprise** | Ouvrir une fiche. | Aucune action de modification, d’archivage ou de réattribution. | 11 | ☐ | |
| DIR-R-03 | **Paramétrer les congés / soldes** | Chercher « Soldes de congé » et « Paramètres des congés ». | Modules absents du menu ; adresse tapée à la main : accès refusé. | 31, 32 | ☐ | |
| DIR-R-04 | **Administration** | Chercher « Utilisateurs » et « Droits ». | Absents ; accès direct refusé. | 08 | ☐ | |

## 6. Portée des données
Portée **Tous en lecture** ; portée Propre pour les congés demandés et validés. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

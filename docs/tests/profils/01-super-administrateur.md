# Cahier de recette — Super administrateur

| | |
|---|---|
| **Profil** | Super administrateur (`SUPER_ADMIN`) |
| **Compte de test** | Compte Super administrateur local (fichier `superadmin-account.json` hors dépôt) |
| **Version** | 1.0 — 2026-11-11 |
| **Testeur** | |
| **Date d’exécution** | |
| **Résultat global** | ☐ Conforme ☐ Conforme avec réserves ☐ Non conforme |
| **Sources** | [RBAC](../../RBAC.md) § 3 et 4, `apps/crm-web/lib/modules.ts`, fiches d’interface (colonne « Fiche »), [socle commun](00-socle-commun.md) |

*Application de la [charte de tests](../../CHARTE-DE-TESTS.md). Les cas décrivent ce que le profil **doit pouvoir faire** et ce qui doit lui être **refusé**. Pour le détail pas à pas d’un écran, rejouer la fiche d’interface indiquée. Cocher, dater, signer ; tout écart devient un défaut.*

## 1. Rôle
Accès complet au CRM : administration, métier, audit et tableaux de bord. Compte à très haut risque : seul profil qui gère les comptes et les rôles ; toutes ses actions sont auditées.

## 2. Préconditions
- Au moins **deux** comptes Super administrateur existent (règle de continuité).
- Jeu de démonstration chargé : entreprises, offres, agréments, commissions, sessions, personnel.
- Pile locale lancée (`node scripts/local-stack.mjs --demo`) ; base jetable ; aucune donnée réelle ; mot de passe lu dans le fichier local des comptes de démonstration (jamais dans ce document).
- Le [socle commun](00-socle-commun.md) est exécuté avec ce compte (cases SOC-01 à SOC-16) : le résultat est reporté en section 7.

## 3. Modules attendus sur le hub
**Modules proposés (23)** — la portée du droit principal est entre parenthèses (O = propres, E = équipe, T = tous) :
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
- Absences à valider (T)
- Calendrier d’équipe (T)
- Soldes de congé (T)
- Paramètres des congés (T)
- Utilisateurs (T)
- Droits (T)

**Modules absents (0)** — ne doivent ni apparaître au menu ni répondre à une adresse tapée à la main :
- *(aucun : tous les modules livrés sont proposés)*

*Les modules non livrés (Facturation et paiements, Fiscalité, Stocks, Reporting, Sécurité) apparaissent en « À venir » pour tous.*

## 4. Ce que le profil doit pouvoir faire
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| SA-A-01 | **Hub complet** | Ouvrir la Vue d’ensemble. | Les 23 modules livrés sont proposés, **y compris Utilisateurs et Droits**. | 09 | ☐ | |
| SA-A-02 | **Inviter un utilisateur** | « Utilisateurs » → créer un compte avec une adresse et un rôle. | Invitation créée (lien dans le journal local) ; l’utilisateur passe de « Invitation en attente » à « Actif » après activation. | 08, 05 | ☐ | |
| SA-A-03 | **Attribuer ou retirer un rôle** | Choisir un utilisateur **autre que soi**, changer son rôle. | Second facteur **récent** exigé (fenêtre de confirmation) ; changement tracé (`ROLE_CHANGE`) ; l’utilisateur voit ses nouveaux modules à sa prochaine requête. | 08 | ☐ | |
| SA-A-04 | **Réinitialiser le MFA / le mot de passe d’un autre** | Utilisateur concerné → réinitialiser le second facteur, puis le mot de passe. | Action possible, auditée ; l’utilisateur doit se reconfigurer à la connexion suivante. | 08 | ☐ | |
| SA-A-05 | **Désactiver puis réactiver un compte** | Désactiver un compte actif ; tenter de s’y connecter ; réactiver. | Compte « Désactivé » : connexion refusée, sessions fermées ; réactivation possible. | 08 | ☐ | |
| SA-A-06 | **Droits en lecture seule** | Ouvrir « Droits ». | Rôles regroupés par famille avec l’aperçu des droits et leur portée ; **aucune modification possible** à l’écran. | 08 (S3.8) | ☐ | |
| SA-A-07 | **Entreprises : cycle complet** | Créer, modifier, archiver une entreprise ; **réattribuer** son responsable ; exporter une fiche. | Toutes les actions disponibles ; la réattribution exige un second facteur récent ; l’archivage rend la fiche en lecture seule. | 10, 11 | ☐ | |
| SA-A-08 | **Pipeline : gagner, perdre, forcer** | Faire avancer une opportunité, la clore « gagnée », en clore une autre « perdue », utiliser le forçage (override). | Les trois actions sont disponibles (la clôture « gagnée » est réservée aux Responsable commercial et Super administrateur). | 16 | ☐ | |
| SA-A-09 | **Offres, décharges, relances, agenda** | Créer et retirer une offre, joindre une décharge, créer et terminer une relance, créer et annuler un rendez-vous et une visite. | Toutes les actions disponibles sur **toutes** les entreprises. | 13, 14, 15 | ☐ | |
| SA-A-10 | **Agréments et commissions** | Créer un agrément, l’annuler, le « constater » ; gérer, débloquer et payer une commission. | Toutes les actions disponibles (le déblocage et le constat sont aussi ouverts à la Finance). | 11, 18 | ☐ | |
| SA-A-11 | **Ambassadeurs et facilitateurs** | Créer et modifier un ambassadeur ; créer un facilitateur. | Disponible sur tous les enregistrements. | 17 | ☐ | |
| SA-A-12 | **Investudy : catalogue et sessions** | Créer, modifier, archiver un programme ; planifier, ouvrir, reporter, annuler, clôturer une session. | Toutes les actions disponibles. | 19, 20, 23 | ☐ | |
| SA-A-13 | **Investudy : apprenants et inscriptions** | Créer et supprimer (logiquement) un apprenant ; inscrire, confirmer, annuler, replacer. | Toutes les actions disponibles ; règles métier respectées (agrément, plafond, session complète). | 21, 22 | ☐ | |
| SA-A-14 | **Documents d’une fiche** | Sur une fiche d’entreprise : joindre un document, en déposer une nouvelle version, le télécharger, le supprimer. | Disponible sur toutes les fiches ; versions conservées. | 11 | ☐ | |
| SA-A-15 | **Ressources humaines : gestion** | Créer, modifier, archiver une fiche du personnel ; ouvrir « Soldes de congé » et « Paramètres des congés ». | Tout est disponible ; chaque changement de paramètre est audité. | 26, 27, 31, 32 | ☐ | |
| SA-A-16 | **Journal d’audit : intangible** | Chercher dans l’interface une action de modification ou de suppression du journal. | Aucune n’existe (module « Sécurité » en « À venir ») ; le journal n’est ni modifiable ni supprimable, même par le Super administrateur. | RBAC § 5 | ☐ | |

## 5. Ce qui doit être refusé
| N° | Scénario | Étapes | Résultat attendu | Fiche | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|---|
| SA-R-01 | **Modifier son propre rôle** | Sur sa propre ligne dans « Utilisateurs », tenter de changer ses rôles. | Refusé avec un message ; aucun changement. | 08 | ☐ | |
| SA-R-02 | **Changement de rôle sans second facteur récent** | Laisser expirer la vérification récente puis changer un rôle. | Le second facteur est redemandé ; sans lui, rien ne change. | 08 | ☐ | |
| SA-R-03 | **Action sensible tracée** | Après les cas ci-dessus, consulter la trace d’audit (requête de contrôle `docs/base-de-donnees/verifications.sql`). | Les changements de rôle, réinitialisations et désactivations apparaissent avec acteur, cible, ancienne et nouvelle valeur. |  | ☐ | |

## 6. Portée des données
Portée **Tous** sur l’ensemble des modules. Un objet hors de la portée répond comme un objet **inexistant** (« introuvable »), jamais « interdit » (contrat anti-IDOR).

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

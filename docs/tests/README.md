# Fiches de test

*Application de la [charte de tests](../CHARTE-DE-TESTS.md) : une fiche par **interface** (écran) et une fiche par **session** (lot). Elles servent à la recette utilisateur et à la non-régression.*

## Comment s'en servir
1. **Avant une validation** : ouvrir les fiches de la session et des écrans concernés, les rejouer avec les rôles indiqués, cocher, dater, signer.
2. **Après un changement d'écran** : rejouer sa fiche d'interface en entier (non-régression).
3. **Un écart** : le noter dans la section « Écarts constatés » de la fiche ; il devient un défaut (charte, § 10).
4. **Mise à jour** : un lot qui modifie un écran met à jour sa fiche d'interface ; la fiche de session d'un nouveau lot est créée à partir de sa recette (`docs/SPRINT-*-RECETTE.md`).

## Fiches d'interface (79)

| N° | Écran | Route | Lots | Dernière exécution |
|---|---|---|---|---|
| 01 | [Connexion](interfaces/01-connexion.md) | `/login` | S3.1, S3.4, H2a, S3.7 | |
| 02 | [Second facteur (MFA)](interfaces/02-second-facteur.md) | `/mfa` | S3.2, S3.4, H2a, S3.7 | |
| 03 | [Mot de passe oublié](interfaces/03-mot-de-passe-oublie.md) | `/forgot-password` | S3.5, H2a | |
| 04 | [Nouveau mot de passe](interfaces/04-nouveau-mot-de-passe.md) | `/reset-password` | S3.5, H2a, S3.7 | |
| 05 | [Activation d'une invitation](interfaces/05-activation-invitation.md) | `/invitation` | S3.3, S3.4, H2a, S3.7 | |
| 06 | [Mon compte](interfaces/06-mon-compte.md) | `/account` | S3.4, S3.7 | |
| 07 | [Sessions et connexions](interfaces/07-sessions-et-connexions.md) | `/account/sessions` | H2b | |
| 08 | [Administration des utilisateurs](interfaces/08-administration-utilisateurs.md) | `/admin/users` | S3.3, S3.4, S3.8 | |
| 09 | [Vue d'ensemble (hub)](interfaces/09-vue-d-ensemble.md) | `/` | H1 | |
| 10 | [Entreprises (tableau)](interfaces/10-entreprises.md) | `/companies` | S1, H1b, S4.0, S4.1b, S4.3b, S4.3c | |
| 11 | [Fiche d'une entreprise](interfaces/11-fiche-entreprise.md) | `/companies/[id]` | S3.6, S4.0, S4.0c, S4.1a, S4.2a–d, S4.3a–c, S4.4a, S4.4a-bis | |
| 12 | [Contacts](interfaces/12-contacts.md) | `/contacts` | S4.1a | |
| 13 | [Offres](interfaces/13-offres.md) | `/offers` | S4.2a, S4.2b | |
| 14 | [Relances](interfaces/14-relances.md) | `/followups` | S4.2c | |
| 15 | [Agenda (rendez-vous et visites)](interfaces/15-agenda.md) | `/agenda` | S4.2d, S4.3c | |
| 16 | [Opportunités (pipeline)](interfaces/16-opportunites.md) | `/opportunities` | S4.3a, S4.3b, S4.3c | |
| 17 | [Ambassadeurs](interfaces/17-ambassadeurs.md) | `/ambassadors` | S4.4b | |
| 18 | [Commissions](interfaces/18-commissions.md) | `/commissions` | S4.4c | |
| 19 | [Catalogue de formation](interfaces/19-catalogue-formation.md) | `/training` | S5.1 | |
| 20 | [Sessions de formation](interfaces/20-sessions-formation.md) | `/training/sessions` | S5.2a | |
| 21 | [Apprenants](interfaces/21-apprenants.md) | `/training/learners` | S5.2b | |
| 22 | [Inscriptions](interfaces/22-inscriptions.md) | `/training/enrollments` | S5.2b | |
| 23 | [Fiche d'une session](interfaces/23-fiche-session.md) | `/training/sessions/[id]` | S5.2b | |
| 24 | [Annuaire du personnel](interfaces/24-annuaire.md) | `/hr` | RH-1b | |
| 25 | [Organigramme](interfaces/25-organigramme.md) | `/hr/org-chart` | RH-1b | |
| 26 | [Personnel](interfaces/26-personnel.md) | `/hr/employees` | RH-1b | |
| 27 | [Fiche d'un employé](interfaces/27-fiche-employe.md) | `/hr/employees/[id]` | RH-1b | |
| 28 | [Mes absences](interfaces/28-mes-absences.md) | `/hr/leave` | RH-2b, RH-2c | |
| 29 | [Absences à valider](interfaces/29-absences-a-valider.md) | `/hr/leave/approvals` | RH-2b, RH-2c | |
| 30 | [Calendrier d'équipe](interfaces/30-calendrier-d-equipe.md) | `/hr/leave/calendar` | RH-2b, RH-2c | |
| 31 | [Soldes de congé](interfaces/31-soldes-de-conge.md) | `/hr/leave/balances` | RH-2b, RH-2c | |
| 32 | [Paramètres des congés](interfaces/32-parametres-des-conges.md) | `/hr/leave/settings` | RH-2b, RH-2c | |
| 33 | [Exports d'administration](interfaces/33-exports-d-administration.md) | `/admin/exports` | Lot C | |
| 34 | [Contrats](interfaces/34-contrats.md) | `/hr/contracts` | RH-3c, RH-3d | |
| 35 | [Contrats à échéance](interfaces/35-contrats-a-echeance.md) | `/hr/contracts/deadlines` | RH-3c, RH-3d | |
| 36 | [Parcours](interfaces/36-parcours.md) | `/hr/journeys` | RH-3c, RH-3d | |
| 37 | [Un parcours](interfaces/37-un-parcours.md) | `/hr/journeys/[id]` | RH-3c, RH-3d | |
| 38 | [Modèles de parcours](interfaces/38-modeles-de-parcours.md) | `/hr/journeys/templates` | RH-3c, RH-3d | |
| 39 | [Présences](interfaces/39-presences.md) | `/hr/presences` | RH-4b, RH-4c | |
| 40 | [Présences (application RH)](interfaces/40-presences-application-rh.md) | `/presences` (`apps/hr-web`) | RH-5b | |
| 41 | [Fiche d'un contact](interfaces/41-fiche-contact.md) | `/contacts/[id]` | N3 | |
| 42 | [Fiche d'une offre](interfaces/42-fiche-offre.md) | `/offers/[id]` | N3, N5b, exports selon la charte | |
| 43 | [Fiche d'une opportunité](interfaces/43-fiche-opportunite.md) | `/opportunities/[id]` | N3 | |
| 44 | [Agréments](interfaces/44-agrements.md) | `/approvals` | N4 | |
| 45 | [Fiche d'un agrément](interfaces/45-fiche-agrement.md) | `/approvals/[id]` | N4 | |
| 46 | [Fiche d'un ambassadeur](interfaces/46-fiche-ambassadeur.md) | `/ambassadors/[id]` | N3, N5a | |
| 47 | [Suggestions d'ambassadeur](interfaces/47-suggestions-d-ambassadeur.md) | `/ambassadors/suggestions` | S5.3c | |
| 48 | [Fiche d'un apprenant](interfaces/48-fiche-apprenant.md) | `/training/learners/[id]` | N5b, Lot B | |
| 49 | [Seuils d'éligibilité](interfaces/49-seuils-d-eligibilite.md) | `/training/thresholds` | S5.3b | |
| 50 | [Droits (administration)](interfaces/50-droits.md) | `/admin/rights` | N6 | |
| 51 | [Connexion (application RH)](interfaces/51-connexion-application-rh.md) | `/login` (`apps/hr-web`) | Jet RH | |
| 52 | [Second facteur (application RH)](interfaces/52-second-facteur-application-rh.md) | `/mfa` (`apps/hr-web`) | Jet RH | |
| 53 | [Mot de passe oublié (application RH)](interfaces/53-mot-de-passe-oublie-application-rh.md) | `/forgot-password` (`apps/hr-web`) | Jet RH | |
| 54 | [Nouveau mot de passe (application RH)](interfaces/54-nouveau-mot-de-passe-application-rh.md) | `/reset-password` (`apps/hr-web`) | Jet RH | |
| 55 | [Activation d'une invitation (application RH)](interfaces/55-activation-invitation-application-rh.md) | `/invitation` (`apps/hr-web`) | Jet RH | |
| 56 | [Annuaire (application RH)](interfaces/56-annuaire-application-rh.md) | `/` (`apps/hr-web`) | Jet RH, RH-5a | |
| 57 | [Personnel (application RH)](interfaces/57-personnel-application-rh.md) | `/employees` (`apps/hr-web`) | Jet RH, RH-5a | |
| 58 | [Fiche d'un employé (application RH)](interfaces/58-fiche-employe-application-rh.md) | `/employees/[id]` (`apps/hr-web`) | Jet RH, RH-5a | |
| 59 | [Organigramme (application RH)](interfaces/59-organigramme-application-rh.md) | `/org-chart` (`apps/hr-web`) | Jet RH, RH-5a | |
| 60 | [Mes absences (application RH)](interfaces/60-mes-absences-application-rh.md) | `/leave` (`apps/hr-web`) | Jet RH, RH-5c | |
| 61 | [Absences à valider (application RH)](interfaces/61-absences-a-valider-application-rh.md) | `/leave/approvals` (`apps/hr-web`) | Jet RH, RH-5a | |
| 62 | [Calendrier d'équipe (application RH)](interfaces/62-calendrier-d-equipe-application-rh.md) | `/leave/calendar` (`apps/hr-web`) | Jet RH, RH-5a | |
| 63 | [Soldes de congé (application RH)](interfaces/63-soldes-de-conge-application-rh.md) | `/leave/balances` (`apps/hr-web`) | Jet RH, RH-5c | |
| 64 | [Paramètres des congés (application RH)](interfaces/64-parametres-des-conges-application-rh.md) | `/leave/settings` (`apps/hr-web`) | Jet RH, RH-5c | |
| 65 | [Avertissement d'inactivité (application RH)](interfaces/65-inactivite-application-rh.md) | toutes les pages (`apps/hr-web`) | CPT-3a | |
| 66 | [Utilisateurs (Administration)](interfaces/66-utilisateurs-administration.md) | `/` (`apps/admin-web`) | CPT-3b | |
| 67 | [Droits (Administration)](interfaces/67-droits-administration.md) | `/rights` (`apps/admin-web`) | CPT-3b | |
| 68 | [Exports d'administration (Administration)](interfaces/68-exports-administration.md) | `/exports` (`apps/admin-web`) | CPT-3b | |
| 69 | [Demandes de validation à deux (Administration)](interfaces/69-demandes-administration.md) | `/requests` (`apps/admin-web`) | CPT-4a | |
| 70 | [Supervision et compte de secours (Administration)](interfaces/70-supervision-administration.md) | `/supervision` (`apps/admin-web`) | CPT-4b | |
| 71 | [Connexion et accueil (Finance)](interfaces/71-accueil-finance.md) | `/login`, `/mfa`, `/` (`apps/finance-web`) | R1a-1, R1b à R1d (menu), G-c | 2026-12-20 (en partie) |
| 72 | [« Mon compte » des plateformes séparées](interfaces/72-mon-compte-plateformes.md) | `/compte` (RH, Administration, Finance) | D107 | |
| 73 | [Plan de comptes (Finance)](interfaces/73-plan-comptable-finance.md) | `/plan-comptable` (`apps/finance-web`) | R1b-1 | |
| 74 | [Société et exercices (Finance)](interfaces/74-exercices-finance.md) | `/exercices` (`apps/finance-web`) | R1b-2 | |
| 75 | [Écritures (Finance)](interfaces/75-ecritures-finance.md) | `/ecritures` (`apps/finance-web`) | R1c-1, R1c-2, R1f-1, RAF-1 | |
| 76 | [Éditions (Finance)](interfaces/76-editions-finance.md) | `/editions` (`apps/finance-web`) | R1d, R1d-2, RAF-2 | |
| 77 | [Codes de taxe (Finance)](interfaces/77-codes-taxe-finance.md) | `/taxes` (`apps/finance-web`) | R1e-1b | 2026-12-18 (en partie) |
| 78 | [Sociétés du groupe (Finance)](interfaces/78-societes-du-groupe-finance.md) | `/societes` (`apps/finance-web`) | G-b | 2026-12-20 (en partie) |
| 79 | [Modèles d’écritures (Finance)](interfaces/79-modeles-ecritures-finance.md) | `/modeles` (`apps/finance-web`) | Modèles d’écritures (D130) | 2026-12-20 (en partie) |
| 80 | [Page introuvable (plateformes)](interfaces/80-page-introuvable.md) | adresse inconnue (`apps/web`, `apps/finance-web`, `apps/hr-web`, `apps/admin-web`) | Page introuvable commune | 2026-12-21 (en partie) |
| 81 | [Tableau de bord Finance](interfaces/81-tableau-de-bord-finance.md) | `/tableau-de-bord` (`apps/finance-web`) | R1h (D134) | à jouer |

## Fiches de session (76)

| Session | Intitulé | Étiquette | Vérifications | Dernière exécution |
|---|---|---|---|---|
| [s1](sessions/s1.md) | Sprint 1 — Plan de recette (validation avant clôture) | `s1-validated` | 29 | |
| [s2](sessions/s2.md) | Sprint 2 — Plan de recette (Sécurité et données Core du CRM) | `s2-validated` | 27 | |
| [s3-1](sessions/s3-1.md) | Sprint 3.1 — Authentification (périmètre et plan de recette) | `s3-1-validated` | 28 | |
| [s3-2](sessions/s3-2.md) | Sprint 3.2 — MFA, e-mail Microsoft 365 et premier SuperAdmin (périmètre et plan de recette) | `s3-2-validated` | 38 | |
| [s3-3](sessions/s3-3.md) | Sprint 3.3 — Autorisation, administration des comptes et invitations (périmètre et plan de recette) | `s3-3-validated` | 35 | |
| [s3-4](sessions/s3-4.md) | Sprint 3.4 — Front de base : connexion, MFA, invitation, administration, mon compte (périmètre et plan de recette) | `s3-4-validated` | 39 | |
| [s3-5](sessions/s3-5.md) | Sprint 3.5 — « Mot de passe oublié », commentaires du code et livrables (périmètre et plan de recette) | `s3-5-validated` | 36 | |
| [a11y-1](sessions/a11y-1.md) | Accessibilité 1 — vérification « lecteurs d'écran » | `a11y-1-validated` | 0 | |
| [correctifs-1](sessions/correctifs-1.md) | Correctifs de recette n° 1 : téléphones, fenêtres, barres de défilement, tableaux | `correctifs-1-validated` | 7 | |
| [h1](sessions/h1.md) | H1 et H1b — Habillage, hub et composants de données | `h1-validated`, `h1b-validated` | 8 | |
| [h2a](sessions/h2a.md) | H2a — Écrans d'accès au nouveau style | `h2a-validated` | 12 | |
| [h2b](sessions/h2b.md) | H2b — Sessions et historique des connexions | `h2b-validated` | 2 | |
| [idor](sessions/idor.md) | Contrat anti-IDOR | `idor-validated` | 5 | |
| [jeu-de-donnees](sessions/jeu-de-donnees.md) | Jeu de données de démonstration (module commercial) | `jeu-de-donnees-validated` | 7 | |
| [s3-6](sessions/s3-6.md) | S3.6 — Documents | `s3-6-validated` | 7 | |
| [s3-7](sessions/s3-7.md) | S3.7 — UX de l'authentification | `s3-7-validated` | 3 | |
| [s3-8](sessions/s3-8.md) | S3.8 — Rôles et permissions (UX-02) | `s3-8-validated` | 7 | |
| [s4-0](sessions/s4-0.md) | S4.0 — Fiche d'entreprise : facilitateur et commission | `s4-0-validated` | 6 | |
| [s4-0b](sessions/s4-0b.md) | S4.0 (retours de tests) — fenêtres, champs en surbrillance, pays | `s4-0b-validated` | 6 | |
| [s4-0c](sessions/s4-0c.md) | S4.0 (suite) — modifier et exporter une fiche d'entreprise | `s4-0c-validated` | 5 | |
| [s4-1a](sessions/s4-1a.md) | S4.1a — contacts des entreprises | `s4-1a-validated` | 8 | |
| [s4-1b](sessions/s4-1b.md) | S4.1b — tableau des entreprises (filtres, tri, effectifs, colonnes) | `s4-1b-validated` | 6 | |
| [s4-2a](sessions/s4-2a.md) | S4.2a — offres faites aux entreprises | `s4-2a-validated` | 8 | |
| [s4-2b](sessions/s4-2b.md) | S4.2b — décharges signées des offres | `s4-2b-validated` | 7 | |
| [s4-2c](sessions/s4-2c.md) | S4.2c — relances des offres | `s4-2c-validated` | 8 | |
| [s4-2d](sessions/s4-2d.md) | S4.2d — agenda : rendez-vous et visites | `s4-2d-validated` | 9 | |
| [s4-3a](sessions/s4-3a.md) | S4.3a — opportunités : le pipeline commercial | `s4-3a-validated` | 6 | |
| [s4-3b](sessions/s4-3b.md) | S4.3b — statuts d'entreprise, responsable, fiche 360° | `s4-3b-validated` | 8 | |
| [s4-3c](sessions/s4-3c.md) | S4.3c — valeur des opportunités et lien rendez-vous ↔ opportunité | `s4-3c-validated` | 7 | |
| [s4-4a-bis](sessions/s4-4a-bis.md) | S4.4a-bis — agréments : demandé, payeur tiers, constat par la Finance ; second facteur à la réattribution | `s4-4a-bis-validated` | 7 | |
| [s4-4a](sessions/s4-4a.md) | S4.4a — agréments : la promesse de paiement signée | `s4-4a-validated` | 8 | |
| [s4-4b](sessions/s4-4b.md) | S4.4b — ambassadeurs : clients ou apprenants devenus relais commerciaux | `s4-4b-validated` | 9 | |
| [s4-4c](sessions/s4-4c.md) | S4.4c — commissions des facilitateurs à verser | `s4-4c-validated` | 11 | |
| [s5-1](sessions/s5-1.md) | S5.1 — catalogue Investudy | `s5-1-validated` | 11 | |
| [s5-2a](sessions/s5-2a.md) | S5.2a — sessions de formation | `s5-2a-validated` | 14 | |
| [s5-2b](sessions/s5-2b.md) | S5.2b — apprenants et inscriptions | — | 12 | |
| [rh-1](sessions/rh-1.md) | RH-1 — annuaire du personnel (RH légère) | — | 12 | |
| [rh-2](sessions/rh-2.md) | RH-2 — absences et congés | `rh-2a-validated`, `rh-2b-validated` | 12 | |
| [lot-b](sessions/lot-b.md) | Lot B — apprenant étudiant ou particulier | `lot-b-validated` | 11 | |
| [lot-c](sessions/lot-c.md) | Lot C — exports d'administration | `lot-c-validated` | 10 | |
| [rh-3](sessions/rh-3.md) | RH-3 — contrats et parcours | `rh-3a-validated`, `rh-3b-validated` | 15 | |
| [rh-4](sessions/rh-4.md) | RH-4 — présences déclaratives | `rh-4a-validated`, `rh-4b-validated` | 14 | |
| [rh-5](sessions/rh-5.md) | RH-5 — manager d'équipe, présences dans l'application RH, congés à 30 jours | `rh-5a-validated`, `rh-5b-validated` | 10 | |
| [s5-3a](sessions/s5-3a.md) | S5.3a — clôture de session et présences aux séances | — | 14 | |
| [s5-3b](sessions/s5-3b.md) | S5.3b — évaluations et seuils d'éligibilité | — | 13 | |
| [s5-3c](sessions/s5-3c.md) | S5.3c — certificats, attestations et suggestion d'ambassadeur | — | 15 | |
| [jet-rh](sessions/jet-rh.md) | Jet RH — lancer les différentes versions (CRM, D, A, développement, compilation, qualité) | — | 7 | |
| [cpt-0](sessions/cpt-0.md) | CPT-0 — socle commun du lot des comptes | `cpt-0-validated` | 7 | |
| [cpt-1](sessions/cpt-1.md) | CPT-1 — service des comptes | `cpt-1-validated` | 14 | |
| [cpt-2](sessions/cpt-2.md) | CPT-2 — API RH séparée | `cpt-2-validated` | 17 | |
| [cpt-3a](sessions/cpt-3a.md) | CPT-3a — application RH sur les nouvelles API, avertissement d'inactivité | `cpt-3a-validated` | 11 | |
| [cpt-3b](sessions/cpt-3b.md) | CPT-3b — application Administration | `cpt-3b-validated` | 9 | |
| [cpt-4a](sessions/cpt-4a.md) | CPT-4a — administration séparée et validation à deux | `cpt-4a-validated` | 13 | |
| [cpt-4b](sessions/cpt-4b.md) | CPT-4b — supervision et compte de secours | `cpt-4b-validated` | 14 | |
| [fin-r1a1](sessions/fin-r1a1.md) | R1a-1 — squelette de la plateforme Finance | `fin-r1a1-validated` | 19 | |
| [fin-r1a2](sessions/fin-r1a2.md) | R1a-2 — schéma comptable et garanties en base | `fin-r1a2-validated` | 13 | |
| [fin-r1b1](sessions/fin-r1b1.md) | R1b-1 — plan de comptes provisoire | `r1b1-validated` | 11 | |
| [fin-r1b2](sessions/fin-r1b2.md) | R1b-2 — dossier et exercices | `r1b2-validated` | 10 | |
| [fin-r1c1](sessions/fin-r1c1.md) | R1c-1 — journaux et brouillons d'écriture | `r1c1-validated` | 10 | |
| [fin-r1c2](sessions/fin-r1c2.md) | R1c-2 — validation des pièces et contrepassation | `r1c2-validated` | 10 | |
| [fin-r1d](sessions/fin-r1d.md) | R1d — éditions comptables (balance, grand livre, journal, CSV) | `r1d-validated` | 9 | |
| [fin-r1d2](sessions/fin-r1d2.md) | R1d-2 — exports PDF et Excel des éditions | `r1d2-validated` | 8 | |
| [fin-r1e1](sessions/fin-r1e1.md) | R1e-1 — codes de taxe et versions datées (base, import, API) | `r1e1-validated` | 10 | |
| [fin-r1e1b](sessions/fin-r1e1b.md) | R1e-1b — écran des codes de taxe en lecture seule | `r1e1b-validated` | 6 | 2026-12-18 |
| [fin-r1e2a](sessions/fin-r1e2a.md) | R1e-2a — taxe portée par les lignes d'écriture (base et API) | `r1e2a-validated` | 8 | 2026-12-18 |
| [fin-r1e2b](sessions/fin-r1e2b.md) | R1e-2b — saisie de la ligne de taxe à l'écran | `r1e2b-validated` | 7 | 2026-12-20 |
| [fin-r1e3](sessions/fin-r1e3.md) | R1e-3 — tenue des codes de taxe et tolérance réglable | `r1e3-validated` | 7 | 2026-12-20 |
| [fin-r1f1](sessions/fin-r1f1.md) | R1f-1 — saisie rapide des pièces | `r1f1-validated` | 6 | 2026-12-20 |
| [fin-ga](sessions/fin-ga.md) | G-a — groupe Investally : rattachement et habilitations | `ga-validated` | 8 | 2026-12-21 |
| [fin-gb](sessions/fin-gb.md) | G-b — sociétés du groupe : création, fiche d'identité, habilitations à l'écran | `gb-validated` | 10 | 2026-12-20 |
| [fin-raf1](sessions/fin-raf1.md) | RAF-1 — rôle du RAF et « Corriger la pièce » | `raf1-validated` | 7 | 2026-12-20 |
| [fin-raf2](sessions/fin-raf2.md) | RAF-2 — éditions provisoires avec les brouillons | `raf2-validated` | 6 | 2026-12-20 |
| [fin-gc](sessions/fin-gc.md) | G-c — choix de la société et accueil Finance | `gc-validated` | 7 | 2026-12-20 |
| [fin-modeles](sessions/fin-modeles.md) | Modèles d’écritures partagés par société | `modeles-validated` | 7 | 2026-12-20 |
| [fin-pile-recette](sessions/fin-pile-recette.md) | Pile de recette de la Finance (séance avec le RAF) | — | 8 | 2026-12-21 |
| [rejeu-2026-11-27](sessions/rejeu-2026-11-27.md) | Rejeu isolé des suites `idor-contract` et `seed-demo` (2026-11-27) | — | — | 2026-11-27 |

## Remarques
- Les fiches de session sont **dérivées des recettes** : en cas de doute, la recette fait foi. Celles des premiers sprints (S1 à S3.5) sont surtout des tests automatisés ; leurs « vérifications » rappellent ce que chaque contrôle prouve.
- Les fiches d'interface ne couvrent que les écrans **existants** ; les modules à venir (Fiscalité, Stocks, Reporting, Assets) n'ont pas encore de fiche. La Finance a ses fiches 71 et 73 à 76 ; ses écrans n'ont **pas encore été joués dans le navigateur** (colonnes « Résultat » à remplir).
- Pour jouer les fiches de la Finance en local : [TESTER-EN-LOCAL.md](../TESTER-EN-LOCAL.md), section « Ce qu'on peut essayer dans la Finance ».
- Les captures et résultats d'accessibilité sont dans `docs/accessibilite/`.

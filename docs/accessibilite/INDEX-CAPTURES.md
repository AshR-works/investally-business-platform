# Index des captures d'écran

*Mis à jour le 2026-12-11. Une série est prise entre les grandes releases ([charte de tests](../CHARTE-DE-TESTS.md), § 8). Les captures de l'interface réelle sont rangées **un dossier par lot** dans `docs/accessibilite/<lot>-captures/`. Les captures du système de conception (prototype) restent dans `docs/design/screens/` et `docs/design/releases/` (v0.4.1, 2026-10-21).*

## Comment elles ont été prises (série du 2026-12-08)
- **Pile locale jetable** : `node scripts/local-stack.mjs --seed=demo --avec-rh`, dans un dossier temporaire distinct de la pile habituelle, sur `main` à `7d6cc31` (après RH-5c). Aucune vraie base, aucune donnée réelle du personnel : le jeu `demo` est entièrement fictif (entreprises, apprenants, personnel aux noms inventés, domaines `.test`).
- **Navigateur** : Edge sans fenêtre piloté par le protocole DevTools, comme `scripts/a11y-audit.mjs`. Thème clair, mouvements réduits, 1440 px de large. Les pages sont capturées en entier jusqu'à 2600 px de haut ; les fenêtres de dialogue, à la taille de l'écran.
- **Comptes de test du jeu `demo`**, rôle par rôle quand l'écran change selon les droits : `admin@investally.test` (Super administrateur), `commercial@` (Responsable commercial **et** Manager d'équipe, D84), `compte1@` (chargé de compte, collaborateur), `investudy@` (Responsable Investudy), `rh@` (RH). Domaine des comptes : `demo.investally.test`.
- **Données créées pour la capture** : le jeu `demo` ne contient aucune session clôturée. Pour S5.3, les présences, les notes, la clôture et la délivrance ont été saisies **par l'interface** sur la session fictive du 2 au 6 novembre 2026, dans la base jetable. Ces saisies ne sont pas dans le seed.

## Séries antérieures (rappel)
| Lots | Dossiers | Date |
|---|---|---|
| H1, H2a, H2b, S3.6 à S3.8 | `h1-`, `h2a-`, `h2b-`, `s36-`, `s37-`, `s38-captures` | 2026-10-21 au 2026-10-28 |
| S4.0 à S4.4c, correctifs n° 1 | `s40-` à `s44c-captures`, `correctifs-1-captures` | 2026-10-29 au 2026-11-05 |
| S5.1 (catalogue Investudy) | `s51-captures` | 2026-11-06 |

## Série du 2026-12-08 : écrans livrés depuis S5.1
89 captures dans 15 dossiers. La colonne « Fiche » renvoie à la fiche d'écran de `docs/tests/interfaces/` ; numéro de fiche d'écran de test.

### S5.2a : sessions de formation (validé le 2026-11-07), `s52a-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [sessions-liste](s52a-captures/sessions-liste.png) | `/training/sessions` | Responsable Investudy | [20](../tests/interfaces/20-sessions-formation.md) |
| [sessions-dialogue-nouvelle](s52a-captures/sessions-dialogue-nouvelle.png) | Fenêtre « Nouvelle session » | Responsable Investudy | [20](../tests/interfaces/20-sessions-formation.md) |

### S5.2b : apprenants et inscriptions (2026-11-09), `s52b-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [apprenants-liste](s52b-captures/apprenants-liste.png) | `/training/learners` | Responsable Investudy | [21](../tests/interfaces/21-apprenants.md) |
| [inscriptions-liste](s52b-captures/inscriptions-liste.png) | `/training/enrollments` | Responsable Investudy | [22](../tests/interfaces/22-inscriptions.md) |
| [inscriptions-dialogue-nouvelle](s52b-captures/inscriptions-dialogue-nouvelle.png) | Fenêtre « Nouvelle inscription » | Responsable Investudy | [22](../tests/interfaces/22-inscriptions.md) |
| [fiche-session-ouverte-inscrits-en-attente](s52b-captures/fiche-session-ouverte-inscrits-en-attente.png) | `/training/sessions/[id]` | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |

### N1 à N6 : navigation, fiches dédiées, agréments, droits (2026-11-09), `n-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [hub-menu-par-domaines](n-captures/hub-menu-par-domaines.png) | `/`, menu par domaines (N1) | Responsable commercial | [09](../tests/interfaces/09-vue-d-ensemble.md) |
| [menu-domaines-deplie](n-captures/menu-domaines-deplie.png) | Navigation complète dépliée (N1) | Responsable commercial | [09](../tests/interfaces/09-vue-d-ensemble.md) |
| [bandeau-contexte-offres-d-une-entreprise](n-captures/bandeau-contexte-offres-d-une-entreprise.png) | `/offers?companyId=…` (N2) | Responsable commercial | [13](../tests/interfaces/13-offres.md) |
| [bandeau-contexte-opportunites-d-une-entreprise](n-captures/bandeau-contexte-opportunites-d-une-entreprise.png) | `/opportunities?companyId=…` (N2) | Responsable commercial | [16](../tests/interfaces/16-opportunites.md) |
| [fiche-contact](n-captures/fiche-contact.png) | `/contacts/[id]` (N3) | Responsable commercial | [41](../tests/interfaces/41-fiche-contact.md) |
| [fiche-offre](n-captures/fiche-offre.png) | `/offers/[id]` (N3) | Responsable commercial | [42](../tests/interfaces/42-fiche-offre.md) |
| [offre-dialogue-cloner](n-captures/offre-dialogue-cloner.png) | Fenêtre de clonage d'une offre (N5b) | Responsable commercial | [42](../tests/interfaces/42-fiche-offre.md) |
| [fiche-opportunite](n-captures/fiche-opportunite.png) | `/opportunities/[id]` (N3) | Responsable commercial | [43](../tests/interfaces/43-fiche-opportunite.md) |
| [agrements-liste](n-captures/agrements-liste.png) | `/approvals` (N4) | Responsable commercial | [44](../tests/interfaces/44-agrements.md) |
| [fiche-agrement](n-captures/fiche-agrement.png) | `/approvals/[id]` (N4) | Responsable commercial | [45](../tests/interfaces/45-fiche-agrement.md) |
| [fiche-ambassadeur](n-captures/fiche-ambassadeur.png) | `/ambassadors/[id]` (N3) | Responsable commercial | [46](../tests/interfaces/46-fiche-ambassadeur.md) |
| [ambassadeur-dialogue-archiver](n-captures/ambassadeur-dialogue-archiver.png) | Archivage réversible (N5a) | Responsable commercial | [17](../tests/interfaces/17-ambassadeurs.md) |
| [fiche-apprenant](n-captures/fiche-apprenant.png) | `/training/learners/[id]` (N5b) | Responsable Investudy | [48](../tests/interfaces/48-fiche-apprenant.md) |
| [catalogue-rubrique-salles](n-captures/catalogue-rubrique-salles.png) | `/training?rubrique=rooms` (N6) | Responsable Investudy | [19](../tests/interfaces/19-catalogue-formation.md) |
| [administration-droits](n-captures/administration-droits.png) | `/admin/rights` (N6) | Super administrateur | [50](../tests/interfaces/50-droits.md) |

### RH-1 : annuaire et organigramme dans le CRM (2026-11-09), `rh-1-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [annuaire](rh-1-captures/annuaire.png) | `/hr` | RH | [24](../tests/interfaces/24-annuaire.md) |
| [annuaire-vue-collaborateur](rh-1-captures/annuaire-vue-collaborateur.png) | `/hr` | Chargé de compte | [24](../tests/interfaces/24-annuaire.md) |
| [organigramme](rh-1-captures/organigramme.png) | `/hr/org-chart` | RH | [25](../tests/interfaces/25-organigramme.md) |
| [personnel](rh-1-captures/personnel.png) | `/hr/employees` | RH | [26](../tests/interfaces/26-personnel.md) |
| [fiche-employe](rh-1-captures/fiche-employe.png) | `/hr/employees/[id]` | RH | [27](../tests/interfaces/27-fiche-employe.md) |

### Exports de fiche selon la charte (2026-11-11), `exports-charte-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [export-offre-charte](exports-charte-captures/export-offre-charte.png) | Document produit par « Exporter l'offre » | Responsable commercial | [13](../tests/interfaces/13-offres.md) |
| [export-fiche-entreprise-charte](exports-charte-captures/export-fiche-entreprise-charte.png) | Document produit par l'export de la fiche entreprise | Responsable commercial | [11](../tests/interfaces/11-fiche-entreprise.md) |

*Le document a été affiché dans l'onglet au lieu de la boîte d'impression, pour pouvoir le capturer ; son contenu est celui que sert l'API.*

### RH-2b : absences et congés dans le CRM (2026-11-11), `rh-2b-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [mes-absences-vue-rh](rh-2b-captures/mes-absences-vue-rh.png) | `/hr/leave` | RH | [28](../tests/interfaces/28-mes-absences.md) |
| [mes-absences-vue-collaborateur](rh-2b-captures/mes-absences-vue-collaborateur.png) | `/hr/leave` | Chargé de compte | [28](../tests/interfaces/28-mes-absences.md) |
| [absence-dialogue-demande](rh-2b-captures/absence-dialogue-demande.png) | Fenêtre « Demander une absence » | RH | [28](../tests/interfaces/28-mes-absences.md) |
| [absences-a-valider-vue-rh](rh-2b-captures/absences-a-valider-vue-rh.png) | `/hr/leave/approvals` | RH | [29](../tests/interfaces/29-absences-a-valider.md) |
| [absences-a-valider-vue-responsable](rh-2b-captures/absences-a-valider-vue-responsable.png) | `/hr/leave/approvals` | Responsable commercial (manager) | [29](../tests/interfaces/29-absences-a-valider.md) |
| [calendrier-d-equipe](rh-2b-captures/calendrier-d-equipe.png) | `/hr/leave/calendar` | RH | [30](../tests/interfaces/30-calendrier-d-equipe.md) |
| [soldes-de-conge](rh-2b-captures/soldes-de-conge.png) | `/hr/leave/balances` | RH | [31](../tests/interfaces/31-soldes-de-conge.md) |
| [parametres-des-conges](rh-2b-captures/parametres-des-conges.png) | `/hr/leave/settings` | RH | [32](../tests/interfaces/32-parametres-des-conges.md) |

### Lot B : apprenant sans entreprise, payeur désigné (2026-11-11), `lot-b-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [apprenants-particuliers](lot-b-captures/apprenants-particuliers.png) | `/training/learners`, filtre Particuliers | Responsable Investudy | [21](../tests/interfaces/21-apprenants.md) |
| [apprenants-etudiants](lot-b-captures/apprenants-etudiants.png) | `/training/learners`, filtre Étudiants | Responsable Investudy | [21](../tests/interfaces/21-apprenants.md) |
| [apprenant-dialogue-nouveau](lot-b-captures/apprenant-dialogue-nouveau.png) | Fenêtre « Nouvel apprenant » | Responsable Investudy | [21](../tests/interfaces/21-apprenants.md) |
| [apprenant-dialogue-sans-entreprise](lot-b-captures/apprenant-dialogue-sans-entreprise.png) | Même fenêtre, case « Sans entreprise » cochée | Responsable Investudy | [21](../tests/interfaces/21-apprenants.md) |
| [inscription-dialogue-payeur](lot-b-captures/inscription-dialogue-payeur.png) | Inscription d'un étudiant : payeur désigné | Responsable Investudy | [22](../tests/interfaces/22-inscriptions.md) |

*Le payeur désigné d'une inscription existante est visible sur [inscriptions-liste](s52b-captures/inscriptions-liste.png) (ligne « Particulier »).*

### Lot C : exports d'administration (2026-11-11), `lot-c-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [exports-d-administration](lot-c-captures/exports-d-administration.png) | `/admin/exports` | Super administrateur | [33](../tests/interfaces/33-exports-d-administration.md) |

### RH-3c : contrats et parcours dans le CRM (2026-11-12), `rh-3c-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [contrats](rh-3c-captures/contrats.png) | `/hr/contracts` | RH | [34](../tests/interfaces/34-contrats.md) |
| [contrats-a-echeance](rh-3c-captures/contrats-a-echeance.png) | `/hr/contracts/deadlines` | RH | [35](../tests/interfaces/35-contrats-a-echeance.md) |
| [parcours](rh-3c-captures/parcours.png) | `/hr/journeys` | RH | [36](../tests/interfaces/36-parcours.md) |
| [un-parcours](rh-3c-captures/un-parcours.png) | `/hr/journeys/[id]` | RH | [37](../tests/interfaces/37-un-parcours.md) |
| [modeles-de-parcours](rh-3c-captures/modeles-de-parcours.png) | `/hr/journeys/templates` | RH | [38](../tests/interfaces/38-modeles-de-parcours.md) |

### RH-4b : présences dans le CRM (2026-11-12), `rh-4b-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [presences-vue-rh](rh-4b-captures/presences-vue-rh.png) | `/hr/presences` | RH | [39](../tests/interfaces/39-presences.md) |
| [presences-vue-responsable-equipe](rh-4b-captures/presences-vue-responsable-equipe.png) | `/hr/presences` | Responsable commercial (manager) | [39](../tests/interfaces/39-presences.md) |
| [presences-vue-collaborateur](rh-4b-captures/presences-vue-collaborateur.png) | `/hr/presences` | Chargé de compte | [39](../tests/interfaces/39-presences.md) |

### S5.3a : présences aux séances (2026-11-17), `s53a-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [fiche-session-terminee-avant-saisie](s53a-captures/fiche-session-terminee-avant-saisie.png) | `/training/sessions/[id]`, session terminée | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [presence-dialogue-saisie](s53a-captures/presence-dialogue-saisie.png) | Fenêtre « Présence de la séance » | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [presences-saisies](s53a-captures/presences-saisies.png) | Feuille de présences remplie | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |

### S5.3b : évaluations et seuils (2026-11-23), `s53b-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [seuils-d-eligibilite](s53b-captures/seuils-d-eligibilite.png) | `/training/thresholds` | Responsable Investudy | [49](../tests/interfaces/49-seuils-d-eligibilite.md) |
| [evaluation-dialogue-note](s53b-captures/evaluation-dialogue-note.png) | Fenêtre « Note de l'apprenant » | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [evaluations-et-suggestions](s53b-captures/evaluations-et-suggestions.png) | Évaluations : certificat, attestation, aucune suggestion | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |

### S5.3c : clôture, certificats et attestations, suggestions d'ambassadeur (2026-11-24), `s53c-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [cloture-dialogue](s53c-captures/cloture-dialogue.png) | Fenêtre « Clôturer la session » | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [fiche-session-cloturee](s53c-captures/fiche-session-cloturee.png) | Session clôturée, présences et notes figées | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [delivrance-dialogue](s53c-captures/delivrance-dialogue.png) | Fenêtre « Délivrer un certificat ou une attestation » | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [certificats-et-attestations-delivres](s53c-captures/certificats-et-attestations-delivres.png) | Certificat et attestation délivrés, références | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [fiche-session-complete](s53c-captures/fiche-session-complete.png) | Fiche entière après délivrance | Responsable Investudy | [23](../tests/interfaces/23-fiche-session.md) |
| [suggestions-d-ambassadeur](s53c-captures/suggestions-d-ambassadeur.png) | `/ambassadors/suggestions` | Responsable commercial | [47](../tests/interfaces/47-suggestions-d-ambassadeur.md) |

### Jet RH : application RH séparée `apps/hr-web` (2026-12-03), `jet-rh-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [connexion](jet-rh-captures/connexion.png) | `/login` | non connecté | [51](../tests/interfaces/51-connexion-application-rh.md) |
| [second-facteur](jet-rh-captures/second-facteur.png) | `/mfa`, saisie du code | RH | [52](../tests/interfaces/52-second-facteur-application-rh.md) |
| [mot-de-passe-oublie](jet-rh-captures/mot-de-passe-oublie.png) | `/forgot-password` | non connecté | [53](../tests/interfaces/53-mot-de-passe-oublie-application-rh.md) |
| [nouveau-mot-de-passe-lien-invalide](jet-rh-captures/nouveau-mot-de-passe-lien-invalide.png) | `/reset-password` sans jeton | non connecté | [54](../tests/interfaces/54-nouveau-mot-de-passe-application-rh.md) |
| [invitation-lien-invalide](jet-rh-captures/invitation-lien-invalide.png) | `/invitation` sans jeton | non connecté | [55](../tests/interfaces/55-activation-invitation-application-rh.md) |
| [annuaire-vue-rh](jet-rh-captures/annuaire-vue-rh.png) | `/` (annuaire) | RH | [56](../tests/interfaces/56-annuaire-application-rh.md) |
| [personnel-vue-rh](jet-rh-captures/personnel-vue-rh.png) | `/employees` | RH | [57](../tests/interfaces/57-personnel-application-rh.md) |
| [fiche-employe-vue-rh](jet-rh-captures/fiche-employe-vue-rh.png) | `/employees/[id]` | RH | [58](../tests/interfaces/58-fiche-employe-application-rh.md) |
| [organigramme](jet-rh-captures/organigramme.png) | `/org-chart` | RH | [59](../tests/interfaces/59-organigramme-application-rh.md) |
| [absences-mes-demandes](jet-rh-captures/absences-mes-demandes.png) | `/leave` | RH | [60](../tests/interfaces/60-mes-absences-application-rh.md) |
| [absences-a-valider-vue-rh](jet-rh-captures/absences-a-valider-vue-rh.png) | `/leave/approvals` | RH | [61](../tests/interfaces/61-absences-a-valider-application-rh.md) |
| [absences-calendrier](jet-rh-captures/absences-calendrier.png) | `/leave/calendar` | RH | [62](../tests/interfaces/62-calendrier-d-equipe-application-rh.md) |
| [absences-soldes](jet-rh-captures/absences-soldes.png) | `/leave/balances` (30 jours depuis RH-5c) | RH | [63](../tests/interfaces/63-soldes-de-conge-application-rh.md) |

### RH-5a à RH-5c : manager d'équipe, présences, congés à 30 jours (2026-12-07), `rh-5-captures/`
| Capture | Écran | Rôle | Fiche |
|---|---|---|---|
| [rh-parametres-conges-30-jours](rh-5-captures/rh-parametres-conges-30-jours.png) | `/leave/settings` | RH | [64](../tests/interfaces/64-parametres-des-conges-application-rh.md) |
| [rh-presences-tout-le-personnel](rh-5-captures/rh-presences-tout-le-personnel.png) | `/presences` | RH | [40](../tests/interfaces/40-presences-application-rh.md) |
| [manager-annuaire](rh-5-captures/manager-annuaire.png) | `/` | Manager d'équipe | [56](../tests/interfaces/56-annuaire-application-rh.md) |
| [manager-personnel-equipe](rh-5-captures/manager-personnel-equipe.png) | `/employees`, lui-même et ses collaborateurs directs | Manager d'équipe | [57](../tests/interfaces/57-personnel-application-rh.md) |
| [manager-organigramme](rh-5-captures/manager-organigramme.png) | `/org-chart` | Manager d'équipe | [59](../tests/interfaces/59-organigramme-application-rh.md) |
| [manager-absences-a-valider](rh-5-captures/manager-absences-a-valider.png) | `/leave/approvals` | Manager d'équipe | [61](../tests/interfaces/61-absences-a-valider-application-rh.md) |
| [manager-absences-dialogue-valider](rh-5-captures/manager-absences-dialogue-valider.png) | Fenêtre « Valider la demande » | Manager d'équipe | [61](../tests/interfaces/61-absences-a-valider-application-rh.md) |
| [manager-absences-calendrier](rh-5-captures/manager-absences-calendrier.png) | `/leave/calendar` | Manager d'équipe | [62](../tests/interfaces/62-calendrier-d-equipe-application-rh.md) |
| [manager-soldes-reserves-a-la-rh](rh-5-captures/manager-soldes-reserves-a-la-rh.png) | `/leave/balances` : refus (réservé à la RH) | Manager d'équipe | [63](../tests/interfaces/63-soldes-de-conge-application-rh.md) |
| [manager-presences-equipe](rh-5-captures/manager-presences-equipe.png) | `/presences` | Manager d'équipe | [40](../tests/interfaces/40-presences-application-rh.md) |
| [manager-presences-dialogue-saisie](rh-5-captures/manager-presences-dialogue-saisie.png) | Fenêtre « Présence du jour » | Manager d'équipe | [40](../tests/interfaces/40-presences-application-rh.md) |
| [collaborateur-annuaire](rh-5-captures/collaborateur-annuaire.png) | `/` | Collaborateur (chargé de compte) | [56](../tests/interfaces/56-annuaire-application-rh.md) |
| [collaborateur-mes-absences-solde-30-jours](rh-5-captures/collaborateur-mes-absences-solde-30-jours.png) | `/leave`, solde de 30 jours | Collaborateur | [60](../tests/interfaces/60-mes-absences-application-rh.md) |
| [collaborateur-presences](rh-5-captures/collaborateur-presences.png) | `/presences` | Collaborateur | [40](../tests/interfaces/40-presences-application-rh.md) |

*Les captures prises le 2026-12-07 sur les branches du lot RH-5, avant leur fusion, ne sont pas versionnées : cette série les remplace, prise sur `main` après la fusion.*

## Écrans changés ou livrés depuis cette série (état au 2026-12-11)
Ces écrans attendent la prochaine série, à la prochaine grande release :
- **Application RH** (`apps/hr-web`) : depuis CPT-1 à CPT-3a, elle passe par le service des comptes et l'API RH séparée (pile `node scripts/plateformes-local.mjs --seed=demo`, 13 fiches fictives). Les captures de `jet-rh-captures/` et `rh-5-captures/` montrent l'état d'avant : en particulier, l'encadré des écarts avec la hiérarchie des comptes a disparu (D90) et le manager voit son équipe d'après l'organigramme RH (fiche [57](../tests/interfaces/57-personnel-application-rh.md)).
- **Avertissement d'inactivité** de l'application RH (CPT-3a, fiche [65](../tests/interfaces/65-inactivite-application-rh.md)) : aucune capture.
- **Application Administration** (`apps/admin-web`, CPT-3b à CPT-4b, fiches [66](../tests/interfaces/66-utilisateurs-administration.md) à [70](../tests/interfaces/70-supervision-administration.md), dont la supervision de CPT-4b) : aucune capture.

## Ce qui n'a pas été capturé, et pourquoi
| Élément | Raison |
|---|---|
| Lot A, Lot D (correctifs et finitions d'interface) | Aucun écran nouveau : ils modifient des écrans existants, dont l'état actuel figure dans toutes les captures ci-dessus. |
| RH-2a, RH-3a, RH-3b, RH-4a, V1 (composition de production), renommage `apps/api` et `apps/web`, environnement local à seed nommé | Lots sans interface (API, déploiement, outillage). |
| Enrôlement du second facteur (QR code et clé) dans `apps/hr-web` | Écart volontaire : la capture afficherait un secret, même jetable. L'écran est le composant commun déjà capturé dans le CRM (`h2a-captures`). |
| `/reset-password` et `/invitation` avec un lien valide, dans `apps/hr-web` | Seul l'état « lien invalide » est capturé : l'état valide exige un jeton envoyé par e-mail. Mêmes composants que dans le CRM (fiches 04 et 05). |
| Thème sombre, affichage étroit (375 px) | Non demandés pour cette série : thème clair et 1440 px seulement. |
| Actions de la Finance sur un agrément (honorer) | Écran inchangé depuis S4.4a-bis, déjà capturé dans `s44a-captures` et `s44abis-captures` ; N4 n'a ajouté que la page et la fiche des agréments, capturées ici. |
| Fichiers CSV des exports d'administration | Ce sont des fichiers téléchargés, pas des écrans : seule la page `/admin/exports` est capturée. |

## Fiches d'écran
Depuis le 2026-12-08, chaque écran de cette série a sa fiche de test : les fiches 41 à 50 couvrent les écrans du CRM qui n'en avaient pas (fiches dédiées, agréments, suggestions, seuils, droits), les fiches 51 à 64 ceux de l'application RH (`apps/hr-web`), en plus de la fiche 40 (présences). Sommaire : [docs/tests/README](../tests/README.md).

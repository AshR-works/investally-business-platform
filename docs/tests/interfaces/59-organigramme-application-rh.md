# Fiche de test — Organigramme (application RH)

| | |
|---|---|
| **Route** | `/org-chart` de l'application RH (`apps/hr-web`, port 3002 en local) |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 25](25-organigramme.md) du CRM (`/hr/org-chart`), code copié dans `apps/hr-web` (D193). Rôle de l'organigramme pour le manager d'équipe : RH-5a (D84, MGR-4) |
| **Accès** | Tout utilisateur connecté qui détient `hr.directory.read` (tous les rôles) : Menu › Organigramme. |
| **Droits** | **Lire** : tous les rôles, même arbre pour tous. Aucune écriture (le responsable se change dans [Personnel](57-personnel-application-rh.md)). Depuis D84, le **responsable direct dans l'organigramme** définit l'équipe du Manager d'équipe pour les absences et les présences (MGR-4). |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Jeu de démonstration fictif : 10 personnes en poste sur trois niveaux ; le Responsable commercial a trois collaborateurs directs (dont `compte1@`). En local, un navigateur par compte (D196).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu** | Se connecter en rh, commercial, compte1. | « Organigramme » au menu pour les trois | ✔ (manager) | 2026-12-07, recette RH-5b |
| 2 | **Arbre** | Ouvrir l'organigramme. | Le directeur général en racine ; chaque nœud donne nom, poste · service et « (N collaborateurs) » ; les deux premiers niveaux ouverts ; compteur « 10 personnes » | ☐ | |
| 3 | **Équipe du manager** | En commercial, déplier le Responsable commercial. | Ses trois collaborateurs directs : ce sont les personnes dont il valide les absences et déclare les présences (fiches [61](61-absences-a-valider-application-rh.md) et [40](40-presences-application-rh.md)) | ☐ | |
| 4 | **Même arbre pour tous** | Comparer l'arbre en rh, commercial et compte1. | Identique | ☐ | |
| 5 | **Replier, personnes en poste, total, indépendance des comptes** | Rejouer les scénarios 2 à 5 de la [fiche 25](25-organigramme.md) sur 3002. | Même comportement que dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 25](25-organigramme.md) (liste nommée « Organigramme du personnel », nœuds repliables `details` natifs au clavier, compteur annoncé).
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « menu de l’application RH » (entrée « Organigramme » pour tous les profils qui lisent l'annuaire).
- API : `hr-employees-http.integration` ; `leave-use-cases.spec` et `presence-use-cases.spec` (équipe du manager = collaborateurs directs de l'organigramme, RH-5a) ; `hr-leave-http.integration`, `hr-presences-http.integration`.
- Web du CRM : `apps/web/test/n7-hr.test.ts` (« organigramme » : tri, racines orphelines, boucle sans perte, compteur) porte sur la copie du CRM (`apps/web/lib/hr.ts`), pas sur `apps/hr-web/lib/hr.ts` (D193).

## Limites connues
- **Texte de la page à revoir** : la description dit « l’organigramme ne change pas les droits d’accès », or depuis D84 il définit l'équipe du Manager d'équipe pour les absences et les présences (portée Équipe du module RH, D200). À confirmer avec la Direction produit avant correction.
- Écran en double avec le CRM (D193).
- Pas de vue graphique en cases ni de filtre par service (comme dans le CRM).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH](../../accessibilite/jet-rh-captures/organigramme.png)
- [Vue du manager d'équipe](../../accessibilite/rh-5-captures/manager-organigramme.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/org-chart — RH](../../accessibilite/cpt-3a-captures/rh-organigramme.png)
- [/org-chart — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-organigramme.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

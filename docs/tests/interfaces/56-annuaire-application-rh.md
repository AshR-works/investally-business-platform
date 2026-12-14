# Fiche de test — Annuaire (application RH)

| | |
|---|---|
| **Route** | `/` de l'application RH (`apps/hr-web`, port 3002 en local) : c'est l'accueil de l'application |
| **Livrée par** | Jet RH (PR #106, D81) ; écran repris de la [fiche 24](24-annuaire.md) du CRM (`/hr`), code copié dans `apps/hr-web` (D193) |
| **Accès** | Tout utilisateur connecté qui détient `hr.directory.read` (tous les rôles, portée Tous) : Menu › Annuaire, logo du menu, lien « ← Annuaire » du fil d'Ariane de chaque page. Arrivée par défaut après la connexion. |
| **Droits** | **Lire** : tous les rôles, dont Manager d'équipe et collaborateur ; même liste pour tous. Aucune écriture. |
| **Rôles de test** | rh, commercial (Responsable commercial + Manager d'équipe), compte1 (collaboratrice de commercial), direction |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale jetable lancée avec `node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh` ; application RH sur `http://127.0.0.1:3002`. Jeu de démonstration fictif : 11 fiches, dont une personne sortie (10 en poste). `commercial@` porte aussi le rôle Manager d'équipe (sur une pile créée avant RH-5a, l'attribuer dans l'administration du CRM, D201). En local, se connecter sur une application remplace la session de l'autre (D196) : un navigateur par compte.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu du manager** | Se connecter en commercial. | Menu Annuaire, Organigramme, Absences et congés, Présences ; ni Personnel, ni autre plateforme | ✔ | 2026-12-07, recette RH-5b |
| 2 | **Menu selon le profil** | Se connecter tour à tour en rh, direction, compte1. | rh et direction : Annuaire, Personnel, Organigramme, Absences et congés, Présences ; compte1 : Annuaire, Organigramme, Absences et congés, Présences | ☐ | |
| 3 | **Accueil** | Après connexion, regarder l'adresse et le menu. | Adresse `/` ; « Annuaire » est l'entrée active (`aria-current=page`) ; titre de l'onglet « Annuaire — Investally RH » | ☐ | |
| 4 | **Même liste pour tous** | Ouvrir l'annuaire en rh, commercial, compte1. | Les 10 personnes en poste (pas la personne sortie) : nom, poste, service, e-mail et téléphone professionnels ; liste identique pour les trois profils ; le Manager d'équipe n'y a rien de plus | ☐ | |
| 5 | **Recherche et service** | Chercher « commercial », un nom, puis « zzz » ; filtrer par « Service ». | Comme la [fiche 24](24-annuaire.md) (scénarios 3 et 4) ; « Personne ne correspond à cette recherche. » quand rien ne correspond | ☐ | |
| 6 | **Aucune donnée sensible, e-mail, pagination** | Rejouer les scénarios 2, 5 et 6 de la [fiche 24](24-annuaire.md). | Même comportement que dans le CRM | ☐ | |
| 7 | **Thème sombre** | Bouton « Passer au thème sombre » de la barre supérieure. | L'annuaire reste lisible ; le choix est mémorisé comme dans le CRM | ☐ | |

## Accessibilité
- ☐ Rejouer la liste de la [fiche 24](24-annuaire.md).
- ☐ Lien d'évitement « Aller au contenu » ; menu nommé « Navigation principale » ; entrée courante annoncée (`aria-current=page`).
- ☐ Affichage étroit (moins de 900 px) : menu en tiroir (« Ouvrir le menu »), fermé par Échap.
- ✔ Audit automatisé : `scripts/a11y-audit-plateformes.mjs`, 0 violation le 2026-12-10 (CPT-3a).

## Tests automatisés qui couvrent cet écran
- Application RH : `apps/hr-web/test/hr-web.test.ts` — « menu de l’application RH » (entrées autorisées, « Personnel » masqué sans portée Tous, entrée active, rien si le domaine RH n'est pas publié), « nom de la plateforme » (accueil « Annuaire »).
- Mutants de RH-5b (`scripts/mutants/rh5b-presences.py`) : entrée de menu retirée ou sans le droit, tués (menu de l'application RH).
- API : `hr-employees-http.integration` (annuaire : actifs seulement, champs professionnels, taille de page bornée), `employee-use-cases.spec`.
- Web du CRM : `apps/web/test/n7-hr.test.ts` porte sur la copie du CRM (D193), pas sur `apps/hr-web`.

## Limites connues
- Écran en double avec le CRM (D193) : une correction faite d'un côté doit être reportée de l'autre ; aucun test ne vérifie que les deux copies restent identiques.
- Pas d'export ni d'impression de l'annuaire (comme dans le CRM).

## Captures
*Pile locale jetable, jeu de démonstration fictif, thème clair, 1440 px de large, prises le 2026-12-08. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [Vue RH](../../accessibilite/jet-rh-captures/annuaire-vue-rh.png)
- [Vue du manager d'équipe](../../accessibilite/rh-5-captures/manager-annuaire.png)
- [Vue d'une collaboratrice](../../accessibilite/rh-5-captures/collaborateur-annuaire.png)

*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/ (annuaire) — RH](../../accessibilite/cpt-3a-captures/rh-annuaire.png)
- [/ — Manager d'équipe (Responsable commercial)](../../accessibilite/cpt-3a-captures/manager-annuaire.png)
- [/ — Collaborateur (chargé de compte)](../../accessibilite/cpt-3a-captures/collaborateur-annuaire.png)

## Écarts constatés
| Date | Scénario | Description | Défaut ouvert (D…) |
|---|---|---|---|
| | | | |

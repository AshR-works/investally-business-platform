# RH-5b — présences dans l'application RH

*Branche `sprint/rh-5b-presences` · 2026-12-07 · décisions D83, D84 (option C) · [plan du lot](cadrages/rh/LOT-RH-5-MANAGER-EQUIPE.md) · suite de [RH-5a](SPRINT-RH-5A-RECETTE.md).*

Deuxième tranche de RH-5 : l'écran **Présences** revient dans l'application RH (`apps/hr-web`), comme l'a demandé la DGA (D83). Il s'appuie sur les droits livrés par RH-5a ; l'API n'est pas modifiée.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Écran** | `/presences` : tableau de la semaine, une ligne par personne, une colonne par jour ; mode dit par un symbole ET un texte ; absences validées marquées ; total du jour ; navigation de semaine ; filtre par service pour qui voit tout le personnel. Repris de l'écran du CRM (RH-4b) avec les composants communs de `packages/ui` |
| **Qui voit quoi** | Collaborateur : sa ligne. **Manager d'équipe** : sa ligne et celles de ses collaborateurs directs de l'organigramme RH. RH et Direction : tout le personnel. Le serveur choisit les lignes ; l'écran n'élargit rien |
| **Saisie** | Chacun pour soi ; le **manager pour son équipe** (`canDeclareForTeam`), dans la fenêtre de l'employé (7 jours en arrière, 30 en avant) ; la RH pour tous (90 et 90). Jamais sur un jour d'absence validée. La note sous le tableau dit la fenêtre selon le profil |
| **Menu** | Entrée « Présences » pour qui détient `hr.presence.read` (tous les rôles du personnel). Le test qui interdisait les présences dans l'application RH (D191) est mis à jour : contrats et parcours restent écartés |
| **Onglet « À valider »** | Déjà ouvert au manager par RH-5a (droit `hr.leave.approve` en portée Équipe) : constaté en recette, aucun changement |

## Preuves (dossier de travail, 2026-12-07)
| Contrôle | Résultat |
|---|---|
| Types et architecture | `pnpm run typecheck` et `pnpm arch` propres |
| Tests web | Application RH : 21 réussis, dont 5 nouveaux sur la saisie (soi, manager et bornes de sa fenêtre, RH, absence validée) ; CRM : 846 réussis |
| **Mutants** | `scripts/mutants/rh5b-presences.py` : **7 sur 7 tués** (manager privé de saisie, saisie ouverte à tous, fenêtre de la RH donnée au manager, saisie sur une absence, fenêtre allongée, entrée de menu retirée, entrée de menu sans le droit) |
| **Recette sur pile locale** (jeu `demo` fictif, base jetable) | RH : 10 lignes, toutes modifiables. Manager (`commercial@`) : menu Annuaire, Organigramme, Absences et congés, Présences ; 4 lignes (lui et ses 3 collaborateurs directs), toutes modifiables ; **déclaration réelle** « Télétravail » pour une collaboratrice, enregistrée et relue. Collaboratrice (`compte1@`) : sa seule ligne, où elle voit la déclaration de son manager |
| **Accessibilité** | axe-core (WCAG 2.0 à 2.2 A et AA, bonnes pratiques) sur le tableau RH, le tableau manager, la fenêtre de saisie et le tableau du collaborateur : **aucune violation**. `scripts/a11y-audit.mjs` ne couvre que le CRM : l'audit a été joué par un script de recette local, non versionné |

## Limites connues
- Pas de fiche de test de session ni de Postman : ce sera RH-5c.
- L'écran des présences du **CRM** (`apps/web`) ne propose pas la saisie au manager (il ne lit pas `canDeclareForTeam`) ; il disparaîtra avec la plateforme RH (D193).
- Écoute réelle au lecteur d'écran non faite (audit automatisé seulement).
- MGR-2, MGR-4 à MGR-6 restent des valeurs par défaut à confirmer par la DGA ; D201 (liste des managers à fournir par la RH) reste ouverte.

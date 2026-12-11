# CPT-3a — Application RH sur les nouvelles API, avertissement d'inactivité : recette

*Branche `sprint/cpt-3-applications-web` · 2026-12-10 · décisions [D86 (IW-1, IW-3), D88, D90, D91](QUESTIONS-ET-DECISIONS.md) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-3a.md).*

Première moitié de CPT-3 (D91). L'application RH quitte l'ancienne API : la connexion, le second facteur et la session passent par le **service des comptes**, tout le reste par l'**API RH**. Les applications reçoivent un **avertissement avant déconnexion** commun (IW-3), accessible (WCAG 2.2.1). L'application Administration (`apps/admin-web`) fera l'objet de CPT-3b.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Branchement de `apps/hr-web`** | Deux réécritures, la première gagne : `/api/v1/auth/*` vers le service des comptes (`COMPTES_API_URL`, 3001 en local), le reste de `/api/*` vers l'API RH (`HR_API_URL`, 3011). Le service des comptes reconnaît la RH à l'origine du navigateur et pose le cookie `inv_session_rh` : la session RH ne remplace plus celle du CRM en local (D196 résolue pour la RH). Encadré des écarts de hiérarchie retiré (D90) ; limite d'envoi de fichiers retirée (aucun document dans la RH). En production l'aiguilleur fait déjà ce partage : les réécritures n'y servent que de secours |
| **Avertissement d'inactivité** (`packages/ui`) | Logique pure `lib/inactivity.ts` et composant `InactivityGuard`, activé par `idleMinutes` de la plateforme (RH : 180 ; Finance : 60 prévu ; CRM : aucun, D91). Fenêtre `alertdialog` « Toujours là ? » **2 minutes avant** l'échéance, focus sur « Rester connecté », Échap prolonge, Tab reste dans la fenêtre, compte à rebours annoncé à l'ouverture puis à 60, 30 et 10 s. Inactivité **partagée entre onglets** par le stockage du navigateur ; session **entretenue** auprès du service des comptes au plus toutes les 10 minutes après un geste, de sorte que l'échéance du serveur ne précède jamais celle de l'écran. À l'échéance : déconnexion, puis « Session fermée » sur l'écran de connexion, une seule fois. Les mouvements de souris artificiels (contenu qui bouge sous un curseur immobile) ne comptent pas, et l'échéance est réévaluée dès le retour sur un onglet mis en arrière-plan |
| **Réglage d'essai** | `localStorage['investally:inactivite:essai-minutes']` (3 à 180) raccourcit la durée **sur `127.0.0.1` et `localhost` seulement** : la recette se joue en minutes. Ignoré sur un vrai domaine |
| **Pile locale des plateformes** | `scripts/plateformes-local.mjs` : une instance PostgreSQL, deux bases (comptes, RH), service des comptes 3001, API RH 3011, application RH 3002 ; secrets locaux générés (clé privée au seul service des comptes, jeton de service RH) ; `--seed=demo` : un compte par rôle et un **organigramme fictif de 13 fiches** liées à ces comptes par l'interface interne (`apps/rh-api/src/cli/demo-organigramme.ts`, refusé en production et hors base locale, idempotent). Vérifie que ses ports sont libres (elle ne tourne pas avec `local-stack.mjs`) |
| **Audit d'accessibilité de la RH** | `scripts/a11y-audit-plateformes.mjs` : Edge sans fenêtre, axe-core WCAG 2.0 à 2.2 A et AA + bonnes pratiques, sur la connexion, les trois étapes du second facteur, les écrans RH et la fenêtre d'inactivité, plus le parcours complet de l'échéance |
| **Corrections d'accessibilité** | Calendrier d'équipe : zone défilante atteignable au clavier et nommée. Tableau commun `DataTable` : idem, **seulement quand il déborde** (pas d'arrêt de tabulation inutile, CRM compris) |
| **Déploiement** | Image de `apps/hr-web` : argument `COMPTES_API_URL` ; composition RH commentée |

## Preuves (dossier de travail, 2026-12-10)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre |
| Architecture | `pnpm arch` : aucune violation |
| Application RH (Vitest) | **33** réussis, dont 10 nouveaux pour l'inactivité (seuils 3 h et 1 h, entretien de la session, échéance du serveur postérieure à celle de l'écran, compte à rebours, annonces, clés, réglage d'essai limité au poste local, faux mouvements de souris, réévaluation au retour sur l'onglet) et 2 de non-régression d'accessibilité, vérifiés en échec sans leur correction |
| CRM (Vitest) | **846** réussis (le tableau commun est partagé) |
| API RH | outil de démonstration : 3 tests (ordre de l'organigramme, LC-3, garde-fous production et base distante) |
| Parcours par l'application RH (pile locale, seed demo) | Connexion `rh@` : 200 et cookie `inv_session_rh` ; jeton d'audience `investally:rh` portant 15 droits RH et aucun autre ; RH avant le second facteur : 403 `MFA_REQUIRED` ; après : personnel 13 fiches, 11 comptes liés nommés, organigramme 13 ; comptes à lier sans adresse e-mail ; rafraîchissement 200 ; déconnexion 204 |
| Navigateur (panneau intégré) | Connexion et enrôlement du second facteur de `compte2@` ; Personnel limité à sa propre fiche (aucun collaborateur) ; avertissement avec durée d'essai de 3 min : fenêtre modale, titre et texte reliés, focus sur « Rester connecté », ouverture annoncée ; Échap : fenêtre fermée et « Session prolongée » annoncé |
| Audit axe (`a11y-audit-plateformes.mjs`) | **14 états, 0 violation** (connexion, second facteur, 8 écrans RH, fenêtre d'inactivité, connexion après échéance). Deux violations `scrollable-region-focusable` trouvées par les premiers passages et corrigées avec un test qui échouait d'abord : calendrier d'équipe, puis « Absences à valider » (tableau commun). Quelques règles « à vérifier » (contraste sur fond composé) restent à l'œil humain |
| Échéance (audit, sans geste) | Déconnexion constatée entre 161 et 181 s pour une échéance à 180 s ; retour à la connexion avec « Session fermée … sans activité », motif effacé au rechargement, page protégée renvoyée à la connexion : la session est fermée côté serveur |

## Limites et écarts
- **CPT-3b** (application Administration) reste à faire : l'administration des comptes passe encore par le CRM.
- **Le CRM n'a pas d'avertissement** : il reste sur l'ancienne API (8 h) jusqu'au lot CRM (D91, D210).
- **Écoute au lecteur d'écran** non faite (NVDA ou Narrator) : l'audit vérifie ce que le navigateur expose, pas l'écoute réelle. Page « Mon compte » toujours absente de l'application RH (D197).
- **Écrans RH non audités automatiquement** : fiche employé (le compte d'audit n'en voit aucune autre), mot de passe oublié, nouveau mot de passe, activation d'invitation, paramètres des congés (fiches 53, 54, 55, 58, 64).
- **Calendrier du CRM** : même défaut d'accessibilité que celui corrigé dans la RH, laissé au prochain lot CRM (D208).
- **Aucun ESLint ni Prettier** dans le dépôt (D209) : écart avec le standard commun, à trancher.
- **Constat de l'audit** : Edge sans fenêtre ralentit les minuteries après deux minutes (13 tics au lieu de 30 entre 120 et 150 s), ce qui retardait l'échéance au-delà de l'attente de l'audit (deux passages en échec). L'audit lance désormais Edge sans ce ralentissement ; côté application, l'échéance est réévaluée au retour sur l'onglet. Le filtre des mouvements de souris artificiels est **préventif** : le défaut n'a pas été observé dans les relevés.
- **Image de l'application RH non construite localement** (Docker absent du poste). *Rectifié le 2026-12-10 (CPT-3b) : contrairement à ce qui était écrit ici, la CI ne la construisait pas ; l'étape est ajoutée par CPT-3b.*
- Les **valeurs par défaut D91** sont à confirmer.

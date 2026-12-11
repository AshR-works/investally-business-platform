# CPT-3b — Application Administration : recette

*Branche `sprint/cpt-3b-administration` · 2026-12-10 · décisions [D86 (IW-1, IW-3, IW-4), D88, D91, D92](QUESTIONS-ET-DECISIONS.md) · [plan du lot](cadrages/plateformes-et-identite/LOT-COMPTES-IDENTITE-COMMUNE.md) · [fiche de test](tests/sessions/cpt-3b.md).*

Seconde moitié de CPT-3 (D91). L'**application Administration** (`apps/admin-web`, port 3003) devient la cinquième application web (option D des interfaces web). Elle utilise le même compte et le même écran de connexion que les autres plateformes, avec **sa propre session**. Elle administre les comptes du **service des comptes** : elle n'a ni base ni API propres. La validation à deux, le compte de secours et le rôle superviseur (IW-6, IW-7) relèvent de CPT-4.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **`apps/admin-web`** | Écrans communs de connexion, second facteur, mot de passe oublié, nouveau mot de passe et activation (`packages/ui`). Coque et menu propres à l'Administration : **Utilisateurs** (accueil), **Droits**, **Exports**, chacun selon son droit `iam.*`. Les trois écrans sont **repris du CRM** sans réécriture (dette D211). Une seule réécriture : `/api/*` vers le service des comptes (`COMPTES_API_URL`). Inactivité 3 h avec avertissement (IW-3) |
| **Coupure des sessions par plateforme (IW-4)** | La fenêtre « Couper des sessions » d'un compte propose « Toutes les plateformes » (par défaut, remis à chaque ouverture) ou une seule plateforme : RH, Finance, CRM et Investudy, Assets, Administration. Le service des comptes reçoit `{ plateforme }` ou un corps vide, et audite la coupure |
| **Accès** | Le service des comptes n'ouvre `/admin/*` qu'à une session de la plateforme Administration (déjà en place depuis CPT-1). Un compte métier sans droit `iam.*` ni `audit.*` est refusé à la connexion (réponse neutre) |
| **Pile locale des plateformes** | `scripts/plateformes-local.mjs` compile et démarre aussi l'Administration (3003). Connexion avec l'administrateur local créé par la pile |
| **Audit d'accessibilité** | `scripts/a11y-audit-rh.mjs` devient `scripts/a11y-audit-plateformes.mjs`, avec l'option `--application rh` ou `--application administration`. Pour l'Administration, il audite aussi les fenêtres « Inviter » et « Couper des sessions » (ouvertes puis refermées sans rien envoyer) |
| **Correction d'accessibilité** | Matrice de la page Droits : zone défilante atteignable au clavier et nommée. Le test échouait avant la correction. Le même défaut reste dans le CRM (D208) |
| **CI et déploiement** | La tâche `images` construit désormais les images de l'application RH et de l'Administration. L'étape de l'application RH manquait, contrairement à ce qu'affirmait la recette de CPT-3a (rectifiée). Composition `deploy/plateformes/serveur-partage/administration` : image réelle, argument `COMPTES_API_URL` |

## Preuves (dossier de travail, 2026-12-10)
| Contrôle | Résultat |
|---|---|
| Types | `pnpm run typecheck` propre |
| Architecture | `pnpm arch` : aucune violation, `apps/admin-web` comprise ; la règle `application-isolee` refuse un import volontaire de l'application RH depuis l'Administration (essai, puis retrait). Les dossiers de compilation de Next.js (`.next*`) sont désormais exclus du contrôle : il parcourait environ un millier de fichiers générés (914 modules au lieu de 1 930), sources toutes couvertes |
| Administration (Vitest) | **14** réussis : structure (3 h, appels au seul service des comptes, garde, aucun écran métier), menu selon les droits, codes de plateforme identiques à ceux du service des comptes, corps de la coupure, choix remis à zéro, fusion des droits de chaque rôle et de chaque paire identique à celle du serveur, exports identiques à ceux du service des comptes, zone défilante de la matrice |
| Application RH et CRM (Vitest) | Application RH **33**, CRM **846** : inchangés |
| Accès par l'Administration (pile locale, seed demo) | `compte1@` : 401 `UNAUTHENTICATED` (aucun droit d'administration). `direction@` : 200, cookie `inv_session_administration`, audience `investally:administration`, droits `audit.log.read` (Tous) et gestion de ses propres sessions ; `/admin/users` : 403 `MFA_REQUIRED` avant le second facteur (le refus faute de droit `iam.user.read` après le second facteur n’a pas été joué) |
| Audit axe (`a11y-audit-plateformes.mjs --application administration`) | **11 états, 0 violation** : connexion, trois étapes du second facteur, Utilisateurs, Droits, Exports, fenêtres « Inviter » et « Couper des sessions » (choix de plateforme vérifié), avertissement d'inactivité, connexion après échéance. Le premier passage a relevé une violation `scrollable-region-focusable` sur la matrice des droits, corrigée avec un test qui échouait d'abord |
| Échéance (audit, sans geste) | Déconnexion constatée entre 161 et 181 s pour une échéance de 180 s ; « Session fermée » ; motif effacé au rechargement ; page protégée renvoyée à la connexion |

## Limites et écarts
- **CPT-4** : validation à deux, compte de secours, rôle superviseur et consultation du journal d'audit. La Direction entre dans l'Administration (`audit.log.read`) mais n'y voit aucun écran (D92, point 6) : à trancher avec CPT-4.
- **Écrans en double** avec le CRM jusqu'au lot CRM (D211).
- **Liens d'activation en local** : ils ouvrent l'application RH (`APP_PUBLIC_URL`) ; l'écran est commun.
- **Écoute au lecteur d'écran** non faite.
- **Images Docker** non construites localement (Docker absent du poste) : la CI les construit à partir de cette PR.
- Les valeurs par défaut **D92** sont à confirmer.

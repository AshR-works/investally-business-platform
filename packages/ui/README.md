# @investally/ui : interface commune des plateformes

Paquet partagé par les applications web des plateformes (`apps/web` pour le CRM, `apps/hr-web` pour la RH). Il est livré en **source TypeScript** : chaque application Next.js le compile (`transpilePackages: ['@investally/ui']`).

## Contenu
| Dossier | Rôle |
|---|---|
| `screens/` | Écrans de connexion communs (connexion, MFA, mot de passe oublié, réinitialisation, invitation) et page introuvable (`not-found-screen.tsx`, montée par le `app/not-found.tsx` de chaque application), exposés comme composants que chaque application monte sur ses propres routes (`/login`, `/mfa`, …) |
| `lib/` | En-têtes de sécurité des applications (`security-headers.ts`, importé par chaque `next.config.ts`, D219), client de l'API, état d'authentification (`auth-context`), droits (`permissions`), formats, dates, utilitaires d'interface |
| `components/` | Composants génériques : fenêtres, tableaux, barres d'outils, champs, pictogrammes, garde d'accès (`gate`) |
| `styles/` | Jetons du design (`tokens.css`), thème Tailwind (`theme.css`), polices, styles communs des écrans (`ecrans-communs.css`, couche `legacy`, D219) |

## Règles
- **Aucun écran métier** ici : le code d'une plateforme (RH, CRM, Finance…) reste dans son application.
- Un fichier de ce paquet n'importe **jamais** un fichier d'une application.
- Tailwind 4 : chaque application déclare `@source` vers ce dossier dans sa feuille globale, sinon les classes utilisées ici ne sont pas générées.

## Dette (jet RH, 2026-12-03)
`apps/web` garde des fichiers de renvoi aux anciens chemins (`export * from '@investally/ui/…'`). Ils seront remplacés par des imports directs puis supprimés dans un lot dédié.

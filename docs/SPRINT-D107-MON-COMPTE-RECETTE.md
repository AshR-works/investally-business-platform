# « Mon compte » des plateformes séparées (D107) : recette

*Branche `feature/mon-compte-plateformes` · 2026-12-14 · [arbitrage](cadrages/plateformes-et-identite/ARBITRAGE-MON-COMPTE-DES-PLATEFORMES.md) · décision [D107](QUESTIONS-ET-DECISIONS.md) · dette [D197](TECH-DEBT.md) (en partie soldée), nouvelle dette D226 · [fiche d'écran 72](tests/interfaces/72-mon-compte-plateformes.md).*

La RH, l'Administration et la Finance n'offraient ni changement de mot de passe, ni codes de secours, ni sessions. Elles ont maintenant une page « Mon compte » commune.

## Ce qui change
| Élément | Contenu |
|---|---|
| Écran commun | `packages/ui/screens/account-screen.tsx` : profil, changement de mot de passe (avec l'avertissement sur la fermeture des autres sessions de toutes les plateformes), nouveaux codes de secours (confirmation, second facteur récent, affichage unique), sessions actives de **toutes les plateformes** avec leur étiquette (révoquer une session, déconnecter tous les autres appareils, après confirmation), historique des connexions sur 90 jours. Repris de la page du CRM (MC-2) |
| Logique testable | `packages/ui/lib/mon-compte.ts` (adresse `/compte`, ordre des sessions, messages) ; `packages/ui/lib/plateformes.ts` (liste et libellés des plateformes, déplacée depuis l'Administration qui la reprend) |
| Montage | Page `/compte` dans `apps/hr-web`, `apps/admin-web` et `apps/finance-web` ; lien « Mon compte » en bas du menu des trois applications, au-dessus de « Se déconnecter » |
| Serveur | **Rien** : le service des comptes offrait déjà toutes les routes, et les trois applications les relayaient déjà |
| Tests | `apps/hr-web/test/mon-compte.test.ts` (12 tests : montage dans les trois applications, routes appelées, confirmations, avertissement, sessions non filtrées et ordonnées, libellés, messages) ; deux tests de structure mis à jour (`packages/ui/screens` et pages de l'Administration) |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Types, architecture, mise en forme, ESLint | `pnpm run typecheck` sans erreur ; `pnpm arch` sans violation ; `prettier --check` et ESLint sans écart |
| Tests | RH web **47** (dont 12 nouveaux), Administration **26**, Finance **12**, CRM web **857** |
| Compilation | Les trois applications compilent ; `/compte` figure dans leurs routes |
| **Mutants** (`scripts/mutants/d107-mon-compte.py`) | **11 sur 11 tués** : sessions filtrées sur la plateforme courante, colonne Plateforme retirée, avertissement retiré ou tronqué, codes remplacés ou appareils déconnectés sans confirmation, session courante non placée en tête, message faux, libellé de plateforme faux, lien absent de la Finance, page vide dans l'Administration |
| Navigateur | **Non fait** à ce stade : une autre pile locale (lancée depuis le dossier principal du dépôt) occupe les ports |

## Limites
- Le CRM garde sa propre page « Mon compte », sur sa propre identité (D88) : deux copies jusqu'au lot CRM (dette D226).
- Pas de réenrôlement du second facteur par l'utilisateur (MC-2) : un administrateur le réinitialise.
- Écoute au lecteur d'écran non faite (reste de D197) ; audit axe-core de la page non joué.

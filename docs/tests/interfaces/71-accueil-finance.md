# Fiche de test — Connexion et accueil de l'application Finance

| | |
|---|---|
| **Routes** | `/login`, `/mfa`, `/` (accueil) de l'application Finance (`apps/finance-web`, port 3004 en local) ; écrans de connexion communs (`packages/ui`) |
| **Livrée par** | R1a-1 (D100, squelette de la plateforme Finance) |
| **Accès** | Session de la plateforme **Finance** avec second facteur ; `finance.workspace.read` (les huit rôles `FIN_*`, D98) |
| **Rôles de test** | `finance@` (rôle Finance du CRM avec Responsable financier et Signataire), `comptable@` (Comptable seul), `controle@` (Contrôle seul), `rh@` (compte métier sans rôle Finance) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de ces écrans. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`. Mots de passe dans `demo-accounts.json` du dossier de la pile. Second facteur enrôlé à la première connexion de chaque compte.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Connexion d'un compte Finance** | Ouvrir l'application Finance, se connecter avec `comptable@`, saisir le code du second facteur. | Arrivée sur « Accueil » ; titre de l'onglet « Investally Finance » ; menu « Accueil », « Dossier et exercices », « Écritures », « Éditions », « Plan de comptes », puis « Mon compte » en bas (mis à jour après R1b à R1d, D107) ; « Accès confirmé par la plateforme Finance » | ☐ | |
| 2 | **Rôles et droits affichés** | Même page. | Personne connectée, rôle « Finance — Comptable », douze droits en clair (mis à jour après R1d) : « Entrer dans la plateforme Finance », « Consulter le plan de comptes », « Consulter le dossier et ses exercices », « Consulter les journaux », « Consulter les écritures », « Saisir, modifier et contrepasser les écritures (brouillons) », « Valider les pièces des autres (numéro définitif) », « Consulter le journal, le grand livre et la balance », « Exporter les éditions comptables (CSV, PDF, Excel ; tracé) », « Consulter les contrôles d’intégrité des écritures », « Voir ses propres sessions », « Couper ses propres sessions » ; aucun e-mail affiché par l'API | ☐ | |
| 3 | **Rôles cumulés** | Se connecter avec `finance@`. | Rôles « Finance », « Finance — Responsable financier », « Finance — Signataire » | ☐ | |
| 4 | **Compte sans rôle Finance** | Se connecter avec `rh@`. | Connexion refusée sur cette plateforme (le service des comptes n'ouvre pas de session Finance) ; aucune page Finance affichée | ☐ | |
| 5 | **Une session par plateforme** | Connecté à la RH avec `finance@`, ouvrir l'application Finance. | Une nouvelle connexion est demandée (la session RH ne vaut pas pour la Finance) | ☐ | |
| 6 | **Inactivité d'une heure** | Rester sans geste (ou régler la durée d'essai locale à 3 minutes). | Avertissement deux minutes avant, puis déconnexion | ☐ (tests : ✔) | |
| 7 | **Étapes à venir** | Accueil. | Cinq étapes R1 à R5, sans date | ☐ | |
| 8 | **Déconnexion** | « Se déconnecter ». | Retour à l'écran de connexion ; l'accueil n'est plus accessible sans nouvelle connexion | ☐ | |
| 10 | **Bandeau d'intégrité : défaut** (D223, D104) | Avec `comptable@`, un dossier dont le dernier contrôle est en défaut. | Bandeau rouge en haut de toutes les pages : « Défaut d’intégrité des écritures », consigne (ne plus valider, prévenir), une ligne par dossier (raison sociale, anomalie, rang, date du contrôle) ; aucun bouton pour le masquer | ✔ (navigateur, pile locale, thème sombre) | 2026-12-12, équipe technique |
| 11 | **Bandeau levé** | Réparer la pièce, relancer un contrôle, recharger. | Le bandeau disparaît | ✔ (navigateur, pile locale) | 2026-12-12, équipe technique |
| 12 | **Bandeau : retard et droits** | Plus de 48 h sans contrôle ; puis `saisie@` (sans `finance.integrity.read`). | « Contrôle d’intégrité des écritures en retard », consigne de prévenir l’équipe technique ; `saisie@` ne voit aucun bandeau | ☐ (tests : ✔) | |
| 9 | **API Finance arrêtée** | Arrêter l'API Finance, recharger l'accueil. | Message « La plateforme Finance ne répond pas » annoncé comme alerte ; pas de page blanche | ☐ | |
| 13 | **Marges des cadres** (défaut du 2026-12-15) | Accueil. | Le texte de « Votre accès » et de « Ce qui arrive » ne touche pas le bord du cadre | ✅ capture `02-approbateur-4` du 2026-12-15 (pile jetable) | |

## Accessibilité
- ☐ Clavier : lien d'évitement « Aller au contenu », menu, bascule de thème et déconnexion atteignables ; tiroir du menu fermé par Échap sur téléphone.
- ☐ Lecteur d'écran : état de vérification et confirmation annoncés (`role="status"`), erreur annoncée (`role="alert"`) ; titres de niveau 1 et 2.
- ☐ Audit automatisé : non joué pour ce lot (le script `scripts/a11y-audit-plateformes.mjs` ne connaît pas encore l'application Finance).

## Tests automatisés qui couvrent ces écrans
- `apps/finance-web/test/finance-web.test.ts` : menu et droit d'entrée, aucune autre plateforme, droits lisibles, étapes, nom et inactivité d'une heure (égale à celle du service des comptes), en-têtes de sécurité identiques au CRM, réécritures vers le service des comptes et l'API Finance.
- `apps/finance-web/test/finance-web.test.ts`, bloc « bandeau d’intégrité » : droit, titre, lignes, consigne (D223).
- `apps/finance-api/test/controle-integrite.integration.spec.ts` : route des alertes (défaut, levée, 48 h, droits).
- `apps/finance-api/test/identite-http.integration.spec.ts` : la route `GET /api/v1/espace` (jetons, sessions, second facteur, droits, rôle × route).

## Limites connues
- Aucun écran comptable : l'accueil est la seule page (D100).
- Parcours non joués dans un navigateur réel au moment de la rédaction : voir la recette du lot.

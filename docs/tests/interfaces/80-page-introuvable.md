# Fiche de test — Page introuvable des plateformes

| | |
|---|---|
| **Route** | toute adresse inconnue des applications `apps/web` (CRM), `apps/finance-web`, `apps/hr-web` et `apps/admin-web` (ex. `/page-qui-nexiste-pas`) |
| **Livrée par** | Page introuvable commune (2026-12-21), écran `packages/ui/screens/not-found-screen.tsx` |
| **Accès** | Public : même page connecté ou non ; elle ne montre ni l'adresse demandée ni la session |
| **Rôles de test** | aucun, puis n'importe quel compte connecté |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Une application web lancée (pile locale des plateformes, ou `next dev` seul : la page ne dépend pas de l'API).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Adresse inconnue** | Ouvrir `/page-qui-nexiste-pas` dans la Finance. | Statut HTTP 404 ; gabarit des écrans d'accès ; titre « Page introuvable » ; « Cette adresse ne correspond à aucune page d’Investally Finance. » ; onglet « Page introuvable — Investally Finance » ; aucun texte anglais | ✔ (Finance, `next dev`) | 2026-12-21 |
| 2 | **Retour à l'accueil** | « Retour à l’accueil ». | Non connecté : écran de connexion ; connecté : accueil de la plateforme | ☐ | |
| 3 | **Autres plateformes** | Même adresse dans le CRM, la RH et l'Administration. | Même page, avec le nom de la plateforme (« Investally CRM », « Investally RH », « Investally Administration ») | ☐ | |
| 4 | **Clavier et thème** | Tab ; passer en sombre. | Le focus va au lien, visible ; page lisible en clair et en sombre | ✔ (Finance) | 2026-12-21 |

## Accessibilité
- ✅ axe-core (WCAG 2.2 A et AA, bonnes pratiques), clair et sombre : aucune violation (Finance, 2026-12-21).
- ☐ Lecteur d'écran.

## Tests automatisés
- `apps/finance-web/test/page-introuvable.test.ts` : les quatre applications servent la page commune ; titre et lien de retour ; la page ne lit ni l'adresse ni la session (mutant : page retirée de la RH, le test échoue).

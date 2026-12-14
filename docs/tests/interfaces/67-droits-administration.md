# Fiche de test — Droits (application Administration)

| | |
|---|---|
| **Route** | `/rights` de l'application Administration (`apps/admin-web`, port 3003 en local) |
| **Livrée par** | CPT-3b (reprise de l'écran du CRM, fiche [50](50-droits.md)) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; droit `iam.role.read` |
| **Rôles de test** | administrateur local et `admin2@` (Administrateurs des comptes, D93), direction, compte1 |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo` (service des comptes 3001, application Administration 3003). Administrateur local : adresse et mot de passe dans `administrateur.json` du dossier de la pile ; comptes fictifs `demo.investally.test` (mots de passe dans `demo-accounts.json`). Second facteur enrôlé à la première connexion.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Même écran que le CRM** | Rejouer les scénarios 1 à 7 et 9 de la [fiche 50](50-droits.md) sur 3003. | Même matrice : catalogue des rôles du service des comptes | ☐ | |
| 2 | **Refus aux autres** | Se connecter avec un compte sans `iam.role.read`. | Pas d'entrée « Droits » ; l'API refuse `/admin/roles` | ☐ | |

## Accessibilité
- ☐ Rejouer la liste d'accessibilité de la [fiche 50](50-droits.md).
- ✔ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration`, 0 violation le 2026-12-10 (CPT-3b).

## Tests automatisés qui couvrent cet écran
- `apps/admin-web/test/admin-web.test.ts` : fusion des droits de chaque rôle et de chaque paire de rôles identique à celle du serveur (`packages/acces`).
- Service des comptes : routes `/admin/*` réservées à une session de la plateforme Administration (`@PlateformeRequise`), tests de CPT-1.

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/rights — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/droits.png)

## Limites connues
- Lecture seule : la modification des rôles n'existe pas (catalogue fixé dans le code).

# Fiche de test — Exports d'administration (application Administration)

| | |
|---|---|
| **Route** | `/exports` de l'application Administration (`apps/admin-web`, port 3003 en local) |
| **Livrée par** | CPT-3b (reprise de l'écran du CRM, fiche [33](33-exports-d-administration.md)) |
| **Accès** | Session de la plateforme **Administration** avec second facteur ; droit `iam.export.read (portée Tous, second facteur récent)` |
| **Rôles de test** | administrateur local et `admin2@` (Administrateurs des comptes, D93), direction, compte1 |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de l'écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo` (service des comptes 3001, application Administration 3003). Administrateur local : adresse et mot de passe dans `administrateur.json` du dossier de la pile ; comptes fictifs `demo.investally.test` (mots de passe dans `demo-accounts.json`). Second facteur enrôlé à la première connexion.

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Même écran que le CRM** | Rejouer les scénarios 1 à 10 de la [fiche 33](33-exports-d-administration.md) sur 3003. | Mêmes fichiers, produits par le service des comptes ; chaque export est audité | ☐ | |
| 2 | **Sessions par plateforme** | Exporter « Sessions » après des connexions à la RH et à l'Administration. | Les sessions des deux plateformes apparaissent | ☐ | |

## Accessibilité
- ☐ Rejouer la liste d'accessibilité de la [fiche 33](33-exports-d-administration.md).
- ✔ Audit automatisé : `node scripts/a11y-audit-plateformes.mjs --application administration`, 0 violation le 2026-12-10 (CPT-3b).

## Tests automatisés qui couvrent cet écran
- `apps/admin-web/test/admin-web.test.ts` : exports identiques à ceux du service des comptes (ordre, colonnes), périodes dans ses bornes.
- Service des comptes : routes `/admin/*` réservées à une session de la plateforme Administration (`@PlateformeRequise`), tests de CPT-1.

## Captures
*Série du 2026-12-14 (après le service des comptes, CPT-3a à CPT-4b) : pile locale jetable des plateformes, jeu de démonstration fictif, thème clair, 1440 px de large. Index : [INDEX-CAPTURES](../../accessibilite/INDEX-CAPTURES.md).*

- [/exports — Administrateur des comptes (administrateur local)](../../accessibilite/cpt-3b-captures/exports.png)

## Limites connues
- Le journal d'audit n'a pas encore d'écran de consultation dans l'Administration (superviseur : CPT-4).

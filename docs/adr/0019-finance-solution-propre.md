# ADR-0019 — Finance : une solution propre, en commençant par les budgets et les dépenses

| | |
|---|---|
| **Statut** | Accepté (2026-11-26, Direction générale, rapporté et confirmé par Henri Bebey, D80). Emplacement de l'application : ~~non décidé~~ réglé par D82 (plateforme Finance séparée) et l'[ADR-0024](0024-plateforme-finance.md) (D98 : `finance-api`, `finance-web`). **Complété et modifié le 2026-12-08 par l'[ADR-0023](0023-finance-v1-socle-comptable-et-depenses.md) (D96)** : la V1 réunit le socle comptable OHADA et les dépenses ; le grand livre n'est plus une étape distincte. |
| **Contexte** | L'entreprise n'utilise pas Sage. La Direction générale l'a envisagé puis préfère une solution propre : modularité, personnalisation, payer moins, maîtriser les dépenses. Développeur seul. |
| **Lié à** | ADR-0005 (à revoir : il regroupait Finance, RH et Fiscalité dans un ERP), [arbitrage construire ou acheter](../cadrages/finance/ARBITRAGE-FINANCE-CONSTRUIRE-OU-ACHETER.md), [architecture cible](../cadrages/finance/FINANCE-02-ARCHITECTURE-CIBLE.md) |

## Options considérées
1. Statu quo.
2. Acheter un logiciel.
3. Hybride, recommandé par l'équipe avant cette décision.
4. **Construire.**

## Décision
**Construire**, par tranches. Première tranche : **budgets et dépenses**. Aucune écriture au grand livre dans cette tranche ; le grand livre fera l'objet d'une étape et d'une validation distinctes (responsable des affaires financières et RCCI).

## Conséquences
- (+) Outil ajusté aux circuits de l'entreprise ; premier résultat utile sans attendre la comptabilité.
- (−) La conformité, la maintenance et les évolutions fiscales reposent sur l'entreprise.
- (−) Le motif « payer moins » reste à démontrer : le coût sur cinq ans n'est pas chiffré.
- (−) Dépendance à un développeur seul.
- Pour garder la suite possible : chaque dépense porte dès le début sa pièce, son budget et un export exploitable par la comptabilité.
- Cadre imposé (précisé le 2026-12-07) : OHADA (AUDCIF) et plan de comptes **SYSCOHADA révisé**, réglementation **CEMAC** (changes, lutte contre le blanchiment), **COSUMAF** selon le statut d'Investally ; détail dans le [référentiel réglementaire](../cadrages/finance/FINANCE-01-REFERENTIEL-REGLEMENTAIRE.md).

## À revoir si
Le coût chiffré sur cinq ans dépasse celui d'une solution du marché, ou si le grand livre ne peut pas être validé.

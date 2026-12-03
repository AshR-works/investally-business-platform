# Cahiers de recette par profil

*Dix profils ont accès à l’application ; chacun a son cahier de recette. Ils complètent les [fiches d’interface et de session](../README.md) (qui décrivent un **écran** ou un **lot**) en répondant à la question : « **ce profil peut-il faire exactement ce qu’il doit faire, et rien d’autre ?** »*

## Comment s’en servir
1. Lancer la pile locale avec le jeu de démonstration (`node scripts/local-stack.mjs --demo`).
2. Pour chaque profil : se connecter avec son compte de test, jouer le [socle commun](00-socle-commun.md), puis le cahier du profil (sections 4 à 6).
3. Cocher, dater, signer ; un écart devient un défaut (charte de tests, § 10).
4. **Rejouer** les cahiers à chaque changement de droits (RBAC), de menu ou de module, et avant chaque mise en production.

## Cahiers
| N° | Profil | Code | Compte de test | Modules proposés | Cas |
|---|---|---|---|---|---|
| 01 | [Super administrateur](01-super-administrateur.md) | `SUPER_ADMIN` | Compte Super administrateur local | 23 | 19 |
| 02 | [Direction](02-direction.md) | `DIRECTION` | `direction@demo.investally.test` | 19 | 13 |
| 03 | [Responsable commercial](03-responsable-commercial.md) | `HEAD_OF_SALES` | `commercial@demo.investally.test` | 18 | 16 |
| 04 | [Chargé de compte](04-charge-de-compte.md) | `ACCOUNT_MANAGER` | `compte1@demo.investally.test` | 18 | 19 |
| 05 | [Responsable Investudy (formation)](05-responsable-investudy.md) | `TRAINING_MANAGER` | `investudy@demo.investally.test` | 13 | 13 |
| 06 | [Formateur](06-formateur.md) | `TRAINER` | `formateur@demo.investally.test` | 8 | 10 |
| 07 | [Support](07-support.md) | `SUPPORT` | `support@demo.investally.test` | 10 | 7 |
| 08 | [Finance](08-finance.md) | `FINANCE` | `finance@demo.investally.test` | 10 | 9 |
| 09 | [Ressources humaines](09-ressources-humaines.md) | `HR` | `rh@demo.investally.test` | 8 | 12 |
| 10 | [Fiscalité](10-fiscalite.md) | `TAX` | `fiscalite@demo.investally.test` | 5 | 6 |
| 00 | [Socle commun](00-socle-commun.md) | tous | — | — | 16 |

**Total : 140 cas** (hors rejeu du socle par profil).

## Qui voit quoi (synthèse)
Légende : **T** tous · **E** équipe · **O** propres · **—** absent. Détail et source : [RBAC](../../RBAC.md) § 3.

| Module | SA | DIR | HOS | AM | TM | TRN | SUP | FIN | HR | TAX |
|---|---|---|---|---|---|---|---|---|---|---|
| Entreprises | T | T | E | O | T | — | T | T | — | — |
| Contacts | T | T | E | O | T | — | T | — | — | — |
| Opportunités | T | T | T | O | T | — | — | — | — | — |
| Offres | T | T | E | O | — | — | — | — | — | — |
| Agréments | T | T | E | O | — | — | — | T | — | — |
| Relances | T | T | E | O | — | — | — | — | — | — |
| Agenda | T | T | E | O | — | — | — | — | — | — |
| Ambassadeurs | T | T | T | O | T | — | — | — | — | — |
| Catalogue | T | T | T | T | T | T | — | — | — | — |
| Sessions de formation | T | T | T | T | T | O | T | T | — | — |
| Inscriptions | T | T | E | O | T | — | T | T | — | — |
| Apprenants | T | T | E | O | T | O | T | — | — | — |
| Commissions | T | T | E | O | — | — | — | T | — | — |
| Annuaire | T | T | T | T | T | T | T | T | T | T |
| Organigramme | T | T | T | T | T | T | T | T | T | T |
| Personnel | T | T | — | — | — | — | — | — | T | — |
| Mes absences | T | T | O | O | O | O | O | O | T | O |
| Absences à valider | T | O | O | O | O | O | O | O | T | O |
| Calendrier d’équipe | T | T | O | O | O | O | O | O | T | O |
| Soldes de congé | T | — | — | — | — | — | — | — | T | — |
| Paramètres des congés | T | — | — | — | — | — | — | — | T | — |
| Utilisateurs | T | — | — | — | — | — | — | — | — | — |
| Droits | T | — | — | — | — | — | — | — | — | — |

*Cette table est dérivée du code (`modules.ts`) et de la matrice RBAC ; en cas de doute, RBAC fait foi.*

## Points à noter
- **Écrans non livrés** : présences, évaluations et certifications (S5.3), Finance, Fiscalité, Stocks, Reporting, Sécurité : les droits existent dans la matrice mais aucun écran ne les porte ; les cas correspondants sont marqués « à rejouer à la livraison ».
- **Version publiée (V1)** : en production le serveur ne publie que `iam,hr` ; le cas SOC-16 de chaque profil le vérifie.
- **Droits de la Finance** : encore « à valider » (RBAC § 6) ; son cahier suivra la décision.
- **Profils inexistants** : l’apprenant, l’ambassadeur et le facilitateur sont des **données** du CRM, pas des utilisateurs ; ils n’ont pas d’accès à l’application et donc pas de cahier.
- **Limites** : ces cahiers sont des plans de recette **manuelle** ; ils n’ont pas été exécutés. Ils ne remplacent ni les tests d’intégration par rôle (`apps/crm-api/test`) ni l’audit d’accessibilité.

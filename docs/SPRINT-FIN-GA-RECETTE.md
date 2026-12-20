# G-a — Groupe Investally : rattachement et habilitations : recette

*Branche `sprint/fin-ga-groupe-habilitations` · 2026-12-21 · décisions D124 (groupe Investally), D126 (valeurs par défaut) · [ADR-0025](adr/0025-finance-groupe-de-societes.md) · [arbitrage](cadrages/finance/ARBITRAGE-FINANCE-MULTI-SOCIETES-ET-ACCUEILS.md) · lot précédent : [R1f-1](SPRINT-FIN-R1F1-RECETTE.md)*

Premier des trois lots du groupe Investally (G-a, G-b, G-c), à faire avant la suite de R1. Chaque société garde ses propres livres. Ce lot pose le **rattachement** des sociétés à Investally et les **habilitations** par société ou sur tout le groupe, vérifiées côté serveur sur toutes les routes.

Il ne touche **pas l'écran**, en dehors d'un libellé de droit. La création des sociétés, la fiche d'identité et l'écran des habilitations viennent avec G-b. Le choix de la société dans l'en-tête et le nouvel accueil viennent avec G-c.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Base** (migration `20261221000000_ga_groupe_habilitations`) | Colonne `societe_mere_id` sur `dossier`. **G1** : une société n'est pas sa propre société mère. **G2** : un seul niveau de rattachement, verrou sur la société mère. Table `habilitation`. **H1** : portée GROUPE sans société, portée SOCIETE avec une société. **H2** : une seule habilitation active par personne et par portée. **H3** : jamais supprimée. **H4** : jamais modifiée, sauf le retrait, posé une fois. Le schéma comptable ne change pas. |
| **Règle du périmètre** (`identite/domain/perimetre.ts`, pure) | GROUPE ouvre toutes les sociétés, y compris les futures. SOCIETE ouvre exactement les sociétés désignées. Sans habilitation, la personne garde les têtes de groupe (Investally) : c'est la mise en place de G-10. |
| **Garde commune** (`PermissionGuard`) | Après la permission, toute route qui porte `:dossierId` exige que la société soit dans le périmètre. Sinon : **404** et refus audité (`ACCESS_DENIED` sur le dossier). La garde vaut pour toutes les routes protégées, présentes et futures. Le périmètre est relu à chaque requête. |
| **Listes filtrées** | `GET /dossiers` (sociétés). Contrôle d'intégrité : lancement (société dans le corps), liste (filtrée en base) et alertes du bandeau. |
| **Habilitations** (module `societes`) | `GET /habilitations`, `POST /habilitations`, `POST /habilitations/:id/retrait`, avec audit dans la même transaction. Refus : doublon (409), société inconnue (404), demande incohérente ou auto-habilitation (400). |
| **Droit** | `finance.companies.manage`, réservé à l'administrateur des comptes et au compte de secours (catalogue, matrice et tests de `packages/acces`). Libellé à l'écran « Habiliter les personnes sur les sociétés du groupe ». |

## Preuves (dossier de travail, 2026-12-21)
| Contrôle | Résultat |
|---|---|
| Intégration (base jetable, `node apps/finance-api/scripts/test-db.mjs`) | **129 / 129** dont 12 nouveaux. **Aucune route oubliée** : la liste des routes `:dossierId` réellement servies par l'API est comparée à celle du balayage, donc une nouvelle route fera échouer le test tant qu'elle n'est pas éprouvée. Sans habilitation, les **23 routes** répondent 404 sur une société rattachée et le refus est audité. Habilitation SOCIETE, GROUPE (y compris une société créée après), retrait immédiat. Contrôle d'intégrité limité au périmètre. Gestion réservée (403, 401), avec audit, doublon, société inconnue, incohérence, auto-habilitation. Garanties G1, G2, H1 à H4. |
| Unitaires | `finance-api` **186** (178 avant) : règle du périmètre et contrôle des demandes. `packages/acces` **58** (57 avant) : droit réservé aux administrateurs. |
| Mutants | Script versionné `scripts/mutants/fin-ga-groupe-habilitations.py` : **19 / 19 tués** : garanties en base, garde, règle du périmètre, listes filtrées, auto-habilitation, doublon, droit réservé. Le premier passage en a laissé survivre trois, qui ont montré des tests trop faibles, pas des défauts du code. Le mutant « têtes de groupe même avec habilitations » était équivalent : il est remplacé par « têtes de groupe oubliées sans habilitation ». Les alertes et la liste des contrôles n'étaient pas éprouvées pour une société hors périmètre : le test crée maintenant un contrôle et une alerte sur des filiales, avec un témoin en portée GROUPE. |
| Qualité et non-régression | Types, architecture (aucune violation), Prettier et ESLint propres. Tests unitaires : finance-api 186, comptes-api 496, rh-api 249, crm-web 864, hr-web 47, admin-web 26, finance-web 58, acces 58. Le nouveau droit a demandé deux ajustements hors Finance : le libellé dans le CRM (`apps/web/lib/roles.ts`) et le test des droits Finance de l'administrateur dans le service des comptes. `apps/api` n'a pas été joué en local (Jest n'y trouve aucun test dans un dossier de travail sous `.claude`) : laissé à la CI GitHub, comme les intégrations hors Finance. |

## Défauts trouvés et corrigés pendant la recette
- La garde importait directement la règle du domaine, ce que l'architecture interdit à la présentation (`pnpm arch`) : elle passe par le service d'application.
- Le cas « sa propre société mère » était masqué par le contrôle « déjà des sociétés rattachées » : le test l'éprouve sur une société seule.

## Limites
- **Valeurs D126** à confirmer (direction produit, RAF).
- **Pas d'écran.** Les habilitations se gèrent par l'API, et la personne est désignée par son identifiant de compte, sans nom affiché (dette D233, G-b).
- **Le RAF ne lit pas encore la liste des habilitations** : elle est réservée à l'administrateur des comptes (G-b).
- **La société n'est pas encore systématique dans le détail de l'audit** (dette D234, G-b).
- **Aucune société rattachée n'existe encore** en dehors des tests. Investudy sera créée avec G-b, quand le RAF aura fourni son identité et son plan.
- **Le rôle d'administrateur des comptes ne se cumule pas** avec les rôles Finance. Le balayage des routes les réunit sur un seul jeton de test pour éprouver toutes les routes.

## Reconstruction
Appliquer la migration (`prisma migrate deploy`), puis recompiler l'API Finance et l'application Finance. Les personnes déjà en place gardent Investally sans rien faire.

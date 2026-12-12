# Correction D223 — Alerte d'intégrité dans l'application Finance : recette

*Branche `fix/d223-alerte-integrite` · 2026-12-12 · option B ([D104](QUESTIONS-ET-DECISIONS.md)) · dette [D223](TECH-DEBT.md) soldée, nouvelle dette D224.*

Depuis D221, un contrôle de nuit trouvait un défaut de la chaîne des écritures, mais personne n'en était prévenu. Désormais, un **bandeau rouge** apparaît en haut de toutes les pages de l'application Finance pour ceux qui consultent les contrôles, tant que le dernier contrôle d'un dossier est en défaut ou qu'aucun contrôle n'a eu lieu depuis plus de 48 heures. Il ne se masque pas et ne s'acquitte pas : seul un contrôle conforme le lève.

## Ce qui change
| Élément | Contenu |
|---|---|
| Règle d'alerte (domaine `integrite`) | `alertesIntegrite` : par dossier, alerte **DEFAUT** si le dernier contrôle est en défaut (anomalie, rang, date) ; alerte **SANS_CONTROLE** si le dernier contrôle, ou à défaut la création du dossier, date de plus de 48 h (un dossier neuf attend sa première nuit) |
| API Finance | `GET /api/v1/controles-chaine/alertes` (droit `finance.integrity.read`) : dernier contrôle de chaque dossier (requête `DISTINCT ON` sur l'index existant), règle appliquée à l'heure du serveur ; aucune écriture, aucune migration |
| Application Finance | Composant `IntegriteBanner` dans la coque (toutes les pages), relu toutes les cinq minutes, affiché seulement avec le droit ; textes dans `lib/integrite.ts` : titre (un défaut prime sur un retard), une ligne par dossier sans montant ni libellé de pièce, consigne (ne plus valider et prévenir, ou prévenir l'équipe technique) |
| Design | Reprise du bandeau du compte de secours de l'Administration (D93), sans bouton ; aucun nouveau jeton ([journal du design](design/CHANGELOG-DESIGN.md)) |

## Preuves (dossier de travail, 2026-12-12)
| Contrôle | Résultat |
|---|---|
| Intégration de l'API Finance (base jetable neuve) | **51 / 51**, dont le nouveau parcours des alertes : rien sur un dossier intact ; pièce falsifiée sans nouveau contrôle, rien (seul un contrôle fait foi) ; contrôle en défaut, alerte avec anomalie et rang ; pièce réparée et contrôle conforme, alerte levée ; horloge avancée de 49 h, alerte « sans contrôle » ; rôle de consultation sans le droit, 403. La route est aussi passée au crible rôle par rôle (`identite-http`) |
| Unitaires | API Finance 37 (dont 5 pour la règle d'alerte : défaut quel que soit l'âge, borne des 48 h, dossier jamais contrôlé, seul le dernier contrôle compte) ; `finance-web` 12 (dont 4 pour le bandeau) |
| Architecture | `pnpm arch` : aucune violation |
| Navigateur | Pile locale des plateformes (seed `demo`), compte `comptable@`, thème sombre : dossier de démonstration contrôlé conforme, pièce modifiée en base, nouveau contrôle en défaut, **bandeau affiché** (titre, consigne, « contenu modifié, rang 2 ») ; pièce réparée, contrôle conforme, **bandeau disparu** |
| **Mutants** | `scripts/mutants/d223-alerte-integrite.py` : **10 sur 10 tués** (7 sur la règle, la requête et le droit de la route ; 3 sur le droit, le titre et la consigne du bandeau) |

## Limites
- **Aucun e-mail** (dette D224) : seuls ceux qui ouvrent la Finance voient l'alerte. L'e-mail attend la boîte d'envoi entre plateformes (D87).
- Les valeurs par défaut de D104 (qui voit le bandeau, délai de 48 h, pas d'acquittement) sont **à confirmer**.
- Le cas « retard » et le compte sans le droit n'ont été vus que par les tests, pas dans le navigateur (fiche 71, scénario 12).
- Les tests unitaires de `apps/api` ne se lancent pas dans ce dossier de travail (chemin en `.claude`) ; ce lot n'y touche pas.

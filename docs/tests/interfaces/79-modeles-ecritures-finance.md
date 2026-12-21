# Fiche de test — Modèles d'écritures de l'application Finance

| | |
|---|---|
| **Route** | `/modeles` de l'application Finance (`apps/finance-web`) ; API `GET /api/v1/dossiers/:id/modeles[?inactifs=true]`, `POST /api/v1/dossiers/:id/modeles`, `PUT …/modeles/:modele` et `PUT …/modeles/:modele/etat` ; utilisation dans `/ecritures` (« Depuis un modèle », [fiche 75](75-ecritures-finance.md), scénario 32) |
| **Livrée par** | Modèles d'écritures (D130, option B ; valeurs par défaut D131) |
| **Accès** | Session **Finance** avec second facteur ; tenue `finance.templates.manage` (RAF, comptable) ; lecture des modèles actifs `finance.entry.create` (saisie, comptable, RAF) ; société dans le périmètre de la personne (D124) |
| **Rôles de test** | `finance@` (RAF), `comptable@` (comptable), `saisie@` (agent de saisie : utilise, ne tient pas), `controle@` (contrôle : ni l'un ni l'autre) |

*Fiche d'interface de la [charte de tests](../../CHARTE-DE-TESTS.md). À rejouer à chaque changement de cet écran. Cocher, dater, signer ; tout écart devient un défaut.*

## Préconditions
Pile locale des plateformes : `node scripts/plateformes-local.mjs --seed=demo`. Aucun modèle de démonstration : les créer à l'écran (D131, point 8).

## Scénarios
| N° | Scénario | Étapes | Résultat attendu | Constaté (✔ / ✘) | Date et initiales |
|---|---|---|---|---|---|
| 1 | **Menu et accès** | Se connecter avec `finance@`, puis avec `saisie@`. | `finance@` : « Modèles d’écritures » dans la rubrique Paramétrage ; `saisie@` : pas d'entrée ; en vue « Groupe Investally », l'écran demande de choisir une société | ✔ (navigateur, `modeles-01`) | 2026-12-20, équipe technique |
| 2 | **Créer un modèle** | « Nouveau modèle » : nom, journal, libellé ; ligne 1 au débit avec un montant ; ligne 2 avec un code de taxe et sa base ; ligne 3 au crédit sans montant. « Créer le modèle ». | Modèle listé, actif, « 3 lignes, dont 1 à saisir et 1 de taxe » ; annonce « Modèle … créé » ; le montant d'une ligne de taxe est grisé (« calculé ») | ✔ (navigateur, `modeles-02`) | 2026-12-20, équipe technique |
| 3 | **Refus lisibles** | Créer un second modèle du même nom en majuscules ; un modèle dont toutes les lignes sont fixes et déséquilibrées. | Message du serveur : nom déjà pris ; modèle à équilibrer ; rien n'est créé | ☐ (intégration : ✔) | |
| 4 | **Modifier** | « Modifier » : changer le nom et retirer une ligne. | Modèle enregistré, nouvelle version ; une modification concurrente est refusée (« rechargez-le ») | ☐ (intégration : ✔) | |
| 5 | **Désactiver et réactiver** | « Désactiver », confirmer ; puis « Réactiver ». | Pastille « Désactivé », puis « Actif » ; un modèle désactivé n'est plus proposé dans la saisie ; rien ne se supprime | ✔ (navigateur, `modeles-03`) | 2026-12-20, équipe technique |
| 6 | **Utiliser le modèle** | Avec `saisie@` : « Écritures », « Depuis un modèle ». | Voir la fiche 75, scénario 32 | ✔ (navigateur) | 2026-12-20, équipe technique |
| 7 | **Copie à la création d'une société** | Créer une société rattachée depuis une société qui a des modèles (administrateur des comptes, écran « Sociétés du groupe »). | Résumé de la copie avec « N modèles d’écriture » ; seuls les modèles actifs sont copiés | ☐ (intégration : ✔) | |

## Accessibilité
- ☐ Clavier : chaque ligne est un groupe nommé (« Ligne N ») ; compte cherché au clavier (motif « combobox ») ; boutons « Retirer » et « Ajouter une ligne » atteignables.
- ✔ Audit automatisé (axe-core, WCAG 2.0 à 2.2 A et AA) : liste et fenêtre de création sans violation (2026-12-20, pile jetable).

## Tests automatisés qui couvrent cet écran
- `apps/finance-api/test/modeles.integration.spec.ts` : création, lecture, droits (huit rôles, 401, 403), refus, modification avec version, désactivation, périmètre, garanties M1 à M5 en base, copie à la création d'une société.
- `apps/finance-api/src/modules/modeles/domain/modele.spec.ts` : règles du modèle.
- `apps/finance-web/test/modeles.test.ts` : formulaire, résumé, pièce préparée depuis un modèle, droits de l'écran.
- `scripts/mutants/fin-modeles-ecritures.py` : mutants du lot.

## Limites connues
- Pas de modèle personnel, pas de répartition en pourcentage, pas de génération automatique chaque mois (hors lot, D130).
- La taxe d'un modèle à montants variables s'ajoute dans la saisie (« Ajouter une taxe ») : une ligne de taxe de modèle exige une base fixe (D131, point 2).

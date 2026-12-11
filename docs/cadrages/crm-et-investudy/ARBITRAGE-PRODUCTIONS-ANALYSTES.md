# Arbitrage : exploiter dans l'application les productions des analystes (Streamlit)

**Date** : 2026-11-25 · **Statut** : **à trancher** (aucune décision prise) · **Méthode** : [METHODE-D-ARBITRAGE.md](../../METHODE-D-ARBITRAGE.md) (options comparées, recommandation, décision laissée à la direction produit).

## Contexte
Les analystes d'Investally réalisent leurs productions (analyses, tableaux, graphiques) dans des applications **Streamlit**. La question posée : comment relier ces productions à la plateforme pour les **consulter et les exploiter** : ne rien changer, déposer les fichiers à la main, publier automatiquement depuis Streamlit, ou afficher les applications dans la plateforme ?

**Hypothèses de départ** (les réponses n'ont pas été données, elles sont posées explicitement) : quelques productions par mois, sous forme de fichiers (PDF, exports), à lire par des utilisateurs internes. Voir « Sensibilité » plus bas.

**Exigences et décisions existantes**
- Les analyses financières sont sensibles : le Responsable de la Conformité et du Contrôle Interne (RCCI) doit dire qui peut les lire et si une validation précède la publication. **Aucun avis n'a encore été recueilli.**
- Le second facteur est obligatoire pour **tous** les comptes (D4) : un programme ne peut pas s'authentifier comme une personne.
- L'idempotence des appels d'API est **renvoyée à la V2** (décision du 2026-11-11).
- Le **module de documents** existe déjà : versions numérotées, empreinte SHA-256, statuts, catégorie, audit des consultations et téléchargements, rattachement à un objet par type et identifiant (voir [CADRAGE-S3-6-DOCUMENTS.md](../socle-et-ux/CADRAGE-S3-6-DOCUMENTS.md)).
- Un schéma de base par contexte, sans clé étrangère entre contextes (D70).
- Aucun rôle « analyste » n'existe, à notre connaissance, dans la matrice des droits.

**Constat à vérifier avant tout choix** : qui peut voir aujourd'hui ces applications Streamlit ? Sur Streamlit Community Cloud, une application peut être accessible à toute personne disposant du lien (à vérifier dans la documentation de Streamlit). Si c'est le cas, les analyses sont déjà exposées, quelle que soit l'option retenue.

**Ce que Streamlit permet ou non** (à vérifier dans sa documentation) : Streamlit est un cadre qui construit des applications web, pas un serveur de contenu ; à notre connaissance, il n'offre pas d'API publique pour lister des applications ni lire ce qu'elles affichent. Lire ses pages par programme est fragile (l'affichage se construit dans le navigateur) et peut contrevenir aux conditions d'utilisation. Les applications d'un compte gratuit se mettent en veille après une période d'inactivité (comportement connu, à confirmer).

## Options
| | Avantages | Inconvénients | Réversibilité |
|---|---|---|---|
| **A. Statu quo** : rien ne change | Aucun effort | Aucune exploitation. L'exposition actuelle éventuelle des applications reste. | Totale |
| **B. Dépôt manuel** dans l'application, via le module de documents, rattaché à une entreprise ou à une catégorie « Analyse » | Réutilise l'existant (droits, versions, audit). Aucun changement côté Streamlit. Décision humaine de publier. | Une étape manuelle (oubli possible). Deux sources : l'application et le fichier déposé. | Totale : ce sont des documents ordinaires |
| **C. Publication automatique** : bouton « Publier » dans chaque application Streamlit, vers une API d'envoi | Automatique, métadonnées structurées. | Modifier chaque application. Identifiant pour programme à créer et à sécuriser. Envois en double à gérer. | Moyenne : contrat d'API et comptes de service à retirer |
| **D. Affichage intégré** (iframe) des applications dans la plateforme | Rapide. Vue interactive en direct. | Aucune donnée dans la plateforme (ni recherche ni lien). Règles de sécurité du site à relâcher. Dépend de l'hébergeur (mise en veille, visibilité). | Bonne |

## Grille pondérée
Poids de 1 à 5, notes de 1 à 5, maximum possible : **90**.

| Critère | Poids | A | B | C | D |
|---|---|---|---|---|---|
| Sécurité et conformité (accès, audit) | 5 | 3 | 5 | 3 | 2 |
| Effort et risque de mise en œuvre | 4 | 5 | 4 | 2 | 4 |
| Valeur d'exploitation dans la plateforme | 4 | 1 | 3 | 4 | 2 |
| Fiabilité (version figée, auteur identifié) | 3 | 3 | 4 | 4 | 2 |
| Réversibilité | 2 | 5 | 5 | 3 | 4 |
| **Total** | | **58** | **75** | **57** | **48** |

Calculs : A = 15+20+4+9+10, B = 25+16+12+12+10, C = 15+8+16+12+6, D = 10+16+8+6+8.

### Sensibilité
Si les hypothèses sont fausses (gros volume, automatisation très valorisée) : en donnant à C la note 5 sur la valeur et la fiabilité, et en baissant B à 2 et 3, on obtient **B 68, C 64**. B reste devant, de peu.

## Risques et dette de l'option recommandée (B)
- **Antivirus absent** : le statut d'analyse antivirus des fichiers reste « en attente » tant que ce service n'existe pas (voir CAD-S36-2). Un fichier déposé n'est pas analysé.
- **Étape manuelle** : un catalogue incomplet si les analystes oublient de déposer.
- **Rattachement non contrôlé** : un document est rattaché à un objet par type et identifiant, sans contrôle automatique. Les contrôles d'orphelins de D70 ne couvrent pas ce lien.
- **Rôle manquant** : décider qui dépose et qui lit, donc créer ou réutiliser un rôle.
- **Sauvegardes** : le dossier des documents est inclus dans le plan de sauvegarde (à vérifier à l'installation).

## Recommandation
**B : dépôt manuel via le module de documents**, avec une évolution possible vers **C** si le volume le justifie. B a la meilleure note, ne change rien aux règles de sécurité, et reste en tête dans le scénario le plus favorable à C. La grille et la recommandation concordent. D n'est pas recommandée : elle déplace le problème vers l'hébergeur Streamlit au lieu de le résoudre.

## Décision attendue
| Réf. | Question | Réponse attendue |
|---|---|---|
| **ARB-ANA-1** | Quelle option ? | **A**, **B**, **C**, **D**, ou **B puis C** |
| **ARB-ANA-2** | Qui lit ces productions (direction, commercial, Investudy, autres) ? | À préciser |
| **ARB-ANA-3** | Rattachement : à une entreprise de la base commerciale, à une catégorie seule, ou autre ? | À préciser |
| **ARB-ANA-4** | Validation par la conformité avant publication ? | Oui / non |
| **ARB-ANA-5** | Quel rôle pour les analystes qui déposent ? | À préciser |

**Action préalable (hors décision)** : vérifier qui peut voir aujourd'hui les applications Streamlit.

**Après la réponse** : consigner dans le registre des décisions (référence, date, qui, valeur) ; un ADR si l'option C est retenue (identifiant pour programme, interface d'envoi) ; puis seulement exécuter.

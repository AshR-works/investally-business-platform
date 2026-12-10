# Registre des exigences fonctionnelles

*Ouvert le 2026-12-08. Ce registre recueille ce que chaque plateforme doit **faire** (exigences fonctionnelles, réglementaires et de contrôle). Les exigences de **conception** (apparence, navigation) restent dans le [registre EXD](../design/exigences/REGISTRE-EXD.md) ; les **décisions** dans le [registre des décisions](../QUESTIONS-ET-DECISIONS.md).*

## Règles
1. **Un registre par plateforme**, dans son propre dossier : `finance/`, puis au besoin `rh/`, `crm/`, `assets/`, `administration/`, `identite/`.
2. **Identifiant stable** : préfixe de la plateforme, bloc, numéro (exemple : `FIN-DEP-03`). Un identifiant n'est jamais réutilisé ; une exigence abandonnée garde sa ligne avec le statut « Abandonnée » et le motif.
3. **Origine obligatoire** : chaque exigence cite d'où elle vient (cahier des charges d'un métier, texte réglementaire, décision D…, règle de cadrage, retour de test).
4. **Priorité** :
   - **V1** : incontournable avant la mise en production ; sans elle, la plateforme ne peut pas être utilisée légalement, sûrement ou utilement ;
   - **V2** : attendue peu après la mise en production ;
   - **Plus tard** : utile, sans échéance ;
   - **SO** : sans objet dans le contexte d'Investally (motif indiqué).
5. **Statut** : Proposée · À confirmer (avec le valideur nommé par sa fonction) · Validée (date, décision) · Abandonnée (motif).
6. **Valideur** : désigné par sa fonction, jamais par son nom ni son adresse.
7. **Confidentialité** : le dépôt est public. Aucun montant réel, nom, salaire, numéro de compte ni procédure interne détaillée ; les documents sources des métiers restent hors du dépôt, seule leur synthèse y figure.
8. **Pas de valeur réglementaire codée en dur** : un taux, un seuil ou une échéance est une donnée paramétrée, avec date d'effet, source et valideur.

## Registres
| Plateforme | Registre | État |
|---|---|---|
| Finance | [finance/](finance/README.md) | Premier jet (2026-12-08), issu du retour du responsable des affaires financières ; périmètre de la V1 décidé (option C, D94) ; en attente du RCCI |

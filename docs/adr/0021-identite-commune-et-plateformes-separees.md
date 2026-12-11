# ADR-0021 — Identité commune et quatre plateformes séparées

| | |
|---|---|
| **Statut** | Accepté (2026-12-03, D82) : validation **orale** par la Direction générale de la fiche annexée au rapport du 2026-12-01, rapportée par Henri Bebey. ~~Trace écrite à obtenir~~ : **plus exigée depuis le 2026-12-07 (D83)**, le DG étant tenu informé des avancées ; la validation reste orale. Question 10 (adresses) sans réponse. **Complète l'ADR-0020** (ses points « non décidés »). |
| **Contexte** | Après la démonstration du 2026-11-25, la Direction générale a demandé des applications distinctes qui ne s'exposent pas les unes aux autres. Cinq arbitrages ont été rédigés le 2026-11-25 ; la fiche de validation du 2026-12-01 en a condensé les choix en dix questions. Développeur seul (R9). Dépôt public : les personnes désignées ne sont pas nommées ici. |
| **Lié à** | ADR-0001 (monolithe modulaire), ADR-0005, ADR-0009, [ADR-0019](0019-finance-solution-propre.md), [ADR-0020](0020-rh-plateforme-separee.md), D70, D81, [architecture](../cadrages/plateformes-et-identite/ARBITRAGE-ARCHITECTURE-RESTRUCTURATION.md), [adressage](../cadrages/plateformes-et-identite/ARBITRAGE-ADRESSAGE-ET-ISOLATION-DES-APPLICATIONS.md), [parcours d'entrée](../cadrages/plateformes-et-identite/ARBITRAGE-PARCOURS-D-ENTREE-AUX-APPLICATIONS.md), [administration](../cadrages/plateformes-et-identite/ARBITRAGE-ADMINISTRATION-ET-SUPERVISION-DES-PLATEFORMES.md), [échanges](../cadrages/plateformes-et-identite/ARBITRAGE-ECHANGES-ET-EVENEMENTS-ENTRE-PLATEFORMES.md), [interfaces web](../cadrages/plateformes-et-identite/ARBITRAGE-INTERFACES-WEB.md) (branche `docs/arbitrage-interfaces-web`, non fusionnée), [cadrage de la préprod](../cadrages/plateformes-et-identite/CADRAGE-PREPROD-IDENTITE-ET-RH.md) |

## Options considérées
Celles des cinq arbitrages du 2026-11-25. Pour l'adressage, qui fixe le reste :
1. Statu quo : une adresse, une application, un espace par métier.
2. Une adresse, plusieurs applications derrière une passerelle.
3. **Une adresse par application, et une connexion commune à sa propre adresse.**
4. Hybride : portail, RH et Finances à part, CRM et Assets regroupés (recommandée « sous condition » par l'équipe).

## Réponses de la Direction générale
| N° | Question de la fiche | Réponse | Source |
|---|---|---|---|
| 1 | Que doit-il être impossible ? | **Les deux** : qu'un employé accède à un métier qui ne le concerne pas, **et** qu'un incident dans une application atteigne les autres | Rapportée explicitement |
| 2 | Comment entre-t-on ? | Compte unique, connexion commune, lien propre par plateforme, **aucune liste des plateformes avant la connexion** (parcours, option C). **Précision** : « connexion commune » = même compte et même écran de connexion pour tout le monde, **une session par plateforme** | Rapportée explicitement ; précision de la Direction produit, confirmée par le DG (2026-12-03) |
| 3 | Combien d'applications ? | **Quatre séparées** : RH, Finances, CRM (avec Investudy), Assets, construites par étapes (adressage, option 3) | Rapportée explicitement |
| 4 | Finances | Isolée dès la conception ; écritures comptables sans modification ni suppression | Comprise dans la validation globale ; confirmation écrite levée par D83 (2026-12-07) |
| 5 | Administration et supervision | Fonctions séparées, compte de secours ; supervision **technique**, sans lire le contenu des données ; suivi de l'activité des agents seulement après avis juridique et RH (administration, option C) | Rapportée explicitement |
| 6 | Échanges entre plateformes | Autorisés sur une **liste fermée validée par la Direction générale** ; jamais d'accès direct à la base d'une autre plateforme | Rapportée explicitement |
| 7 | Première version RH | Organigramme et absences ; demandes de formation après la mise en production ; contrats, parcours et présences non repris (= D81) | Comprise dans la validation globale ; confirmation écrite levée par D83 (2026-12-07) |
| 8 | Priorité | Identité commune, puis RH, puis Finance quand le responsable des affaires financières et le RCCI la jugent opérationnelle, **puis CRM et Assets** | Comprise dans la validation globale ; confirmation écrite levée par D83 (2026-12-07) |
| 9 | Personnes à désigner | **Toutes désignées** (second administrateur des comptes, détenteur du compte de secours, administrateur de chaque plateforme). Noms consignés **hors du dépôt** | Rapportée explicitement |
| 10 | Adresses des plateformes | Qui crée les sous-domaines et les certificats, et quand | **Sans réponse** |

## Décision
- **Quatre plateformes séparées** (RH, Finances, CRM avec Investudy, Assets), chacune avec **son processus, sa base de données et son adresse**.
- **Une base unique de comptes** (un compte par personne, des **accès par plateforme**) et **un même écran de connexion**, composant partagé affiché **à l'adresse de chaque plateforme**. Aucune liste des plateformes avant la connexion ; une plateforme sans accès répond de façon neutre (règle « introuvable »).
- **Une session par plateforme** : changer de plateforme demande de se reconnecter, second facteur compris. Ni fournisseur d'identité de type OIDC, ni cookie sur le domaine parent, ni déconnexion unique, ni application de connexion séparée ([arbitrage des interfaces web](../cadrages/plateformes-et-identite/ARBITRAGE-INTERFACES-WEB.md), section 2).
- **Isolation des pannes** : l'arrêt ou l'erreur d'une plateforme ne doit pas rendre les autres indisponibles. Seul le service des comptes reste un point commun, assumé : sans lui, personne ne se connecte nulle part.
- **Aucun compte ne réunit tous les droits** : administrateurs des comptes (deux personnes nominatives au moins), superviseur technique (sans contenu des données), administrateur par plateforme, compte de secours (second facteur, usage exceptionnel, alerte à chaque utilisation). L'administration des comptes est une **application à part** (option D des interfaces web). Le rôle Super administrateur actuel est découpé. La forme des comptes d'administration est en arbitrage (IW-6).
- **Échanges entre plateformes** par un seul canal contrôlé, sur une liste fermée d'événements validée par la Direction générale.
- **Ordre** : identité, RH, Finance, puis CRM et Assets. Aucune date de mise en production n'est fixée par cet ADR.

## Ce qui n'est pas décidé ici (Direction produit)
1. ✅ **Décidé (D87 : un seul dépôt, déploiements séparés).** **Organisation du code** : même dépôt et bibliothèques communes avec des déploiements séparés (prolongement de l'option D de l'arbitrage d'architecture), ou dépôts séparés. Les options A et B de cet arbitrage (un seul processus) sont **écartées de fait** par les réponses 1 et 3.
2. ✅ **Décidé (D85, CAD-PP-2 = C : une instance par plateforme).** **Niveau d'isolation des bases** : une instance PostgreSQL par plateforme, ou plusieurs bases dans une même instance (point commun de panne). Voir le cadrage de la préprod (CAD-PP-2).
3. ✅ **Décidé (D87 : un serveur partagé, un serveur dédié à la Finance ; arborescence `deploy/plateformes/`).** **Hébergement** : un serveur avec des réseaux isolés, ou un serveur par plateforme ; fournisseur (D63, défauts non confirmés).
4. ✅ **Décidé (D87 : boîte d'envoi et interface interne signée, option B).** **Mécanisme d'échange** : boîte d'envoi et interface interne signée (option B, recommandée), ou courtier de messages (option C) ; liste initiale des événements à soumettre au DG.
5. ✅ **Décidé (D86 ; service des comptes séparé : [ADR-0022](0022-service-des-comptes-separe.md)).** **Sessions et comptes** (sous-décisions IW-1 à IW-7 de l'arbitrage des interfaces web) : durée des sessions (IW-3), révocation (IW-4), service des comptes dans un processus séparé ou non (IW-5 ; la réponse 1 penche pour un processus séparé), comptes d'administration (IW-6), compte de secours (IW-7).
6. ✅ **Décidé (D87 : journal complet par plateforme et remontée expurgée).** **Audit** : journal complet par plateforme et remontée expurgée au superviseur (recommandé), ou autre.
7. **Interface** : **décidée** le 2026-12-03 par la Direction produit (option D : un Next.js par plateforme, créé au fil de la construction, et une application Administration). Avec quatre plateformes séparées, cela fait **cinq** applications web : RH, Finance, CRM, Assets, Administration. L'arbitrage, rédigé avant la réponse 3, mentionne encore « CRM avec Assets » : à corriger.

## Conséquences
- (+) Répond à la lecture littérale de la demande du DG : ni accès ni panne ne traversent les plateformes.
- (+) RH et Finances (données personnelles, données comptables) sont isolées dès le départ.
- (−) **Charge** : cinq déploiements, cinq bases, cinq sauvegardes et autant de restaurations à éprouver, pour un développeur seul. C'est le coût principal de la réponse 1 « les deux ».
- (−) **Comptes** : le mot de passe est saisi à plusieurs adresses ; une plateforme compromise pourrait le capturer (atténué par le second facteur exigé partout, une politique de sécurité du contenu stricte et l'isolation). Une correction de sécurité de la connexion impose de redéployer toutes les plateformes. Le service des comptes est le point unique de défaillance pour l'entrée.
- (−) **Confort** : se reconnecter, second facteur compris, à chaque changement de plateforme.
- (−) **DNS** : cinq adresses à créer (quatre plateformes et l'Administration), avec certificats ; bloqué tant que la question 10 n'a pas de réponse.
- (−) **D70** (un schéma par contexte dans une base) ne vaut plus qu'**à l'intérieur** d'une plateforme ; entre plateformes, les références passent par le canal d'échange.
- (−) L'ADR-0005 (CRM séparé de l'ERP, statut « Proposé ») et l'ADR-0009 (RH légère dans le CRM) sont dépassés ; leur statut est à mettre à jour dans un lot séparé.
- (−) Validation **orale** seulement : une contestation ultérieure n'aurait pas de trace. **Risque assumé** par la Direction produit le 2026-12-07 (D83).

## Avant tout code
- ~~Obtenir la trace écrite (fiche signée ou e-mail)~~ : levé par D83 (2026-12-07). Obtenir la réponse à la **question 10** avant l'installation de la préprod.
- Trancher les sous-décisions ci-dessus nécessaires à la préprod (cadrage de la préprod).
- Consigner les noms désignés (question 9) dans un document **hors dépôt**.

# Fiche de rencontre avec la Direction générale — accès Google, DNS et exploitation de la V1

*2026-11-10 · À préparer pour l'échange avec la Direction générale · Ce document nomme des **fonctions**, jamais des personnes ni des secrets : le dépôt est public. Il découle de l'[ADR-0010](../../adr/0010-hebergement-v1-serveur-virtuel-et-relais-google.md) (décisions D60 à D63).*

## Pourquoi cet échange
La V1 (accès à la plateforme, sessions, paramètres de compte, RH) envoie des e-mails (invitations, mot de passe oublié) par **Google Workspace** et se déploie sur un **serveur virtuel**. Trois choses ne peuvent pas être faites par l'équipe technique seule : **configurer le côté Google**, **modifier le DNS du domaine**, **engager la dépense du serveur**. Sans elles, la V1 reste une démonstration.

## Ce qu'on a observé (DNS publics, 2026-11-10)
| Élément | Constat | Conséquence |
|---|---|---|
| Messagerie | MX chez Google | Google Workspace est bien la messagerie actuelle |
| Où est le DNS | Serveurs de noms d'un hébergeur français (pas Google, pas Cloudflare) | C'est **là** qu'il faut ajouter des enregistrements ; savoir **qui détient ce compte** |
| SPF | Déclare un service d'envoi transactionnel et l'hébergeur ; **ne déclare pas Google** | Il faut **ajouter** Google, sans retirer l'existant |
| DMARC | Aucun | À publier, d'abord en surveillance |
| DKIM Google | Aucune clé sur le sélecteur par défaut | À générer dans la console d'administration Google, puis à publier |
| Site de formation | Un sous-domaine pointe vers un hébergeur de sites (Webflow) | Ce site ne peut pas héberger la plateforme (pas de code serveur ni de base de données) : la plateforme va sur le serveur virtuel, sur **un autre sous-domaine** ; le site vitrine reste où il est |

## Ce qu'il faut obtenir
1. **Qui est super administrateur de Google Workspace ?** Il doit : autoriser le **relais SMTP par adresse IP** (avec l'IP du serveur, connue après l'achat), créer l'**adresse d'expédition** de la plateforme et **générer la clé DKIM**. *À vérifier avec Google : si un rôle délégué suffit à la place du super administrateur.*
2. **Qui détient le compte de l'hébergeur DNS du domaine ?** Soit un accès délégué à l'équipe technique, soit une personne qui ajoute les enregistrements que nous lui transmettons : un enregistrement pour le **sous-domaine de la plateforme**, la mise à jour du **SPF**, la **clé DKIM**, le **DMARC**.
3. **À quoi sert le service d'envoi déjà déclaré dans le SPF ?** (site, lettre d'information ?) Il ne doit pas être cassé.
4. **Migration vers Microsoft 365** : date prévue, les adresses resteront-elles identiques, qui modifiera le DNS à ce moment ? (Les enregistrements ci-dessus changeront une seconde fois.) *Questions détaillées dans la section suivante.*
5. **Le serveur** : accord sur la dépense mensuelle, **qui paie et qui détient le compte** chez le fournisseur (la dépendance à une seule personne est un risque).
6. **Second administrateur** : qui peut être **second SuperAdmin** de la plateforme, et **second opérateur** du serveur (sauvegardes, reprise) ?
7. **Données du personnel** : qui valide la durée de conservation et la base légale avant d'y mettre de vraies fiches RH (questions D11, D65) ?
8. **Titulaire du nom de domaine** : qui est le titulaire chez le registrar, qui paie et renouvelle, à quelle date d'échéance ? Le titulaire est-il la société ou une personne ? (Un domaine détenu par une seule personne est un risque de continuité.)
9. **Site de formation (Webflow)** : qui détient le compte et paie l'abonnement, quel plan est souscrit (un domaine personnalisé exige un plan « Site »), et quelle entité le site représente-t-il (il se présente comme une association, alors que le service est commercial) ?
10. **Nouveau site web** : veut-on refondre le site de formation dans l'outil actuel (aucun achat à prévoir) ou le déplacer ailleurs ? Les mentions légales, les contacts et les logos d'institutions affichés (partenariats ou simples références ?) sont-ils à corriger dans ce cadre ?

## Migration vers Microsoft 365 — questions détaillées
La migration est détenue par la Direction générale et en pause. Elle conditionne le DNS, l'envoi d'e-mails de la plateforme et, peut-être, la connexion des utilisateurs. Ces questions servent à savoir **ce qui change pour la plateforme, et quand**.

**Décision et calendrier**
1. La migration est-elle confirmée, annulée ou reportée ? Pourquoi est-elle en pause, et qu'est-ce qui la relancerait ?
2. Quelle est la date cible de bascule ? Qui décide, et qui est le porteur du projet (fonction) ?
3. L'abonnement Google Workspace s'arrête-t-il, et à quelle échéance de facturation ? Y aura-t-il un double abonnement pendant la transition, et qui le paie ?

**Compte et licences Microsoft**
4. Le compte (« tenant ») Microsoft existe-t-il déjà ? Si oui, qui y est administrateur général, et existe-t-il un second administrateur ?
5. Quelles licences sont prévues (plan, nombre d'utilisateurs, comptes partagés ou techniques) ? Qui paie ?
6. Le domaine du service est-il déjà déclaré et vérifié côté Microsoft, ou le sera-t-il à la bascule ?

**Adresses et données**
7. Les adresses actuelles resteront-elles **strictement identiques** (pas de changement de domaine ni de format) ? Quels alias, listes de diffusion et boîtes partagées existent ?
8. Que migre-t-on : courriels, agendas, contacts, fichiers du Drive ? Qui exécute la migration, avec quel outil, et combien de temps ?
9. Combien de temps garde-t-on les données côté Google après la bascule (conservation, base légale) ? Qui valide ?

**DNS et messagerie pendant la bascule**
10. Y a-t-il une période de coexistence (certains utilisateurs chez Google, d'autres chez Microsoft) ? Quelle durée, et comment le courrier est-il acheminé ?
11. Qui modifie l'enregistrement de messagerie (MX) et à quelle date ? Quelle coupure de messagerie est acceptable ?
12. Le service d'envoi transactionnel déjà déclaré (SPF) doit-il être conservé après la bascule ? Qui republie SPF, DKIM et DMARC pour Microsoft ?

**Impact sur la plateforme**
13. À quelle date veut-on que la plateforme envoie ses e-mails par Microsoft plutôt que par le relais Google ? (Le relais Google est provisoire ; la configuration de production d'origine prévoyait Microsoft.) Qui crée l'adresse d'expédition et l'autorisation d'envoi côté Microsoft ?
14. Souhaite-t-on, à terme, que les utilisateurs se connectent à la plateforme avec leur compte Microsoft (authentification unique) ? Si oui, c'est un chantier à part qui touche la sécurité et les rôles : à arbitrer avant la V2.
15. Que se passe-t-il pour les comptes de la plateforme quand l'adresse d'un utilisateur change de fournisseur de messagerie ? (Les e-mails d'invitation et de mot de passe oublié doivent continuer d'arriver pendant la transition.)

**Utilisateurs et reprise**
16. Qui prévient et accompagne les utilisateurs (nouvelle interface, configuration des téléphones et de l'authentification à deux facteurs) ? Qui est le support pendant la bascule ?
17. Quel est le plan de retour arrière si la bascule échoue ?

## Ce que l'équipe technique fera ensuite, dans l'ordre
1. Image de l'interface, composition exécutée pour de vrai, sauvegardes quotidiennes hors serveur.
2. Adaptateur d'envoi par le relais Google, essayé avec de vraies adresses.
3. Pages « prévu pour les prochaines mises à jour » pour tout ce qui est hors V1.
4. Création des vrais comptes et enrôlement du second facteur, un à un.
5. Essai de bout en bout avant d'ouvrir à toute l'équipe.

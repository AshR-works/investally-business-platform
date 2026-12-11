# Jet RH : présentation aux Ressources humaines

**Date** : 2026-12-03 · **Décision de référence** : [ARBITRAGE-JET-RH.md](ARBITRAGE-JET-RH.md) (« A et D », Direction produit, 2026-12-03) · **Public** : la Direction produit, qui présente ; les Ressources humaines, qui jugent.

> **Ceci est un jet, pas la version finale.** Toutes les personnes, adresses et absences affichées sont **fictives** (jeu de démonstration). L'écran, le menu et les parcours sont là pour recueillir l'avis de la RH ; les finitions, les données réelles, la mise en ligne et plusieurs fonctions viendront après sa validation. Rien de ce qui est montré n'est figé.

## Ce que la RH va voir
| Moment | Ce qui est montré | Option de l'arbitrage |
|---|---|---|
| 1. Première rencontre | L'application actuelle limitée à la connexion et à la RH (mode V1) : les écrans RH tels qu'ils existent aujourd'hui | D |
| 2. Forme cible | Une **application RH à part** (son adresse, son menu, ses écrans), avec **le même compte et le même écran de connexion** que les autres plateformes | A |

Les deux applications utilisent la même API et la même base : ce qui est saisi dans l'une se voit dans l'autre.

## Préparer la démonstration (poste du présentateur)
Prérequis : dépôt à jour, `pnpm install --frozen-lockfile`, Node 22 (voir [GUIDE-EXECUTION-LOCALE.md](../../GUIDE-EXECUTION-LOCALE.md)).

**Pour lancer et vérifier soi-même chaque version du jet** (CRM seul, D, A, les deux ensemble, mode développement, compilation seule, qualité) avec les commandes exactes, les adresses et les résultats attendus : fiche de test [jet-rh](../../tests/sessions/jet-rh.md).

**Toujours le seed `demo`** : les seeds `organisation` contiennent les vraies fiches du personnel et ne doivent pas être montrés.

1. Partir d'un environnement local propre, chargé avec le jeu fictif (si un autre seed a déjà été chargé : `node scripts/local-stack.mjs reset`, taper OUI) :
   ```bash
   node scripts/local-stack.mjs --seed=demo --version-rh --rebuild
   ```
   C'est le **moment 1 (D)** : `http://127.0.0.1:3000`. Les mots de passe des comptes fictifs sont affichés au premier chargement et conservés dans `..\investally-local\demo-accounts.json`.
2. Arrêter (`Ctrl+C`), puis relancer avec l'application RH pour le **moment 2 (A)** :
   ```bash
   node scripts/local-stack.mjs --seed=demo --version-rh --avec-rh
   ```
   Application RH : `http://127.0.0.1:3002` · application actuelle : `http://127.0.0.1:3000`.
3. **Avant la réunion**, se connecter une fois avec chaque compte utilisé ci-dessous pour enrôler le second facteur (QR code dans une application d'authentification) : l'enrôlement en direct prend du temps et n'est pas l'objet de la rencontre.
4. En local, les deux applications partagent l'hôte `127.0.0.1` : **se connecter sur l'une remplace la session de l'autre**. Pour passer d'un compte à l'autre sans attendre, ouvrir un second navigateur (ou une fenêtre privée) par compte.

## Comptes fictifs à utiliser (domaine `demo.investally.test`)
| Compte | Rôle | Fiche du personnel fictive | Sert à montrer |
|---|---|---|---|
| `rh@` | RH | Directrice générale adjointe (finances et RH) | Annuaire, personnel, organigramme, soldes, paramètres des congés, calendrier de toute l'équipe |
| `commercial@` | Responsable commercial | Responsable du service Commercial | **Approbation** des demandes de ses collaborateurs directs (deux demandes attendent) |
| `compte1@` | Chargée de compte | Chargée de compte (responsable : `commercial@`) | **Demande de congé** d'un employé, suivi de son solde |
| `direction@` | Direction | — | Vue de la direction (lecture de toute l'équipe) |

Mots de passe : `..\investally-local\demo-accounts.json` (local, hors dépôt). Le jeu contient dix fiches fictives (dont une personne sortie), une hiérarchie sur trois niveaux et des absences dans tous les états : à valider, validée, refusée, demi-journée, saisie par la RH.

## Déroulé proposé (50 minutes)
| Durée | Étape | Compte | Ce qu'on regarde |
|---|---|---|---|
| 5 min | Cadre | — | Lire l'avertissement en tête de cette fiche : jet, données fictives, rien de figé |
| 10 min | **D** sur `:3000` | `rh@` | Le menu ne propose que la RH ; annuaire, organigramme, absences tels qu'aujourd'hui |
| 5 min | **A** : connexion sur `:3002` | `compte1@` | Même écran de connexion, code du second facteur, arrivée dans l'application RH (menu propre à la RH, aucune autre plateforme) |
| 5 min | Demande de congé | `compte1@` | « Absences et congés » → « Demander une absence » : type, période, demi-journée, motif ; le solde se met à jour |
| 5 min | Approbation (Manager d'équipe) | `commercial@` | Profil « Responsable commercial, Manager d'équipe » (D84). « Absences et congés » → onglet « À valider » : seulement les demandes de ses collaborateurs directs ; valider, ou refuser avec un motif (obligatoire, vu par l’employé) ; la décision se voit chez `compte1@` |
| 5 min | Présences (RH-5b) | `commercial@`, puis `compte1@` | « Présences » : le manager voit son équipe et déclare pour une collaboratrice (sur site, télétravail, déplacement ; ni heure ni lieu) ; `compte1@` ne voit que sa ligne, avec la déclaration |
| 5 min | Organigramme et personnel | `rh@` | Qui rend compte à qui ; fiche d'un employé (identité professionnelle seulement) ; calendrier de l'équipe ; soldes |
| 10 min | Questions | — | La fiche ci-dessous, remplie avec la RH |

Le thème sombre (bouton lune en haut à droite) peut être montré à tout moment.

## Ce que le jet ne montre pas (et pourquoi)
- **Contrats, parcours d'intégration et de départ** : existent dans l'application actuelle mais ne sont **pas** repris dans la V1 (D191, confirmé par la DGA : D83). Les **présences** sont revenues avec le Manager d'équipe (RH-5b) ; les congés sont passés à **30 jours ouvrés par an** (RH-5c).
- **Justificatifs d'absence** (dépôt de fichiers) : pas encore prévus (PP-Q4).
- **Données réelles, adresses définitives, une session distincte par plateforme** : viendront avec la mise en production.

## Fiche de questions pour la RH
À remplir pendant la rencontre ; chaque réponse est reportée dans `docs/QUESTIONS-ET-DECISIONS.md`.

**Rencontre du vendredi 2026-12-04** avec la DGA, qui représente la RH pour le moment : jet validé avec trois spécifications (congés de 30 jours par an, profil « Manager d'équipe », parcours et liens aux contrats retirés) ; sur le reste, réponses par défaut retenues (D83 et D84, consignées le 2026-12-07).

| N° | Question | Réponse de la RH |
|---|---|---|
| Q1 | **Organigramme** : la présentation (qui rend compte à qui, services, postes) correspond-elle à la façon dont la RH voit l'organisation ? Que manque-t-il (intérims, postes vacants, double rattachement) ? | Aucune remarque : organigramme tel que présenté (D83) |
| Q2 | **Circuit d'approbation des congés** : le responsable direct valide, la RH voit tout et peut saisir pour un collègue. Est-ce le bon circuit ? Faut-il une seconde validation (RH, direction) au-delà d'une durée ou pour certains types ? Qui valide quand le responsable est absent ? | Aucune remarque : circuit actuel, sans seconde validation (D83) |
| Q3 | **Justificatifs d'absence et dépôt de fichiers (PP-Q4)** : quelles absences exigent une pièce (maladie, événement familial…) ? Qui la dépose, qui la voit, combien de temps la garder ? Une absence sans pièce est-elle bloquée ou seulement signalée ? | Aucune remarque : pas de justificatif ni de dépôt de fichier dans la V1 (D83, PP-Q4) |
| Q4 | **Contrats, parcours, présences (D191)** : la RH a-t-elle besoin de l'un d'eux dès la première version ? Lequel en premier, et pour quel usage concret ? | Contrats et parcours retirés de l'application RH ; **présences reprises**, gérées par le manager d'équipe (D83, D84) |
| Q5 | **Validation du jet et recette (CAD-PP-4)** : qui, côté RH, valide ce jet ? Qui prononcera la recette de la version finale, et sur quels critères ? | La DGA valide le jet et prononcera la recette métier (D83) |
| Q6 | Remarques libres sur les écrans (libellés, ordre du menu, informations manquantes ou inutiles) | Congés de **30 jours par an** ; profil **« Manager d'équipe »** qui gère les présences et absences de ses collaborateurs (D83, D84) |

## Après la rencontre
- Reporter les réponses dans `docs/QUESTIONS-ET-DECISIONS.md` et, si elles changent le périmètre, ouvrir l'arbitrage correspondant (méthode d'arbitrage).
- Arrêter la pile locale (`Ctrl+C`) : rien ne doit rester lancé.

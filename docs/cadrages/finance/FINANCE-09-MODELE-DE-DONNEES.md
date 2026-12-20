# Finance — 09. Modèle de données de la V1 (proposition)

*2026-12-11 · Lot R0, livrable 2. Validé avec l'[ADR-0024](../../adr/0024-plateforme-finance.md) le 2026-12-11 (FR0-1, D98) ; à faire relire par le RAF. Sources : [cahier de paramétrage et cas de test du RAF](FINANCE-07-PARAMETRAGE-ET-CAS-DE-TEST-RAF.md) (règles RG), [registre des exigences](../../exigences/finance/REGISTRE-EXIGENCES-FINANCE.md) (FIN-…), [cadrage des dépenses](CADRAGE-FINANCE-BUDGETS-ET-DEPENSES.md) (F-B…). Les noms sont indicatifs ; les colonnes techniques communes (identifiant UUID v7, dates de création et de mise à jour, auteur) ne sont pas répétées.*

## 1. Conventions
- **Une base** `finance` (instance dédiée, D85), **un schéma par contexte** (D70) : `comptabilite` (paramétrage et écritures du noyau comptable, un seul contexte, D102), `tiers`, `facturation`, `depenses`, `tresorerie`, `reprise`, `audit`. Aucune clé étrangère d'un schéma vers un autre.
- **Mis en œuvre** (R1a-2, D100, D101, D102) : dossier, exercices, périodes, plan de comptes, journaux, compteurs, pièces et lignes, avec leurs garanties en base ; le reste des sections 2 et 3 attend les pièces du RAF.
- **Montants** : `bigint`, francs CFA entiers (RG-DOS-02, FIN-SOC-06). **Taux** : `numeric(7,4)` en pour cent (19,2500).
- **Dossier partout** : chaque table de gestion porte `dossier_id` ; les droits et les requêtes filtrent toujours par dossier (FIN-SOC-03, FIN-SOC-11). Le modèle en accepte plusieurs : le groupe Investally (D124, ADR-0025) a une société par entité juridique, rattachée à Investally, et les droits par société passent par les habilitations (G-a).
- **Comptes utilisateurs** : identifiants UUID du service des comptes, **sans clé étrangère** (comme la RH, D161).
- **Historisation** : un paramètre qui change (taux, régime, système comptable) reçoit une **nouvelle version datée** ; l'ancienne reste (RG-DOS-08, RG-TVA-06, FIN-SOC-07).
- **Suppression** : interdite sur les données mouvementées ; désactivation ou annulation motivée (FIN-SOC-05).

## 2. Paramétrage (schéma `comptabilite`, R1 ; D102)
| Table | Champs principaux | Invariants |
|---|---|---|
| `pays` | code ISO, nom, zone (CEMAC, UEMOA, autre), devise (XAF, XOF), libellé et format de l'identifiant fiscal, plafond des espèces | Devise déduite de la zone |
| `dossier` | raison sociale, société mère (D124 : Investally en tête de groupe, un seul niveau, gardé en base), forme juridique, pays, RCCM, identifiant fiscal (NIU), centre des impôts, longueur des comptes (6 à 10), compte de résultat bénéfice et perte | Devise figée après la première écriture (RG-DOS-01). **Fiche d'identité** (G-b, D127) : sigle, forme juridique, activité et régime fiscal ajoutés à la raison sociale, au NIU et au RCCM ; raison sociale non vide (garantie en base) et unique dans le groupe (API) ; tout est modifiable et audité, sauf la longueur des comptes et la devise. Création d'une société rattachée avec **copie** du plan, des journaux et des codes de taxe d'une société du groupe, et ouverture du premier exercice, dans une seule transaction |
| `habilitation` | personne (identifiant du service des comptes), portée (GROUPE ou SOCIETE), société (pour SOCIETE), accordée le, par, retirée le, par | **Créée** (G-a, D124, ADR-0025) : portée cohérente, une seule habilitation active par personne et par portée, jamais supprimée, seul le retrait change (H1 à H4) |
| `dossier_regime` | dossier, régime d'imposition, assujetti à la TVA, système (normal ou SMT), date d'effet | Historisé (RG-DOS-08) |
| `exercice` | dossier, début, fin, statut (ouvert, clos), date de clôture | Contigus, sans chevauchement (RG-DOS-04) ; au plus deux ouverts (RG-DOS-05, H6) |
| `periode` | exercice, mois, statut (ouverte, close), close le, close par | Une pièce ne se date pas dans une période close (RG-JNL-03, FIN-CLO-01) |
| `verrouillage` | dossier, date pour les utilisateurs, date pour tous, posée par | Plus aucune saisie avant ces dates (S10) |
| `compte` | dossier, numéro, libellé, classe, type, nature, rubrique des états financiers, lettrable, collectif, code de taxe par défaut, sens habituel, actif | Numéro unique par dossier (RG-PC-01) ; numéro figé dès le premier mouvement (RG-PC-05) ; rubrique obligatoire pour les classes 1 à 8 avant les états (RG-PC-06) |
| `code_taxe` | pays, code, libellé, sens (vente, achat, pour compte, retenue), compte de taxe, compte miroir, exigibilité, compte d'attente, prix TTC, rubrique de déclaration | — |
| `code_taxe_version` | code de taxe, taux, taxes additionnelles, valable du, au | Pas de chevauchement ; une version utilisée n'est plus modifiée (RG-TVA-06) |
| `journal` | dossier, code, libellé, type (achats, ventes, banque, mobile money, caisse, OD, à-nouveaux, paie), compte de contrepartie, préfixe, remise à zéro, codes de taxe autorisés, actif | Contrepartie obligatoire pour banque, mobile money et caisse ; journal AN alimenté par la clôture et la reprise seulement (RG-JNL-07) |
| `compteur_piece` | journal, exercice, dernier numéro | Verrouillé dans la transaction de validation (RG-JNL-04) |
| `axe_analytique`, `section_analytique` | dossier, code, libellé, actif | Un seul axe en V1 (FIN-CPT-13, D97) |

## 3. Comptabilité (`comptabilite`, R1)
| Table | Champs principaux | Invariants |
|---|---|---|
| `piece` | dossier, journal, exercice, date, libellé, référence et date du justificatif, statut (brouillon, validée), numéro (à la validation), validée le, validée par, origine (saisie, facture, paiement, clôture, reprise), identifiant de l'objet d'origine, pièce contrepassée, pièce corrigée (RAF-1, D128 : validée après la contrepassation de l'origine, garanties C1 à C3), empreinte, empreinte précédente, créée par, modifiée par (liste, R1c-2) | Numéro unique par journal et exercice ; pièce validée ni modifiée ni supprimée (déclencheur) ; équilibrée à la validation (contrainte différée, RG-JNL-01) ; au moins deux lignes (RG-JNL-02) ; personne ne valide une pièce qu'il a créée ou modifiée (G9, R1c-2, D111) ; une seule contrepassation par pièce, dans le même journal, aux lignes inversées (G10, R1c-2) |
| `ligne` | pièce, rang, compte, tiers (si collectif), libellé, débit, crédit, code de taxe et version appliquée, base de taxe, échéance | Débit ou crédit, jamais les deux, jamais négatif (RG-JNL-02) ; tiers obligatoire sur un compte collectif (RG-PC-03) |
| `ligne_analytique` | ligne, section, pourcentage, montant | Total de 100 % par ligne ; écart d'arrondi sur la dernière |
| `lettrage` | dossier, compte, tiers, code, lettré le, par, délettré le, par, motif | Somme des lignes lettrées nulle pour un lettrage total ; délettrage tracé (FIN-CPT-07) |
| `ligne_lettrage` | lettrage, ligne, montant lettré | Lettrage partiel permis (RG-BQ-05) |
| `controle_chaine` | dossier, lancé le, origine (planifié ou manuel), par, résultat, pièces contrôlées, première pièce en défaut, rang, anomalie | Trace de chaque contrôle d'intégrité (FIN-CPT-14). **Créée** (D221, D103) : résultat calculé par la base à l'insertion, en ajout seul ; une chaîne qui raccourcit d'un contrôle à l'autre est un défaut |

**Chaînage** : l'empreinte d'une pièce est le SHA-256 de son contenu canonique (dossier, journal, numéro, date, lignes triées par rang, montants, comptes, tiers) suivi de l'empreinte de la pièce validée précédente du même dossier. La première pièce d'un dossier part d'une empreinte nulle.

**Éditions** (requêtes, pas de tables) : journal, grand livre général et auxiliaire, balance générale et auxiliaire, balance analytique, état préparatoire de TVA (R4).

## 4. Tiers (`tiers`, R2)
| Table | Champs principaux | Invariants |
|---|---|---|
| `tiers` | dossier, code, nom, catégorie (client, fournisseur, les deux, salarié, associé), compte collectif, pays, NIU, RCCM, régime fiscal, condition et mode de paiement, comptes par défaut, adresse, actif | Code unique (RG-TIE-01) ; collectif compatible avec la catégorie (RG-TIE-02) ; doublon de NIU ou RCCM signalé (RG-TIE-03) |
| `coordonnee_paiement` | tiers, type (banque, mobile money), coordonnées, statut (proposée, validée), proposée par, validée par | Validation par une autre personne (FIN-TIE-04) ; seules les coordonnées validées servent à payer |
| `regime_fiscal` | dossier, code, libellé, pièce exigée, mention sur facture | — |
| `regime_correspondance` | régime, code de taxe d'origine, code de remplacement, compte d'origine, compte de remplacement | — |
| `piece_justificative_tiers` | tiers, type (exonération, retenue), valable du, au, document | Exigée et valide à la date de la facture (RG-FIS-02) |
| `condition_paiement`, `condition_paiement_ligne` | code, libellé ; pourcentage ou solde, jours, fin de mois | Total de 100 % (RG-PAI-01) |
| `mode_reglement` | code, libellé, journal proposé, barème de frais, compte de frais | — |

## 5. Facturation (`facturation`, R2)
| Table | Champs principaux | Invariants |
|---|---|---|
| `categorie` | dossier, code, libellé, compte de produit, compte de charge, codes de taxe vente et achat, nature (bien, service, immobilisation), catégorie de budget | Nomenclature unique avec les budgets (H7) |
| `facture` | dossier, sens (vente, achat), type (facture, avoir), tiers, numéro (pour le fournisseur : son numéro), date, échéances, régime appliqué, statut (brouillon, validée, annulée), pièce comptable, facture d'origine (avoir), justificatif | Couple fournisseur et numéro unique (F-B8, FIN-DEP-05) ; validée = pièce comptable générée ; régime figé à la création (RG-FIS-03) |
| `facture_ligne` | facture, catégorie, libellé, quantité, prix, base, code de taxe et version, montant de taxe, compte, section analytique | Taxe arrondie au franc par ligne (RG-TVA-01) ; correction de ± 1 FCFA au plus (RG-TVA-02) |
| `echeance` | facture, rang, date, montant, reste dû | Arrondi porté sur la dernière (RG-PAI-03) |

## 6. Dépenses (`depenses`, R3)
| Table | Champs principaux | Invariants |
|---|---|---|
| `service` | dossier, code, libellé, responsable | — |
| `budget` | dossier, exercice, service, catégorie, montant initial | Publié = non modifiable (F-B2) |
| `budget_revision` | budget, montant, motif, date, auteur, approbateur | Révision datée et motivée |
| `seuil_approbation` | dossier, niveau, montant minimal, rôle ou personne approbatrice, valable du | Aucune valeur proposée (F-B4) |
| `demande_achat` | dossier, service, catégorie, objet, montant estimé, fournisseur pressenti, demandeur, statut, justificatif | Réserve le montant sur le budget dès la soumission |
| `decision_demande` | demande, niveau, décision, décidée par, le, motif | Nul n'approuve sa propre demande (F-B5) ; délégation datée (F-B11) |
| `commande` | demande, fournisseur, numéro, montant, statut | Engage le montant ; annulation motivée |
| `reception` | commande, date, quantités, reçue par, justificatif | Réception par une autre personne que le valideur (F-B6) |
| `rapprochement_facture` | facture d'achat, commande, réception, écart, statut | Écart bloquant au-delà de la tolérance (F-B7, FIN-DEP-04) |
| `caisse`, `mouvement_caisse`, `arrete_caisse` | plafond, compte ; dépense, justificatif ; solde théorique et compté, écart, visa | Plafond paramétré ; arrêté signé (FIN-DEP-07) |
| `delegation` | délégant, délégataire, rôle ou niveau, du, au, motif | Datée et tracée |

**Suivi budgétaire** (calculé) : réservé (demandes approuvées sans commande), engagé (commandes ouvertes), réalisé (factures validées), disponible.

## 7. Trésorerie (`tresorerie`, R4)
| Table | Champs principaux | Invariants |
|---|---|---|
| `compte_tresorerie` | dossier, type (banque, caisse, mobile money), établissement ou opérateur, numéro masqué, compte comptable, journal | Un journal par compte (FIN-TRE-01) |
| `paiement` | dossier, compte de trésorerie, tiers, date, montant, mode, frais, référence, statut (préparé, signé, constaté), justificatif, pièce comptable | Payé seulement sur coordonnées validées ; signatures selon les seuils (FIN-CTL-03) |
| `signature_paiement` | paiement, rang, signé par, le | Signataires distincts ; second facteur récent |
| `releve`, `releve_ligne` | compte, période, solde initial et final ; date, libellé, montant, référence | Saisie manuelle en V1 ; import en V2 (FIN-TRE-02) ; doublon refusé (RG-BQ-01) |
| `rapprochement` | compte, date, solde comptable, solde du relevé, écart expliqué, établi par, visé par | État à date (FIN-TRE-03, RG-BQ-04) |

## 8. Reprise (`reprise`, R5) et audit (`audit`, R1)
- `lot_reprise` : source, fichier, rejoué le, contrôles (balance au franc près), procès-verbal, signé par (FIN-REP-01, 02).
- `audit.entree` : qui, quoi, quand, objet, valeurs avant et après, motif, adresse (ADR-0004, RG-SEC-01) ; journal en ajout seul (aucune mise à jour ni suppression, déclencheur).

## 9. Points ouverts
| # | Point | Dépend de |
|---|---|---|
| M1 | Longueur des comptes et compte d'attente de la TVA à l'encaissement | H1, H2 (RAF) |
| M2 | Plusieurs dossiers (Investudy en comptes séparés ?) | Question 4 de la [note au RAF](FINANCE-06-NOTE-AU-RAF-PERIMETRE-V1.md) |
| M3 | Valeurs des seuils, signatures et actions incompatibles | RCCI (C1 à C3), FR0-3 |
| M4 | Opérations en devises (tables de cours datés) | FIN-TRE-07 : seulement s'il y en a |

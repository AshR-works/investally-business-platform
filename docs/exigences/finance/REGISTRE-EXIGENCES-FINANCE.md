# Registre des exigences de l'application Finance

*Premier jet, 2026-12-08. Toutes les exigences sont au statut **Proposée** tant que le valideur ne les a pas confirmées. Règles du registre : [../README.md](../README.md). Contexte et arbitrage : [note d'écart et d'orientation](../../cadrages/finance/FINANCE-05-ECARTS-CAHIER-DES-CHARGES-COMPTABLE.md).*

## Lecture
- **Origine** : identifiant du cahier des charges du responsable des affaires financières (PAR, SAI, TIE, LET, BAN, REG, REL, ANA, BUD, TVA, EFA, EDI, CLO, IMM, § n), règle du cadrage (F-B), texte (AUDCIF, CEMAC, COSUMAF), décision (D…) ou ajout pour le contexte africain (**AFR**).
- **Priorité** selon l'**option C**, retenue le 2026-12-08 (D96, [ADR-0023](../../adr/0023-finance-v1-socle-comptable-et-depenses.md)) ; les mentions « V1 si option C » valent donc **V1** : **V1** = incontournable avant la production ; **V2** = peu après ; **Plus tard** ; **SO** = sans objet (motif).
- **D97** (2026-12-11, [arbitrage](../../cadrages/finance/ARBITRAGE-FINANCE-ORDRE-V1-ET-INDISPENSABLES-RAF.md)) ajuste ce placement à la suite du cahier de paramétrage et des cas de test du RAF : ventilation analytique simple (FIN-CPT-13) et état préparatoire de la TVA mensuelle (FIN-FIS-02) en **V1** ; clôture annuelle et états financiers en V2 **avant la clôture du premier exercice tenu dans l'application** ; chaînage des écritures (FIN-CPT-14) ajouté.
- **Bloc** : regroupe les exigences par domaine. Pour mémoire, les options écartées : A (seuls les blocs SOC, CTL, BUD, DEP et TIE en V1) et B (toutes les exigences marquées M dans le cahier des charges en V1).
- **Valideur** : RAF = responsable des affaires financières · RCCI · DG · EC = expert-comptable · DP = Direction produit.

## 1. Socle (SOC)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-SOC-01 | Application web en français, sans installation sur le poste, sur la même identité que les autres plateformes (même compte, session propre à Finance) | § 6.1, D82 | V1 | DP |
| FIN-SOC-02 | Authentification forte (MFA) obligatoire pour tout profil Finance ; déconnexion après une heure d'inactivité | § 6.3, ADR-0006, D86 (IW-3) | V1 | DP |
| FIN-SOC-03 | Droits vérifiés côté serveur à chaque requête, par société, par fonction et par journal ; refus par défaut ; un objet hors portée est introuvable | § 7.2, SECURITY | V1 | DP, RCCI |
| FIN-SOC-04 | Journal d'audit inaltérable de toute action sensible (création, validation, annulation, clôture, paramétrage, export, connexion) : qui, quoi, quand, avant et après, motif | § 4, § 6.3, C4, F-B9 | V1 | RCCI |
| FIN-SOC-05 | Rien n'est supprimé : annulation motivée et tracée ; une pièce validée ne se modifie plus | SAI-05, F-B9, AUDCIF | V1 | RCCI, EC |
| FIN-SOC-06 | Montants en **XAF sans décimale** ; arrondis maîtrisés et documentés | AUDCIF, F-B1, AFR | V1 | RAF |
| FIN-SOC-07 | Aucun taux, seuil, échéance ni parité codé en dur : table de paramètres datés (date d'effet, source, valideur), historisée | D80, CLAUDE.md, AFR | V1 | RAF, EC |
| FIN-SOC-08 | Conservation dix ans des pièces, écritures et traces, restituables et lisibles pendant toute la durée | AUDCIF, COSUMAF, F-B10 | V1 | RAF, RCCI |
| FIN-SOC-09 | Sauvegardes quotidiennes chiffrées hors site ; restauration testée avant la production puis au moins une fois par an | § 6.3 | V1 | DP |
| FIN-SOC-10 | Tolérance aux coupures de courant et de réseau : saisie en cours conservée en brouillon, aucune pièce à moitié enregistrée ; écrans utilisables en bas débit | AFR | V1 | DP |
| FIN-SOC-11 | Multi-sociétés : dossiers séparés par entité juridique (Investally, Investudy si comptes séparés), bascule rapide | PAR-01, O3 | V1 si O3 confirme des comptes séparés | RAF |
| FIN-SOC-12 | API documentée (OpenAPI) pour les échanges avec les autres plateformes (RH pour la paie globale, CRM pour les commissions) | § 5.4 | V2 | DP |
| FIN-SOC-13 | Interface bilingue français et anglais | AFR | Plus tard | DG |

## 2. Contrôle interne (CTL), en attendant les réponses du RCCI
*Investally travaille comme si l'agrément COSUMAF était acquis (réponse à O2, 2026-12-07).*

| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-CTL-01 | Séparation des tâches paramétrable : matrice des actions incompatibles (demander, approuver, commander, réceptionner, enregistrer, payer, clôturer) appliquée par le serveur | C1, F-B5, F-B6, COSUMAF | V1 | RCCI |
| FIN-CTL-02 | Contrôle compensatoire tracé quand la séparation est impossible faute d'effectif (revue périodique des paiements, avec visa) | C2 | V1 | RCCI |
| FIN-CTL-03 | Signatures des paiements : nombre de signataires selon des seuils paramétrés ; double validation au-delà | C3 | V1 | RCCI, DG |
| FIN-CTL-04 | Profil RCCI et profil d'auditeur externe en lecture seule sur tout le périmètre, avec export | C7, cadrage § 5 | V1 | RCCI |
| FIN-CTL-05 | Revue périodique des droits d'accès préparée par l'application (qui a quel rôle, depuis quand) | C8 | V2 | RCCI |
| FIN-CTL-06 | Signalement automatique des anomalies : dépassement de budget, doublon de facture, paiement sans justificatif, écart facture et commande | C10, F-B3, F-B7, F-B8 | V1 | RCCI |
| FIN-CTL-07 | Vigilance sur les tiers et les paiements (identification du fournisseur, paiements inhabituels, opérations en devises) | C9, CEMAC n°02/24, n°02/18 | V1 (minimum : identification et justificatifs) | RCCI |
| FIN-CTL-08 | Délégation datée en cas d'absence d'un valideur, tracée | F-B11 | V1 | DG |
| FIN-CTL-09 | Aucun fonds ni titre de client ne transite par l'application : elle ne gère que les opérations propres de l'entreprise | COSUMAF | V1 | RCCI |

## 3. Budgets (BUD)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-BUD-01 | Budget par exercice civil, par service et par catégorie ; chaque catégorie rattachée à un compte de charges SYSCOHADA (classe 6, ou 2 pour une immobilisation) | F-B1, BUD-01, SYSCOHADA | V1 | RAF |
| FIN-BUD-02 | Budget publié non modifiable : révision datée et motivée | F-B2 | V1 | RAF |
| FIN-BUD-03 | Suivi en temps réel : réservé, engagé, réalisé, disponible | Cadrage § 3 | V1 | RAF |
| FIN-BUD-04 | Comparaison réel, budget et exercice précédent | BUD-01 | V2 | RAF |
| FIN-BUD-05 | Budget par section analytique et par période infra-annuelle | BUD-01, ANA-01 | Plus tard | RAF |

## 4. Dépenses (DEP)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-DEP-01 | Circuit : demande, approbation ou refus, bon de commande, réception, facture rapprochée, bonne à payer, paiement constaté | Cadrage § 3 | V1 | RAF |
| FIN-DEP-02 | Seuils d'approbation paramétrables par niveau ; nul n'approuve sa propre demande | F-B4, F-B5 | V1 | DG, RAF |
| FIN-DEP-03 | Dépassement de budget : alerte et approbation de niveau supérieur | F-B3 | V1 | DG |
| FIN-DEP-04 | Écart facture et commande bloquant au-delà d'une tolérance paramétrée (nulle par défaut) | F-B7 | V1 | RAF |
| FIN-DEP-05 | Unicité du couple fournisseur et numéro de facture | F-B8 | V1 | RAF |
| FIN-DEP-06 | Justificatif obligatoire à chaque étape (PDF ou image, y compris pièce papier numérisée avec cachet) | SAI-07, AUDCIF, AFR | V1 | RAF |
| FIN-DEP-07 | Petite caisse : dépenses en espèces avec plafond paramétré, pièce justificative, arrêté de caisse et réapprovisionnement | P6, AFR | V1 | RAF |
| FIN-DEP-08 | Dépenses récurrentes et abonnements | P6, SAI-06 | V2 | RAF |
| FIN-DEP-09 | Commissions des facilitateurs : déblocage depuis le CRM selon la règle retenue | R5 | V2 | RAF, RCCI |
| FIN-DEP-10 | Lecture automatique des factures fournisseurs (OCR) | SAI-08 | Plus tard | RAF |

## 5. Tiers (TIE)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-TIE-01 | Fiche fournisseur : raison sociale, **NIU**, régime fiscal, adresse, contacts, moyens de paiement (banque, mobile money), conditions de règlement | TIE-01, AFR | V1 | RAF |
| FIN-TIE-02 | Fiche client (pour les produits : formations Investudy, prestations) | TIE-01 | V1 si option C | RAF |
| FIN-TIE-03 | Consultation du compte de tiers : solde, échéances, historique | TIE-03 | V1 si option C | RAF |
| FIN-TIE-04 | Contrôle de cohérence de l'identifiant fiscal et des coordonnées de paiement ; toute modification de coordonnées bancaires tracée et validée par un tiers | TIE-02, CTL | V1 | RCCI |
| FIN-TIE-05 | Encours client autorisé et alertes | TIE-04 | Plus tard | RAF |

## 6. Comptabilité générale (CPT)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-CPT-01 | Plan de comptes SYSCOHADA révisé livré par défaut, extensible par subdivisions | PAR-04, SYSCOHADA | V1 si option C | EC |
| FIN-CPT-02 | Exercice de douze mois (année civile), sauf cas prévus par l'AUDCIF ; deux exercices ouverts au plus : le précédent tant qu'il n'est pas clos, ou le suivant ouvert par anticipation (cahier de paramétrage du RAF, RG-DOS-05 ; à confirmer, H6) | PAR-03, AUDCIF | V1 si option C | EC |
| FIN-CPT-03 | Journaux typés (achats, ventes, banque, caisse, mobile money, opérations diverses, à-nouveaux) et numérotation continue des pièces | PAR-06, AUDCIF | V1 si option C | EC |
| FIN-CPT-04 | Saisie en partie double, pièce équilibrée obligatoire ; brouillard puis validation irréversible ; correction par contre-passation | SAI-02, SAI-05, AUDCIF | V1 si option C | EC |
| FIN-CPT-05 | Génération automatique des écritures depuis le circuit de dépenses (facture, paiement), sans ressaisie | AFR, cadrage | V1 si option C | RAF |
| FIN-CPT-06 | Recherche multicritère d'écritures ; navigation de l'état vers l'écriture puis vers le justificatif | SAI-09, § 7.1 | V1 si option C | RAF |
| FIN-CPT-07 | Lettrage manuel des comptes de tiers, délettrage tracé | LET-01, LET-02 | V1 si option C | RAF |
| FIN-CPT-08 | Lettrage automatique | LET-01 | V2 | RAF |
| FIN-CPT-09 | Modèles de saisie, écritures récurrentes et extournes | PAR-08, SAI-06 | V2 | RAF |
| FIN-CPT-10 | Saisie rapide au clavier | SAI-01 | V2 | RAF |
| FIN-CPT-11 | Comptabilité analytique multi-axes | ANA-01 à ANA-03 | Plus tard | RAF |
| FIN-CPT-12 | Système minimal de trésorerie pour une société qui y est éligible | AUDCIF, O1 | Selon O1 | EC |
| FIN-CPT-13 | Ventilation analytique simple : un axe, des sections, répartition en pourcentage par ligne d'écriture, balance analytique (le multi-axes reste FIN-CPT-11) | CT-12, D97 | V1 | RAF |
| FIN-CPT-14 | Écritures validées chaînées par empreinte ; contrôle d'intégrité de la chaîne disponible à tout moment | RG-SEC-02, D97 | V1 | RAF, EC |

## 7. Trésorerie (TRE)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-TRE-01 | Comptes de trésorerie : banques, caisses, **portefeuilles mobile money** ; chacun avec son journal | AFR | V1 si option C | RAF |
| FIN-TRE-02 | Import des relevés bancaires et des relevés d'opérateur mobile money par fichier à format paramétrable (CSV, Excel) ; saisie manuelle en secours | BAN-01, AFR | V2 | RAF |
| FIN-TRE-03 | Rapprochement bancaire manuel et état de rapprochement à date | BAN-02, BAN-03 | V1 si option C | RAF, RCCI |
| FIN-TRE-04 | Rapprochement automatique avec règles d'affectation (frais bancaires, frais mobile money) | BAN-02 | V2 | RAF |
| FIN-TRE-05 | Échéancier fournisseurs et clients, balance âgée | REG-01 | V2 | RAF |
| FIN-TRE-06 | Fichiers de virement aux formats des banques locales | REG-02, AFR | Plus tard | RAF |
| FIN-TRE-07 | Opérations en devises : cours paramétré et daté (parité fixe euro et XAF paramétrée), justificatifs de change conservés | PAR-09, CEMAC n°02/18 | V1 si opérations en devises | RAF |
| FIN-TRE-08 | Trésorerie prévisionnelle | § 2 (lot 2) | Plus tard | RAF |
| FIN-TRE-09 | Relances clients | REL-01 | Plus tard | RAF |
| FIN-TRE-10 | Prélèvements, lettres de change et formats SEPA | REG-03, REG-04 | SO (formats européens) | — |

## 8. Fiscalité (FIS)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-FIS-01 | Codes taxes paramétrés et datés (TVA collectée et déductible, retenues à la source) ; calcul automatique à la saisie | PAR-07, SAI-03 | V1 si option C | EC |
| FIN-FIS-02 | États préparatoires des déclarations fiscales camerounaises périodiques (TVA, acomptes, retenues), avec détail des bases | TVA-01, TVA-03, AFR, RG-TVA-08 | **V1 pour l'état préparatoire de la TVA mensuelle** (D97) ; V2 pour les autres déclarations (liste et calendrier à fournir par l'EC) | EC |
| FIN-FIS-03 | Préparation de la déclaration statistique et fiscale annuelle à partir des états SYSCOHADA | EDI-05, AFR | V2, avant la clôture du premier exercice tenu dans l'application (D97) | EC |
| FIN-FIS-04 | Télédéclaration par le portail de l'administration fiscale | TVA-04 | Plus tard (à vérifier) | EC |
| FIN-FIS-05 | Facturation électronique selon le dispositif camerounais, s'il s'applique | EFA-01 à EFA-05 | À vérifier | EC |
| FIN-FIS-06 | Dispositif français (FEC, Factur-X, CA3, CA12, DES, indemnité de 40 €) | TVA, EFA, REL-02, § 4 | SO (droit français) | — |

## 9. Éditions et clôtures (EDI, CLO)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-EDI-01 | Journaux, grand livre, balance générale et auxiliaire | EDI-01, AUDCIF | V1 si option C | EC |
| FIN-EDI-02 | Export de toute liste et de tout état en PDF, Excel et CSV | EDI-03 | V1 | RAF |
| FIN-EDI-03 | Export comptable pour l'expert-comptable, au format qu'il indique | R3, SAI-10 | V1 | RAF, EC |
| FIN-EDI-04 | États financiers aux modèles SYSCOHADA (bilan, compte de résultat, tableau des flux, notes) | EDI-02, AUDCIF | V2, avant la clôture du premier exercice tenu dans l'application (D97) | EC |
| FIN-EDI-05 | Tableaux de bord de la direction (budget consommé, dépenses en attente, trésorerie) | EDI-04, O4 | V2 | DG |
| FIN-CLO-01 | Clôture de période interdisant toute saisie sur la période (au moins trimestrielle) | CLO-01, AUDCIF | V1 si option C | EC |
| FIN-CLO-02 | Clôture annuelle avec contrôles préalables (brouillards, équilibre, comptes d'attente) et génération des à-nouveaux | CLO-02 | V2, avant la clôture du premier exercice tenu dans l'application (D97) | EC |
| FIN-CLO-03 | Clôture définitive irréversible | CLO-03, AUDCIF | V2, avant la clôture du premier exercice tenu dans l'application (D97) | EC |
| FIN-CLO-04 | Écritures de régularisation assistées | CLO-04 | Plus tard | EC |

## 10. Immobilisations (IMM)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-IMM-01 | Fiches d'immobilisations, plans d'amortissement, cessions, tableaux aux modèles SYSCOHADA | IMM-01 à IMM-03 | Plus tard (lien avec la plateforme Assets) | EC |

## 11. Reprise et mise en service (REP)
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-REP-01 | Reprise de l'exercice en cours : budgets, engagements ouverts, factures en attente, et, si option C, soldes d'ouverture et tiers non lettrés | R4, § 5 | V1 | RAF |
| FIN-REP-02 | Outil de reprise rejouable, contrôles de balance au franc près, procès-verbal signé | § 5.2, § 5.3 | V1 si option C | RAF, EC |
| FIN-REP-03 | Fonctionnement en parallèle avec l'outil actuel pendant au moins une clôture de période | § 5.4 | V1 si option C | RAF |
| FIN-REP-04 | Bascule en début d'exercice, de préférence | § 8.1 | À décider | RAF, DG |
| FIN-REP-05 | Reprise depuis Sage 100 | § 5 | SO sauf fait nouveau (l'entreprise n'utilise pas Sage, ADR-0019) | RAF |

## 12. Recette et critères de mise en production
| Réf. | Exigence | Origine | Priorité | Valideur |
|---|---|---|---|---|
| FIN-REC-01 | Toutes les exigences V1 validées en recette par le RAF, avec fiche de test | § 8.3, S1 | V1 | RAF |
| FIN-REC-02 | Contrôle interne vérifié par le RCCI (séparation des tâches, piste d'audit, profils en lecture seule), avec tests de mutation sur les contrôles critiques | C1 à C10, CHARTE-DE-TESTS | V1 | RCCI |
| FIN-REC-03 | Aucune anomalie bloquante ou majeure ouverte | § 8.3 | V1 | RAF |
| FIN-REC-04 | Critère « opérationnelle » de D81 prononcé par le RAF et le RCCI | D81, S2 | V1 | RAF, RCCI |

# R1d-2 — Exports PDF et Excel des éditions : recette

*Branche `sprint/fin-r1d2-exports-pdf-excel` (partie de `sprint/fin-r1d-editions`) · 2026-12-14 · FIN-EDI-03 · décisions D112 (option B) et D113 (installation) · lot précédent : [R1d](SPRINT-FIN-R1D-RECETTE.md)*

Ce lot complète les éditions de R1d (balance générale, grand livre, journal) par deux exports produits **par l'API Finance** : un **PDF** au format retenu par D111, avec report de page, et un **classeur Excel**. Ils passent par le même droit `finance.report.export` et le même audit que le CSV.

## Ce qui est livré
| Livrable | Contenu |
|---|---|
| **Tableau commun** (`application/tableaux.ts`) | Une seule description de chaque édition (colonnes, lignes de détail, de report et de total, colonnes reportées de page en page). Le CSV, le PDF et le classeur en sont tirés et ne peuvent pas diverger ; le CSV de R1d est inchangé. |
| **Port `GenerateurDocument`** | Le service ne connaît que ce port. Les deux bibliothèques vivent derrière lui, dans l'infrastructure : on les remplace sans toucher aux éditions. |
| **PDF** (pdfkit 0.20.2) | A4 paysage, polices standard. En-tête sur chaque page : titre, dossier, période, « pièces validées seulement », devise, filtres, date et heure d'édition (heure de Douala). Titres de colonnes répétés sur chaque page. **Report de page** : la page se ferme sur « À reporter » (cumul depuis la première page des colonnes de mouvements) et la suivante s'ouvre sur « Report » du même montant. Les totaux qui ferment le tableau restent avec la dernière ligne de détail. « Page n / N » en pied. Montants groupés par milliers ; zéros laissés vides dans le détail ; dates JJ/MM/AAAA. Compressé. |
| **Classeur Excel** (exceljs 4.4.0) | Une feuille par édition, avec l'en-tête du dossier. Titres de colonnes en gras, **figés** et répétés à l'impression ; impression en paysage sur une page de large. Montants en **nombres** (format avec séparateur de milliers, zéros masqués dans le détail), dates en dates, totaux en gras, reports en italique. Une chaîne est toujours écrite comme du texte, jamais comme une formule. |
| **Routes** | `GET /dossiers/:id/editions/{balance, grand-livre, journal}/{csv, pdf, xlsx}` : un format inconnu donne 400. Nom de fichier daté par la période ; `Cache-Control: no-store`, `nosniff`, CSP `default-src 'none'`. L'audit « EXPORT » note le format (`CSV`, `PDF`, `XLSX`). |
| **Écran** | « Exporter en CSV », « Exporter en PDF » et « Exporter en Excel », réservés au droit d'export. |
| **Dépendances** (D113) | `pdfkit` 0.20.2 et `exceljs` 4.4.0, versions figées, aucun script d'installation. Une faille haute (`unzipper`) et une moyenne (`uuid`) des dépendances d'exceljs sont corrigées par `overrides`. Une faille moyenne (`glob`, non atteinte) reste et est inscrite en dette (D228). |

## Preuves (dossier de travail, 2026-12-14)
| Contrôle | Résultat |
|---|---|
| Unitaires de l'API Finance (module `editions`) | **17** : 7 de R1d ; **6** de mise en page (une page, plusieurs pages avec cumul repris, lignes non cumulées exclues, sans colonne cumulée, ligne trop haute, total final gardé avec la dernière ligne) ; **4** des générateurs (montants ; PDF relu : en-tête, « Page n / N », autant de « À reporter » et de « Report » que de changements de page, mêmes montants ; compression ; classeur relu par exceljs : en-tête, nombres, formats, titres figés, texte jamais formule) |
| Intégration (base jetable) | `editions` **8 / 8**, dont 2 nouveaux : PDF (en-têtes HTTP, A4 paysage, audit « PDF ») et classeur (relu : en-tête, ligne du compte à formule restée texte, total général, audit « XLSX ») ; droits PDF des huit rôles ; 400 format inconnu ; 404 exercice d'un autre dossier. Intégration complète de l'API Finance : **81 / 81**. |
| Aperçu relu à l'œil | Balance fictive de 120 comptes (8 pages) et grand livre de 60 lignes (3 pages) rendus en images et relus. Reports vérifiés à la main (153 000 puis 595 000 ; dernière page : 7 021 000 + 119 000 = 7 140 000). Un défaut trouvé et corrigé : le total général tombait seul sur une dernière page avec le seul report. |
| `finance-web` | **30 / 30** (adresses des formats, boutons d'export). |
| **Mutants** | `scripts/mutants/fin-r1d2-exports.py` : **9 / 9 tués**. Ceux de R1d (`fin-r1d-editions.py`) rejoués : **13 / 13 tués** |
| Qualité | Types, architecture (aucune violation, 1 060 modules), Prettier et ESLint propres. Unitaires : finance-api 90, accès 56, comptes 496, RH 249, CRM API 1 533 (1 ignoré), CRM web 864, hr-web 47, admin-web 26, finance-web 30. |
| Essai sur pile jetable | Pile neuve recompilée, plan reçu : les 20 pièces saisies par `saisie@` et validées par `comptable@`. Balance, grand livre et journal identiques à R1d (aucun écart avec le jeu d'essai). Exports par `comptable@` : PDF de la balance (1 page), du grand livre (4 pages), du journal (3 pages), classeur de la balance, tous en 200 avec le bon type. Export PDF refusé à `demandeur@` (403). Les PDF obtenus ont été rendus en images et relus : banque 8 175 000, caisse 680 000, totaux 20 082 708, solde net 0 ; report du journal 13 520 000 de chaque côté, vérifié à la main. |

## Limites
- **Polices standard** : un caractère hors du codage WinAnsi (alphabet non latin, symbole rare) s'imprime mal ; les accents français passent (D229). Le choix d'une police avec le design reste à faire.
- **pdfkit figé en 0.20.2** : la 0.21 ne se charge pas dans Jest sous Node 22 (D228).
- **Plafond inchangé** de 20 000 lignes par édition ; le PDF d'un grand livre de cette taille fait plusieurs centaines de pages.
- Les fichiers n'ont **pas été ouverts dans Excel ni dans un lecteur PDF** par l'équipe technique : le classeur a été relu par la bibliothèque et le PDF rendu en images. Scénarios 12 et 13 de la [fiche 76](tests/interfaces/76-editions-finance.md) à jouer.

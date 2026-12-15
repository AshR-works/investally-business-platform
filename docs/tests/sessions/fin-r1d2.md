# Fiche de test de session : R1d-2 (exports PDF et Excel des éditions)

*2026-12-14 · branche `sprint/fin-r1d2-exports-pdf-excel` · étiquette `r1d2-validated` · [recette](../../SPRINT-FIN-R1D2-RECETTE.md) · décisions D112, D113 · fiche d'écran [76](../interfaces/76-editions-finance.md). La recette fait foi.*

| # | Scénario | Comment le jouer | Attendu | Résultat |
|---|---|---|---|---|
| 1 | Dépendances | `pnpm install --frozen-lockfile` puis `pnpm audit --prod --filter @investally/finance-api` | pdfkit 0.20.2 et exceljs 4.4.0 ; aucune faille haute ; restent `glob` (D228) et `js-yaml` (D6) | ✅ |
| 2 | Report de page | `npx jest src/modules/editions` (mise en page) | « À reporter » = cumul depuis la première page, repris en « Report » ; total final gardé avec la dernière ligne | ✅ 6 unitaires |
| 3 | PDF relu | Même commande (générateurs) | En-tête, « Page n / N », autant de « À reporter » et de « Report » que de changements de page, mêmes montants ; compressé | ✅ |
| 4 | Classeur relu | Même commande | Nombres typés, titres figés et répétés à l'impression, totaux en gras ; un intitulé « =… » reste du texte | ✅ |
| 5 | Routes | Intégration `editions` : `…/grand-livre/pdf`, `…/balance/xlsx`, `…/balance/docx` | Types et noms de fichier corrects, A4 paysage ; format inconnu 400 ; audit « PDF » et « XLSX » | ✅ |
| 6 | Pile jetable | 20 pièces validées ; exports par `comptable@` puis `demandeur@` | PDF (balance 1 page, grand livre 4, journal 3) et classeur en 200 ; 403 pour `demandeur@` ; PDF rendus et relus | ✅ (pile jetable, API) |
| 7 | Ouverture des fichiers | Fiche 76, scénarios 12 et 13 : ouvrir le PDF dans un lecteur et le classeur dans Excel ou LibreOffice | Conforme à la fiche | ☐ à jouer |
| 8 | Mutants | `python scripts/mutants/fin-r1d2-exports.py` | Tous tués | ✅ 9/9 |

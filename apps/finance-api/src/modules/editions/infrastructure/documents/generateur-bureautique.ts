import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import type { Cellule, Colonne, DocumentEdition, EnTeteEdition, GenerateurDocument, LigneTableau } from '../../application/ports';
import { montantTexte } from '../../application/tableaux';
import { mettreEnPages } from './mise-en-page';

const MARGE = 30;
const TAILLE = 8;
const PADDING = 3;
const HAUTEUR_PIED = 16;

const dateFr = (iso: string): string => iso.split('-').reverse().join('/');
const horodatage = (d: Date): string =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Douala' }).format(d).replace(/\s/g, ' ');
const sousTitre = (e: EnTeteEdition): string =>
  [e.dossier, `du ${dateFr(e.du)} au ${dateFr(e.au)}`, portee(e), `montants en ${e.devise}`, ...e.precisions].join(' · ');
const portee = (e: EnTeteEdition): string => {
  if (!e.provisoire) return 'pièces validées seulement';
  const n = e.provisoire.brouillons;
  return n ? `pièces validées et ${n} brouillon${n > 1 ? 's' : ''}` : 'pièces validées, aucun brouillon';
};
/** Mention d'une édition provisoire (D128), sur chaque page du PDF et en tête du classeur. */
export const MENTION_PROVISOIRE = 'PROVISOIRE : comprend des brouillons non validés, qui peuvent encore changer ; ne vaut pas édition comptable.';

/** Texte d'une cellule dans le PDF : montants groupés (vides à zéro dans le détail), dates JJ/MM/AAAA. */
function texte(c: Colonne, v: Cellule, ligne: LigneTableau['genre']): string {
  if (v === null || v === '') return '';
  if (c.montant && typeof v === 'number') return montantTexte(v, ligne === 'detail');
  if (c.date && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return dateFr(v);
  return String(v);
}

/**
 * Documents bureautiques des éditions (R1d-2, D112) : PDF par pdfkit (polices standard, sans fichier externe) et classeur par exceljs.
 * Les chaînes sont écrites comme du texte, jamais comme des formules. Enregistré comme valeur : `compresser` n'est pas une dépendance.
 */
export class GenerateurBureautique implements GenerateurDocument {
  constructor(private readonly compresser = true) {}

  pdf(document: DocumentEdition): Promise<Buffer> {
    const { entete, tableau } = document;
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: MARGE, bottom: MARGE, left: MARGE, right: MARGE },
      bufferPages: true,
      compress: this.compresser,
      info: { Title: `${entete.titre} — ${entete.dossier}`, Producer: 'Investally Finance', Creator: 'Investally Finance', CreationDate: entete.editeLe },
    });
    const morceaux: Buffer[] = [];
    doc.on('data', (m: Buffer) => morceaux.push(m));
    const fini = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(morceaux)));
      doc.on('error', reject);
    });

    const largeurUtile = doc.page.width - 2 * MARGE;
    const totalLargeurs = tableau.colonnes.reduce((n, c) => n + c.largeur, 0);
    const largeurs = tableau.colonnes.map((c) => (c.largeur / totalLargeurs) * largeurUtile);
    const xs = largeurs.map((_, i) => MARGE + largeurs.slice(0, i).reduce((n, l) => n + l, 0));
    // Libellé « Report » et « À reporter » : sur les colonnes de texte qui précèdent le premier montant.
    const premierMontant = Math.max(
      1,
      tableau.colonnes.findIndex((c) => c.montant),
    );
    const largeurLibelle = largeurs.slice(0, premierMontant).reduce((n, l) => n + l, 0);

    const police = (genre: LigneTableau['genre'] | 'entete') =>
      doc.font(genre === 'detail' ? 'Helvetica' : genre === 'report' ? 'Helvetica-Oblique' : 'Helvetica-Bold').fontSize(TAILLE);
    const hauteurLigne = (l: LigneTableau): number => {
      police(l.genre);
      const h = tableau.colonnes.map((c, i) => doc.heightOfString(texte(c, l.cellules[i], l.genre) || ' ', { width: largeurs[i] - 2 * PADDING }));
      return Math.max(...h) + 2 * PADDING;
    };

    const dessinerEntete = (): number => {
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#000').text(entete.titre, MARGE, MARGE, { width: largeurUtile, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(TAILLE)
        .text(`Édité le ${horodatage(entete.editeLe)}`, MARGE, MARGE + 3, { width: largeurUtile, align: 'right' });
      doc.text(sousTitre(entete), MARGE, MARGE + 18, { width: largeurUtile });
      if (entete.provisoire)
        doc
          .font('Helvetica-Bold')
          .fillColor('#b00020')
          .text(MENTION_PROVISOIRE, MARGE, doc.y + 2, { width: largeurUtile })
          .fillColor('#000');
      let y = doc.y + 6;
      const enTetes: LigneTableau = { genre: 'total', cellules: tableau.colonnes.map((c) => c.libelle) };
      police('entete');
      const h = Math.max(...tableau.colonnes.map((c, i) => doc.heightOfString(c.libelle, { width: largeurs[i] - 2 * PADDING }))) + 2 * PADDING;
      doc.rect(MARGE, y, largeurUtile, h).fill('#e6e6e6').fillColor('#000');
      tableau.colonnes.forEach((c, i) => {
        doc.text(String(enTetes.cellules[i]), xs[i] + PADDING, y + PADDING, { width: largeurs[i] - 2 * PADDING, align: c.montant ? 'right' : 'left' });
      });
      y += h;
      return y;
    };

    const dessinerLigne = (l: LigneTableau, y: number, h: number): void => {
      police(l.genre);
      tableau.colonnes.forEach((c, i) => {
        const t = texte(c, l.cellules[i], l.genre);
        if (t) doc.text(t, xs[i] + PADDING, y + PADDING, { width: largeurs[i] - 2 * PADDING, align: c.montant ? 'right' : 'left' });
      });
      const epaisseur = l.genre === 'total' ? 0.8 : 0.3;
      doc
        .moveTo(MARGE, y + h)
        .lineTo(MARGE + largeurUtile, y + h)
        .lineWidth(epaisseur)
        .strokeColor(l.genre === 'total' ? '#000' : '#999')
        .stroke();
    };

    const dessinerReport = (libelle: string, montants: (number | null)[], y: number): number => {
      const ligne: LigneTableau = { genre: 'report', cellules: montants };
      const h = hauteurLigne(ligne);
      police('report');
      doc.text(libelle, MARGE + PADDING, y + PADDING, { width: largeurLibelle - 2 * PADDING });
      tableau.colonnes.forEach((c, i) => {
        if (c.cumul) doc.text(montantTexte(montants[i] ?? 0), xs[i] + PADDING, y + PADDING, { width: largeurs[i] - 2 * PADDING, align: 'right' });
      });
      doc
        .moveTo(MARGE, y + h)
        .lineTo(MARGE + largeurUtile, y + h)
        .lineWidth(0.3)
        .strokeColor('#999')
        .stroke();
      return y + h;
    };

    const debutTableau = dessinerEntete();
    const hauteurReport = hauteurLigne({ genre: 'report', cellules: tableau.colonnes.map(() => 0) });
    const hauteurUtile = doc.page.height - MARGE - HAUTEUR_PIED - debutTableau;
    const pages = mettreEnPages(tableau, hauteurLigne, hauteurUtile, hauteurReport);
    pages.forEach((page, n) => {
      let y = n === 0 ? debutTableau : (doc.addPage(), dessinerEntete());
      if (page.report) y = dessinerReport('Report', page.report, y);
      for (const ligne of page.lignes) {
        const h = hauteurLigne(ligne);
        dessinerLigne(ligne, y, h);
        y += h;
      }
      if (!tableau.lignes.length)
        doc
          .font('Helvetica')
          .fontSize(TAILLE)
          .text('Aucune ligne sur cette période.', MARGE, y + PADDING);
      if (page.aReporter) dessinerReport('À reporter', page.aReporter, y);
    });

    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc
        .font('Helvetica')
        .fontSize(TAILLE)
        .fillColor('#000')
        .text(`Page ${i - start + 1} / ${count}`, MARGE, doc.page.height - MARGE - 8, { width: largeurUtile, align: 'right', lineBreak: false });
    }
    doc.end();
    return fini;
  }

  async excel(document: DocumentEdition): Promise<Buffer> {
    const { entete, tableau } = document;
    const classeur = new ExcelJS.Workbook();
    classeur.creator = 'Investally Finance';
    classeur.created = entete.editeLe;
    classeur.modified = entete.editeLe;
    const ligneEnTetes = 6;
    const feuille = classeur.addWorksheet(entete.titre.slice(0, 31), {
      pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${ligneEnTetes}:${ligneEnTetes}` },
      views: [{ state: 'frozen', ySplit: ligneEnTetes }],
    });
    feuille.columns = tableau.colonnes.map((c) => ({ width: Math.max(8, Math.round(c.largeur * 1.4)) }));
    feuille.getCell('A1').value = entete.titre;
    feuille.getCell('A1').font = { bold: true, size: 14 };
    feuille.getCell('A2').value = sousTitre(entete);
    feuille.getCell('A3').value = `Édité le ${horodatage(entete.editeLe)}`;
    if (entete.provisoire) {
      feuille.getCell('A4').value = MENTION_PROVISOIRE;
      feuille.getCell('A4').font = { bold: true, color: { argb: 'FFB00020' } };
      feuille.headerFooter.oddHeader = '&L&"-,Bold"&KB00020PROVISOIRE';
    }
    const enTetes = feuille.getRow(ligneEnTetes);
    tableau.colonnes.forEach((c, i) => {
      const cellule = enTetes.getCell(i + 1);
      cellule.value = c.libelle;
      cellule.font = { bold: true };
      cellule.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } };
      cellule.border = { bottom: { style: 'thin' } };
      if (c.montant) cellule.alignment = { horizontal: 'right' };
    });
    tableau.lignes.forEach((l, n) => {
      const rang = feuille.getRow(ligneEnTetes + 1 + n);
      tableau.colonnes.forEach((c, i) => {
        const v = l.cellules[i];
        const cellule = rang.getCell(i + 1);
        if (v === null || v === '') return;
        if (c.montant && typeof v === 'number') {
          cellule.value = v;
          cellule.numFmt = l.genre === 'detail' ? '#,##0;-#,##0;' : '#,##0';
        } else if (c.date && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          cellule.value = new Date(`${v}T00:00:00Z`);
          cellule.numFmt = 'dd/mm/yyyy';
        } else {
          // Texte, jamais une formule : exceljs n'écrit une formule que pour un objet { formula }.
          cellule.value = String(v);
        }
      });
      if (l.genre === 'total') {
        rang.font = { bold: true };
        rang.eachCell((cellule) => (cellule.border = { top: { style: 'thin' } }));
      }
      if (l.genre === 'report') rang.font = { italic: true };
    });
    return Buffer.from(await classeur.xlsx.writeBuffer());
  }
}

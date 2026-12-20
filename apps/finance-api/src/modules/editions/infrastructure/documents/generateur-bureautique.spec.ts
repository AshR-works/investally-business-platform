import ExcelJS from 'exceljs';
import type { DocumentEdition } from '../../application/ports';
import { montantTexte, tableauBalance } from '../../application/tableaux';
import { balance } from '../../domain/editions';
import { GenerateurBureautique, MENTION_PROVISOIRE } from './generateur-bureautique';

/** Texte d'un PDF non compressé de pdfkit : chaînes hexadécimales des opérateurs TJ (polices standard, codage WinAnsi ≈ latin-1). */
export function textePdf(pdf: Buffer): string[] {
  const source = pdf.toString('latin1');
  return [...source.matchAll(/\[((?:<[0-9a-f]*>\s*-?[\d.]*\s*)+)\]\s*TJ/g)].map((m) =>
    [...m[1].matchAll(/<([0-9a-f]*)>/g)].map((h) => Buffer.from(h[1], 'hex').toString('latin1')).join(''),
  );
}

const document = (comptes: number): DocumentEdition => {
  const b = balance(
    Array.from({ length: comptes }, (_, i) => ({
      numero: String(401000 + i),
      libelle: i === 0 ? '=HYPERLINK("http://exemple.invalid")' : `Fournisseur ${i + 1} — société à responsabilité`,
      anterieur: { debit: 0, credit: 0 },
      periode: i % 2 ? { debit: 1500 + i, credit: 0 } : { debit: 0, credit: 1500 + i - 1 },
    })),
  );
  return {
    entete: {
      titre: 'Balance générale',
      dossier: 'Société fictive',
      devise: 'XAF',
      du: '2026-11-01',
      au: '2026-11-30',
      precisions: ['Classe 4'],
      editeLe: new Date('2026-12-14T09:30:00Z'),
    },
    tableau: tableauBalance(b),
  };
};

describe('documents bureautiques des éditions (R1d-2, D112)', () => {
  it('montants : espaces insécables entre milliers, décimales si nécessaires, zéro vide sur demande', () => {
    expect(montantTexte(8175000)).toBe('8 175 000');
    expect(montantTexte(-1234.5)).toBe('-1 234,50');
    expect(montantTexte(0)).toBe('0');
    expect(montantTexte(0, true)).toBe('');
    expect(montantTexte(null)).toBe('');
  });

  it('PDF : en-tête, numéros de page, « À reporter » d’une page repris en « Report » sur la suivante', async () => {
    const pdf = await new GenerateurBureautique(false).pdf(document(120));
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    const pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
    expect(pages).toBeGreaterThan(2);
    const textes = textePdf(pdf);
    expect(textes).toContain('Balance générale');
    expect(textes).toContain('Édité le 14/12/2026 10:30');
    expect(textes.some((t) => t.startsWith('Société fictive · du 01/11/2026 au 30/11/2026 · pièces validées seulement · montants en XAF · Classe 4'))).toBe(
      true,
    );
    expect(textes).toContain(`Page 1 / ${pages}`);
    expect(textes).toContain(`Page ${pages} / ${pages}`);
    expect(textes.filter((t) => t === 'À reporter')).toHaveLength(pages - 1);
    expect(textes.filter((t) => t === 'Report')).toHaveLength(pages - 1);
    // Le montant reporté au pied de la page 1 (colonne « Période débit ») réapparaît en tête de la page 2.
    const i = textes.indexOf('À reporter');
    const j = textes.indexOf('Report');
    expect(textes.slice(j + 1, j + 7)).toEqual(textes.slice(i + 1, i + 7));
    expect(textes).toContain('Total général');
  });

  it('édition provisoire (D128) : mention sur chaque page du PDF, sous-titre avec les brouillons, en tête du classeur', async () => {
    const provisoire = (comptes: number): DocumentEdition => {
      const d = document(comptes);
      return { ...d, entete: { ...d.entete, titre: 'Balance générale provisoire', provisoire: { brouillons: 2 } } };
    };
    const pdf = await new GenerateurBureautique(false).pdf(provisoire(120));
    const pages = (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
    expect(pages).toBeGreaterThan(2);
    const textes = textePdf(pdf);
    expect(textes.filter((t) => t === MENTION_PROVISOIRE)).toHaveLength(pages);
    expect(textes.some((t) => t.includes('pièces validées et 2 brouillons'))).toBe(true);
    expect(textes.some((t) => t.includes('pièces validées seulement'))).toBe(false);
    expect(textePdf(await new GenerateurBureautique(false).pdf(document(5))).filter((t) => t === MENTION_PROVISOIRE)).toHaveLength(0);
    const sansBrouillon = document(5);
    sansBrouillon.entete.provisoire = { brouillons: 0 };
    expect(textePdf(await new GenerateurBureautique(false).pdf(sansBrouillon)).some((t) => t.includes('pièces validées, aucun brouillon'))).toBe(true);
    const classeur = new ExcelJS.Workbook();
    await classeur.xlsx.load(new Uint8Array(await new GenerateurBureautique().excel(provisoire(3))).buffer as ArrayBuffer);
    const feuille = classeur.getWorksheet('Balance générale provisoire')!;
    expect(feuille.getCell('A4').value).toBe(MENTION_PROVISOIRE);
    expect(feuille.headerFooter.oddHeader).toContain('PROVISOIRE');
  });

  it('PDF compressé par défaut', async () => {
    const pdf = await new GenerateurBureautique().pdf(document(5));
    expect(pdf.toString('latin1')).toContain('/FlateDecode');
  });

  it('Excel : en-tête, nombres typés, totaux en gras, titres figés et répétés, texte jamais formule', async () => {
    const fichier = await new GenerateurBureautique().excel(document(3));
    const classeur = new ExcelJS.Workbook();
    await classeur.xlsx.load(new Uint8Array(fichier).buffer as ArrayBuffer);
    const feuille = classeur.getWorksheet('Balance générale')!;
    expect(feuille.getCell('A1').value).toBe('Balance générale');
    expect(feuille.getCell('A2').value).toContain('montants en XAF');
    expect(feuille.getRow(6).values).toEqual([
      undefined,
      'Compte',
      'Intitulé',
      'Antérieur débit',
      'Antérieur crédit',
      'Période débit',
      'Période crédit',
      'Solde débiteur',
      'Solde créditeur',
    ]);
    expect(feuille.views[0]).toMatchObject({ state: 'frozen', ySplit: 6 });
    expect(feuille.pageSetup.printTitlesRow).toBe('6:6');
    const premier = feuille.getRow(7);
    expect(premier.getCell(2).value).toBe('=HYPERLINK("http://exemple.invalid")');
    expect(premier.getCell(2).type).toBe(ExcelJS.ValueType.String);
    expect(premier.getCell(6).value).toBe(1499);
    expect(premier.getCell(5).value).toBe(0); // zéro typé, masqué par le format
    expect(premier.getCell(6).numFmt).toBe('#,##0;-#,##0;');
    const total = feuille.getRow(10);
    expect(total.getCell(2).value).toBe('Total général');
    expect(total.getCell(5).value).toBe(1501);
    expect(total.getCell(6).value).toBe(1499 + 1501);
    expect(total.getCell(2).font).toMatchObject({ bold: true });
  });
});

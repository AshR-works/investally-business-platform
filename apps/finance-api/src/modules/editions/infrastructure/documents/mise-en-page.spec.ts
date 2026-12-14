import type { Tableau } from '../../application/ports';
import { mettreEnPages } from './mise-en-page';

const tableau = (n: number, cumul = true): Tableau => ({
  colonnes: [
    { libelle: 'Compte', largeur: 1 },
    { libelle: 'Débit', montant: true, cumul, largeur: 1 },
    { libelle: 'Solde', montant: true, largeur: 1 },
  ],
  lignes: [
    ...Array.from({ length: n }, (_, i) => ({ genre: 'detail' as const, cellules: [`C${i + 1}`, 10 * (i + 1), 999], cumulee: true })),
    { genre: 'total' as const, cellules: ['Total', 10 * ((n * (n + 1)) / 2), null] },
  ],
});

describe('mise en page du PDF : report de page (R1d-2, format D111)', () => {
  it('une seule page : ni report ni montant à reporter', () => {
    const pages = mettreEnPages(tableau(3), () => 10, 100, 10);
    expect(pages).toHaveLength(1);
    expect(pages[0]).toMatchObject({ report: null, aReporter: null });
    expect(pages[0].lignes).toHaveLength(4);
  });

  it('plusieurs pages : « À reporter » = cumul depuis le début, repris en « Report » ; place gardée pour le pied', () => {
    // 100 de haut, 10 par ligne, 10 réservés en pied : 9 lignes sur la première page, 8 ensuite (report en tête).
    const pages = mettreEnPages(tableau(20), () => 10, 100, 10);
    expect(pages.map((p) => p.lignes.length)).toEqual([9, 8, 4]);
    const somme = (de: number, a: number) => Array.from({ length: a - de + 1 }, (_, i) => 10 * (de + i)).reduce((x, y) => x + y, 0);
    expect(pages[0].aReporter).toEqual([null, somme(1, 9), null]);
    expect(pages[1].report).toEqual(pages[0].aReporter);
    expect(pages[1].aReporter).toEqual([null, somme(1, 17), null]);
    expect(pages[2].report).toEqual(pages[1].aReporter);
    expect(pages[2].aReporter).toBeNull();
    expect(pages.flatMap((p) => p.lignes)).toHaveLength(21);
  });

  it('seules les lignes cumulées comptent (report de compte et totaux exclus)', () => {
    const t = tableau(4);
    t.lignes.splice(0, 0, { genre: 'report', cellules: ['Report du compte', 5000, null] });
    const pages = mettreEnPages(t, () => 10, 40, 10);
    expect(pages[0].lignes.map((l) => l.cellules[0])).toEqual(['Report du compte', 'C1', 'C2']);
    expect(pages[0].aReporter).toEqual([null, 30, null]);
  });

  it('sans colonne cumulée : pages sans report et sans réserve de pied', () => {
    const pages = mettreEnPages(tableau(20, false), () => 10, 100, 10);
    expect(pages.map((p) => p.lignes.length)).toEqual([10, 9, 2]);
    expect(pages.every((p) => p.report === null && p.aReporter === null)).toBe(true);
  });

  it('une ligne plus haute que la page reste seule sur sa page (pas de boucle)', () => {
    const pages = mettreEnPages(tableau(2), (l) => (l.cellules[0] === 'C2' ? 500 : 10), 100, 10);
    expect(pages.map((p) => p.lignes.map((l) => l.cellules[0]))).toEqual([['C1'], ['C2', 'Total']]);
  });

  it('le total final reste avec la dernière ligne de détail : pas de page « report et total » seuls', () => {
    // 9 lignes tiennent sur la première page ; la 9e devrait emmener le total : elle passe donc sur la page suivante avec lui.
    const pages = mettreEnPages(tableau(9), () => 10, 100, 10);
    expect(pages.map((p) => p.lignes.map((l) => l.genre))).toEqual([Array(8).fill('detail'), ['detail', 'total']]);
    expect(pages[1].report).toEqual([null, 10 * 36, null]);
  });
});

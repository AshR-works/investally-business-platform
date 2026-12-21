import { balance, grandLivre, presenterBalance } from '../domain/editions';
import { tableauBalance, tableauGrandLivre } from './tableaux';

const c = (numero: string, pd: number, pc: number) => ({
  numero,
  libelle: `Compte ${numero}`,
  anterieur: { debit: 0, credit: 0 },
  periode: { debit: pd, credit: pc },
});

describe('tableaux des compléments d’éditions (R1g, D133)', () => {
  const b = balance([c('521000', 500, 0), c('571000', 100, 0), c('701000', 0, 600)]);

  it('sous-totaux : imprimés comme des totaux, jamais comptés dans le report de page ; comptes comptés', () => {
    const t = tableauBalance(presenterBalance(b, 'sous-totaux'));
    const resume = t.lignes.map((l) => [l.cellules[0], l.genre, !!l.cumulee]);
    expect(resume).toEqual([
      ['521000', 'detail', true],
      ['52', 'total', false],
      ['571000', 'detail', true],
      ['57', 'total', false],
      ['5', 'total', false],
      ['701000', 'detail', true],
      ['70', 'total', false],
      ['7', 'total', false],
      ['', 'total', false],
      ['', 'total', false],
    ]);
  });

  it('regroupée : chaque racine est une ligne de détail comptée dans le report', () => {
    const t = tableauBalance(presenterBalance(b, 'regroupee', 2));
    expect(t.lignes.filter((l) => l.genre === 'detail').map((l) => [l.cellules[0], !!l.cumulee])).toEqual([
      ['52', true],
      ['57', true],
      ['70', true],
    ]);
  });

  it('grand livre par racine : la dernière ligne est le total de la racine', () => {
    const g = grandLivre(
      [
        {
          compteNumero: '521000',
          compteLibelle: 'Banque',
          datePiece: '2026-11-02',
          journal: 'BQ1',
          numeroPiece: 'BQ1-2026-000001',
          libelle: 'Op',
          debit: 500,
          credit: 0,
        },
      ],
      '2026-11-01',
    );
    const t = tableauGrandLivre(g.comptes, '2026-11-01', {
      racine: '52',
      intitule: null,
      totalPeriode: { debit: 500, credit: 0 },
      soldeFinal: { debiteur: 500, crediteur: 0 },
    });
    expect(t.lignes.at(-1)).toEqual({ genre: 'total', cellules: ['52', '', '', '', '', 'Total de la racine 52', 500, 0, 500, 0] });
    expect(tableauGrandLivre(g.comptes, '2026-11-01').lignes.at(-1)?.cellules[5]).toBe('Total de la période');
  });
});

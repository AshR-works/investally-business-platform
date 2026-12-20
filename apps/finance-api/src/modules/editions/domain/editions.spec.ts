import { balance, controlerPeriode, grandLivre, journal, type Mouvement, solde } from './editions';

const ex = { id: 'e', debut: '2026-01-01', fin: '2026-12-31' };
const m = (compteNumero: string, datePiece: string, debit: number, credit: number, numeroPiece = 'BQ1-2026-000001'): Mouvement => ({
  compteNumero,
  compteLibelle: `Compte ${compteNumero}`,
  datePiece,
  journal: numeroPiece.slice(0, numeroPiece.indexOf('-')),
  numeroPiece,
  libelle: 'Op',
  debit,
  credit,
});

describe('période', () => {
  it('dates réelles, dans l’ordre, dans l’exercice', () => {
    expect(controlerPeriode(ex, '2026-11-01', '2026-11-30')).toEqual([]);
    expect(controlerPeriode(ex, '2026-12-01', '2026-11-30')).toEqual(['La date de début suit la date de fin.']);
    expect(controlerPeriode(ex, '2025-12-31', '2026-01-31')[0]).toContain('dans l’exercice');
    expect(controlerPeriode(ex, '2026-02-30', '2026-03-01')).toEqual(['Dates invalides (AAAA-MM-JJ).']);
  });
});

describe('balance (format D111)', () => {
  const b = balance([
    { numero: '521000', libelle: 'Banque', anterieur: { debit: 1000, credit: 0 }, periode: { debit: 500, credit: 300 } },
    { numero: '101000', libelle: 'Capital', anterieur: { debit: 0, credit: 1000 }, periode: { debit: 0, credit: 0 } },
    { numero: '605000', libelle: 'Achats', anterieur: { debit: 0, credit: 0 }, periode: { debit: 300, credit: 0 } },
    { numero: '701000', libelle: 'Ventes', anterieur: { debit: 0, credit: 0 }, periode: { debit: 0, credit: 500 } },
    { numero: '601000', libelle: 'Jamais mouvementé', anterieur: { debit: 0, credit: 0 }, periode: { debit: 0, credit: 0 } },
  ]);

  it('comptes mouvementés par numéro, soldes cumulés d’un seul côté', () => {
    expect(b.lignes.map((l) => [l.numero, l.soldeDebiteur, l.soldeCrediteur])).toEqual([
      ['101000', 0, 1000],
      ['521000', 1200, 0],
      ['605000', 300, 0],
      ['701000', 0, 500],
    ]);
  });

  it('deux totaux de soldes et le solde net ; équilibre vérifié', () => {
    expect(b.totaux).toEqual({
      anterieur: { debit: 1000, credit: 1000 },
      periode: { debit: 800, credit: 800 },
      soldesDebiteurs: 1500,
      soldesCrediteurs: 1500,
      soldeNet: 0,
    });
    expect(b.equilibree).toBe(true);
    expect(balance([{ numero: '1', libelle: '', anterieur: { debit: 0, credit: 0 }, periode: { debit: 5, credit: 0 } }]).equilibree).toBe(false);
  });

  it('solde : débiteur ou créditeur, jamais les deux', () => {
    expect(solde({ debit: 7, credit: 3 })).toEqual({ debiteur: 4, crediteur: 0 });
    expect(solde({ debit: 3, credit: 7 })).toEqual({ debiteur: 0, crediteur: 4 });
    expect(solde({ debit: 3, credit: 3 })).toEqual({ debiteur: 0, crediteur: 0 });
  });
});

describe('grand livre', () => {
  const gl = grandLivre(
    [
      m('521000', '2026-10-15', 1000, 0, 'BQ1-2026-000001'),
      m('521000', '2026-11-20', 0, 300, 'BQ1-2026-000003'),
      m('521000', '2026-11-05', 500, 0, 'BQ1-2026-000002'),
      m('571000', '2026-10-01', 200, 0, 'CA-2026-000001'),
    ],
    '2026-11-01',
  );

  it('report des mouvements antérieurs, lignes dans l’ordre, solde progressif', () => {
    const banque = gl.comptes[0];
    expect(banque.report).toEqual({ debit: 1000, credit: 0 });
    expect(banque.lignes.map((l) => [l.numeroPiece, l.solde])).toEqual([
      ['BQ1-2026-000002', 1500],
      ['BQ1-2026-000003', 1200],
    ]);
    expect(banque.totalPeriode).toEqual({ debit: 500, credit: 300 });
    expect(banque.soldeFinal).toEqual({ debiteur: 1200, crediteur: 0 });
  });

  it('un compte sans mouvement dans la période garde son report et son solde', () => {
    expect(gl.comptes[1]).toMatchObject({ numero: '571000', lignes: [], report: { debit: 200, credit: 0 }, soldeFinal: { debiteur: 200, crediteur: 0 } });
    expect(gl.totalPeriode).toEqual({ debit: 500, credit: 300 });
  });
});

describe('journal', () => {
  const l = (compteNumero: string, debit: number, credit: number) => ({ compteNumero, compteLibelle: compteNumero, libelle: null, debit, credit });
  it('pièces par journal et numéro, totaux par journal et général, équilibre', () => {
    const j = journal([
      { id: 'p1', journal: 'VE', numero: 'VE-2026-000001', datePiece: '2026-11-02', libelle: 'Vente', lignes: [l('521000', 500, 0), l('701000', 0, 500)] },
      { id: 'p2', journal: 'BQ1', numero: 'BQ1-2026-000002', datePiece: '2026-11-05', libelle: 'B', lignes: [l('605000', 300, 0), l('521000', 0, 300)] },
      { id: 'p3', journal: 'BQ1', numero: 'BQ1-2026-000001', datePiece: '2026-11-01', libelle: 'A', lignes: [l('605000', 100, 0), l('521000', 0, 100)] },
    ]);
    expect(j.pieces.map((p) => p.numero)).toEqual(['BQ1-2026-000001', 'BQ1-2026-000002', 'VE-2026-000001']);
    expect(j.parJournal).toEqual([
      { journal: 'BQ1', pieces: 2, total: { debit: 400, credit: 400 } },
      { journal: 'VE', pieces: 1, total: { debit: 500, credit: 500 } },
    ]);
    expect(j.total).toEqual({ debit: 900, credit: 900 });
    expect(j.equilibre).toBe(true);
  });

  it('édition provisoire (D128) : les brouillons suivent les pièces validées de leur journal, par date ; un brouillon déséquilibré se voit', () => {
    const j = journal([
      { id: 'b2', journal: 'BQ1', numero: 'Brouillon', datePiece: '2026-11-09', libelle: 'B2', lignes: [l('605000', 50, 0)], brouillon: true },
      {
        id: 'b1',
        journal: 'BQ1',
        numero: 'Brouillon',
        datePiece: '2026-11-03',
        libelle: 'B1',
        lignes: [l('605000', 10, 0), l('521000', 0, 10)],
        brouillon: true,
      },
      { id: 'v1', journal: 'BQ1', numero: 'BQ1-2026-000001', datePiece: '2026-11-20', libelle: 'V', lignes: [l('605000', 100, 0), l('521000', 0, 100)] },
      // Numéro classé après « Brouillon » par ordre alphabétique : le tri ne doit rien au hasard des lettres.
      { id: 'b3', journal: 'VT', numero: 'Brouillon', datePiece: '2026-11-02', libelle: 'B3', lignes: [l('411000', 5, 0), l('701000', 0, 5)], brouillon: true },
      { id: 'v2', journal: 'VT', numero: 'VT-2026-000001', datePiece: '2026-11-20', libelle: 'V2', lignes: [l('411000', 7, 0), l('701000', 0, 7)] },
    ]);
    expect(j.pieces.map((p) => p.id)).toEqual(['v1', 'b1', 'b2', 'v2', 'b3']);
    expect(j.parJournal[0]).toEqual({ journal: 'BQ1', pieces: 3, total: { debit: 160, credit: 110 } });
    expect(j.equilibre).toBe(false);
  });
});

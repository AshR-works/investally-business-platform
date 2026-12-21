import { balance, controlerPeriode, grandLivre, journal, type Mouvement, presenterBalance, racinesBalance, solde, totalRacine } from './editions';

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

describe('compléments de balance (R1g, D133)', () => {
  const c = (numero: string, ad: number, ac: number, pd: number, pc: number) => ({
    numero,
    libelle: `Compte ${numero}`,
    anterieur: { debit: ad, credit: ac },
    periode: { debit: pd, credit: pc },
  });
  const comptes = [
    c('401100', 0, 500, 200, 0),
    c('401200', 0, 0, 0, 100),
    c('409000', 50, 0, 0, 0),
    c('411000', 300, 0, 0, 0),
    c('419000', 0, 0, 0, 40),
    c('521000', 150, 0, 0, 0),
    c('601000', 0, 0, 40, 0),
    c('602000', 0, 0, 0, 0),
    c('101000', 0, 0, 0, 0),
  ];
  // Mouvements antérieurs : 500 D, 500 C ; période : 240 D, 140 C. Équilibre forcé par une ligne de banque.
  const equilibre = [...comptes, c('521100', 0, 0, 0, 100)];
  const b = balance(equilibre);
  const somme2 = (l: { soldeDebiteur: number; soldeCrediteur: number }[]) => l.reduce((t, x) => [t[0] + x.soldeDebiteur, t[1] + x.soldeCrediteur], [0, 0]);

  it('comptes sans mouvement : absents par défaut, à zéro sur demande', () => {
    expect(b.lignes.map((l) => l.numero)).not.toContain('602000');
    const avec = balance(equilibre, { sansMouvement: true });
    expect(avec.lignes.map((l) => l.numero)).toEqual(expect.arrayContaining(['101000', '602000']));
    expect(avec.lignes.find((l) => l.numero === '602000')).toMatchObject({ soldeDebiteur: 0, soldeCrediteur: 0 });
    expect(avec.totaux).toEqual(b.totaux);
  });

  it('niveau « comptes » : la balance d’avant, inchangée', () => {
    expect(presenterBalance(b, 'comptes')).toBe(b);
    expect(racinesBalance(b.lignes, 'comptes')).toEqual([]);
  });

  it('sous-totaux : racine à deux chiffres puis classe, égaux à leurs comptes, totaux inchangés', () => {
    const p = presenterBalance(b, 'sous-totaux', 2, { '40': 'Fournisseurs' });
    expect(p.totaux).toEqual(b.totaux);
    expect(p.lignes.map((l) => [l.numero, l.genre ?? 'compte'])).toEqual([
      ['401100', 'compte'],
      ['401200', 'compte'],
      ['409000', 'compte'],
      ['40', 'sous-total'],
      ['411000', 'compte'],
      ['419000', 'compte'],
      ['41', 'sous-total'],
      ['4', 'sous-total'],
      ['521000', 'compte'],
      ['521100', 'compte'],
      ['52', 'sous-total'],
      ['5', 'sous-total'],
      ['601000', 'compte'],
      ['60', 'sous-total'],
      ['6', 'sous-total'],
    ]);
    const s40 = p.lignes.find((l) => l.numero === '40')!;
    expect(s40.libelle).toBe('Total 40 : Fournisseurs');
    expect(p.lignes.find((l) => l.numero === '41')!.libelle).toBe('Total 41 : Comptes 41');
    expect(p.lignes.find((l) => l.numero === '4')!.libelle).toBe('Total classe 4 : Comptes de tiers');
    // Sous-total = somme de ses comptes, soldes de chaque côté conservés (pas de compensation).
    expect(s40).toMatchObject({ anterieur: { debit: 50, credit: 500 }, periode: { debit: 200, credit: 100 }, soldeDebiteur: 50, soldeCrediteur: 400 });
    // Les comptes seuls redonnent le total général ; les sous-totaux de classe aussi.
    const classes = p.lignes.filter((l) => l.genre && l.numero.length === 1);
    expect(somme2(classes)).toEqual([b.totaux.soldesDebiteurs, b.totaux.soldesCrediteurs]);
    expect(somme2(p.lignes.filter((l) => !l.genre))).toEqual([b.totaux.soldesDebiteurs, b.totaux.soldesCrediteurs]);
  });

  it('regroupée : une ligne par racine de la longueur choisie, toujours équilibrée', () => {
    for (const n of [2, 3, 4]) {
      const p = presenterBalance(b, 'regroupee', n);
      expect(p.lignes.every((l) => l.genre === 'regroupement' && l.numero.length === n)).toBe(true);
      expect(p.equilibree).toBe(true);
      const debits = p.lignes.reduce((t, l) => t + l.anterieur.debit + l.periode.debit, 0);
      const credits = p.lignes.reduce((t, l) => t + l.anterieur.credit + l.periode.credit, 0);
      expect(debits).toBe(credits);
      expect(somme2(p.lignes)).toEqual([b.totaux.soldesDebiteurs, b.totaux.soldesCrediteurs]);
    }
    expect(presenterBalance(b, 'regroupee', 3).lignes.map((l) => l.numero)).toEqual(['401', '409', '411', '419', '521', '601']);
    expect(racinesBalance(b.lignes, 'regroupee', 3)).toEqual(['401', '409', '411', '419', '521', '601']);
    expect(racinesBalance(b.lignes, 'sous-totaux')).toEqual(['40', '41', '52', '60']);
  });
});

describe('total de racine du grand livre (R1g, D133)', () => {
  it('report, mouvements et solde de tous les comptes de la racine', () => {
    const gl = grandLivre([m('401100', '2026-10-01', 0, 500), m('401100', '2026-11-03', 200, 0), m('401200', '2026-11-04', 0, 100)], '2026-11-01');
    expect(totalRacine(gl.comptes)).toEqual({
      report: { debit: 0, credit: 500 },
      totalPeriode: { debit: 200, credit: 100 },
      soldeFinal: { debiteur: 0, crediteur: 400 },
    });
  });
});

import { dateDemo, lignesDuBilanPieces, OPERATIONS_DEMO, OperationDemo, planifierPiecesDemo } from './pieces-demo.logic';

const tousLesComptes = new Set(OPERATIONS_DEMO.flatMap((o) => o.lignes.map(([c]) => c)));
const somme = (o: OperationDemo, i: 1 | 2) => o.lignes.reduce((s, l) => s + l[i], 0);

describe('jeu d’écritures de démonstration', () => {
  it('chaque pièce à valider est équilibrée, avec un seul montant par ligne', () => {
    for (const o of OPERATIONS_DEMO.filter((x) => !x.brouillon)) {
      expect({ libelle: o.libelle, ecart: somme(o, 1) - somme(o, 2) }).toEqual({ libelle: o.libelle, ecart: 0 });
      for (const [, d, c] of o.lignes) expect(d > 0 !== c > 0).toBe(true);
    }
  });

  it('garde un brouillon déséquilibré, pour montrer l’anomalie à corriger', () => {
    expect(OPERATIONS_DEMO.some((o) => o.brouillon && somme(o, 1) !== somme(o, 2))).toBe(true);
  });

  it('chaque pièce des journaux de banque et de caisse touche leur compte de contrepartie', () => {
    for (const o of OPERATIONS_DEMO) {
      if (o.journal === 'BQ1') expect(o.lignes.some(([c]) => c === '521000')).toBe(true);
      if (o.journal === 'CA') expect(o.lignes.some(([c]) => c === '571000')).toBe(true);
    }
  });

  it('applique la TVA à 19,25 % sur les factures', () => {
    for (const o of OPERATIONS_DEMO.filter((x) => x.journal === 'VE')) {
      const ht = somme({ ...o, lignes: o.lignes.filter(([c]) => c.startsWith('7')) }, 2);
      const tva = somme({ ...o, lignes: o.lignes.filter(([c]) => c.startsWith('443')) }, 2);
      expect(tva).toBe(Math.round(ht * 0.1925));
    }
  });

  it('contient des brouillons, une contrepassation et des opérations de société de bourse', () => {
    expect(OPERATIONS_DEMO.filter((o) => o.brouillon).length).toBeGreaterThanOrEqual(2);
    expect(OPERATIONS_DEMO.filter((o) => o.contrepasser)).toHaveLength(1);
    expect(OPERATIONS_DEMO.some((o) => o.societeDeBourse)).toBe(true);
  });
});

describe('dateDemo', () => {
  it('place les trois mois avant et jusqu’au mois courant', () => {
    expect(dateDemo({ mois: 0, jour: 5 }, '2026-12-15')).toBe('2026-10-05');
    expect(dateDemo({ mois: 1, jour: 30 }, '2026-12-15')).toBe('2026-11-30');
    expect(dateDemo({ mois: 2, jour: 11 }, '2026-12-15')).toBe('2026-12-11');
  });

  it('ne date jamais une pièce après aujourd’hui ni au-delà de la fin du mois', () => {
    expect(dateDemo({ mois: 2, jour: 28 }, '2026-12-03')).toBe('2026-12-03');
    expect(dateDemo({ mois: 1, jour: 30 }, '2026-03-10')).toBe('2026-02-28');
  });

  it('reste dans l’exercice en cours en début d’année', () => {
    expect(dateDemo({ mois: 0, jour: 5 }, '2026-01-20')).toBe('2026-01-05');
    expect(dateDemo({ mois: 1, jour: 30 }, '2026-01-20')).toBe('2026-01-20');
    expect(dateDemo({ mois: 0, jour: 2 }, '2026-02-10')).toBe('2026-01-02');
  });

  it('ne produit que des dates de l’année en cours, jamais futures', () => {
    for (const today of ['2026-01-01', '2026-02-01', '2026-06-30', '2026-12-31']) {
      for (const o of OPERATIONS_DEMO) {
        const d = dateDemo(o, today);
        expect(d.slice(0, 4)).toBe('2026');
        expect(d <= today).toBe(true);
      }
    }
  });
});

describe('planifierPiecesDemo', () => {
  it('joue tout, dans l’ordre des dates, si le plan contient tous les comptes', () => {
    const plan = planifierPiecesDemo(tousLesComptes, '2026-12-15');
    expect(plan.pieces).toHaveLength(OPERATIONS_DEMO.length);
    expect(plan.societeDeBourseEcartee).toBe(false);
    const dates = plan.pieces.map((p) => p.datePiece);
    expect(dates).toEqual([...dates].sort());
  });

  it('écarte les opérations de société de bourse si leurs comptes manquent', () => {
    const sansBourse = new Set([...tousLesComptes].filter((c) => c !== '472100'));
    const plan = planifierPiecesDemo(sansBourse, '2026-12-15');
    expect(plan.societeDeBourseEcartee).toBe(true);
    expect(plan.pieces.some((p) => p.operation.societeDeBourse)).toBe(false);
    expect(plan.pieces.length).toBe(OPERATIONS_DEMO.filter((o) => !o.societeDeBourse).length);
  });

  it('ne crée rien s’il manque un compte des opérations courantes', () => {
    const plan = planifierPiecesDemo(new Set([...tousLesComptes].filter((c) => c !== '622000')), '2026-12-15');
    expect(plan).toEqual({ pieces: [], comptesManquants: ['622000'], societeDeBourseEcartee: false });
  });
});

describe('lignesDuBilanPieces', () => {
  const base = { dejaPresentes: 0, validees: 0, brouillons: 0, contrepassees: 0, comptesManquants: [], societeDeBourseEcartee: false };

  it('n’ajoute rien à un dossier qui a déjà des pièces', () => {
    expect(lignesDuBilanPieces({ ...base, dejaPresentes: 4 })).toEqual(['Écritures de démonstration : le dossier a déjà 4 pièce(s), rien n’est ajouté.']);
  });

  it('résume les pièces créées et signale les opérations écartées', () => {
    const l = lignesDuBilanPieces({ ...base, validees: 20, brouillons: 3, contrepassees: 1, societeDeBourseEcartee: true });
    expect(l[0]).toContain('20 pièce(s) validée(s), 3 brouillon(s), 1 contrepassation(s)');
    expect(l[1]).toContain('société de bourse');
  });

  it('signale les comptes manquants', () => {
    expect(lignesDuBilanPieces({ ...base, comptesManquants: ['622000'] })[0]).toContain('622000');
  });
});

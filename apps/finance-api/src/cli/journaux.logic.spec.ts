import { COMPTES_D111, JOURNAUX_D111, lignesDuBilanJournaux, planifierJournaux } from './journaux.logic';

describe('journaux de démonstration (R1c-1, D111)', () => {
  it('formats D111 : AC, VE, BQ1 sur 521000, CA sur 571000, OD ; ni MM ni AN', () => {
    expect(JOURNAUX_D111.map((j) => [j.code, j.type, j.contrepartie])).toEqual([
      ['AC', 'ACHATS', null],
      ['VE', 'VENTES', null],
      ['BQ1', 'BANQUE', '521000'],
      ['CA', 'CAISSE', '571000'],
      ['OD', 'OD', null],
    ]);
    expect(COMPTES_D111.map((c) => c.numero)).toEqual(['571000', '552000', '443300', '445400', '447100', '447800']);
  });

  it('plan importé : tout se crée, la caisse avec le compte ajouté', () => {
    const p = planifierJournaux(new Set(['521000', '605000']), new Set());
    expect(p.comptes).toHaveLength(6);
    expect(p.journaux.map((j) => j.code)).toEqual(['AC', 'VE', 'BQ1', 'CA', 'OD']);
    expect(p.sansContrepartie).toEqual([]);
  });

  it('idempotent : rien à refaire ; un compte déjà présent n’est pas recréé', () => {
    const p = planifierJournaux(new Set(['521000', ...COMPTES_D111.map((c) => c.numero)]), new Set(JOURNAUX_D111.map((j) => j.code)));
    expect(p).toEqual({ comptes: [], journaux: [], sansContrepartie: [] });
  });

  it('sans plan : la banque attend son compte 521000, le reste se crée', () => {
    const p = planifierJournaux(new Set(), new Set());
    expect(p.sansContrepartie).toEqual(['BQ1']);
    expect(p.journaux.map((j) => j.code)).toEqual(['AC', 'VE', 'CA', 'OD']);
    expect(lignesDuBilanJournaux({ comptesCrees: [], journauxCrees: ['AC'], journauxPresents: [], journauxSansContrepartie: ['BQ1'] })[1]).toMatch(/BQ1/);
  });
});

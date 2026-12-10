import { assertDemoAllowed, DEMO_ORGANIGRAMME, workEmailOf } from './demo-organigramme.logic';

describe('Organigramme de démonstration', () => {
  it('responsables avant leurs équipes, clés et adresses uniques, domaine réservé', () => {
    const seen = new Set<string>();
    for (const e of DEMO_ORGANIGRAMME) {
      if (e.manager) expect(seen.has(e.manager)).toBe(true);
      expect(seen.has(e.key)).toBe(false);
      seen.add(e.key);
      expect(workEmailOf(e)).toMatch(/@demo\.investally\.test$/);
      if (e.account) expect(e.account).toMatch(/@demo\.investally\.test$/);
    }
    expect(new Set(DEMO_ORGANIGRAMME.map(workEmailOf)).size).toBe(DEMO_ORGANIGRAMME.length);
  });

  it('LC-3 : le responsable commercial a trois chargés de compte directs ; deux fiches sans compte', () => {
    expect(DEMO_ORGANIGRAMME.filter((e) => e.manager === 'commercial' && e.account).length).toBe(3);
    expect(DEMO_ORGANIGRAMME.filter((e) => !e.account).length).toBe(2);
  });

  it('refuse la production et une base distante', () => {
    expect(() => assertDemoAllowed({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://a@127.0.0.1/x' })).toThrow(/production/);
    expect(() => assertDemoAllowed({ DATABASE_URL: 'postgresql://a@db.exemple.cm/x' })).toThrow(/locales/);
    expect(() => assertDemoAllowed({})).toThrow(/DATABASE_URL/);
    expect(() => assertDemoAllowed({ DATABASE_URL: 'postgresql://a@127.0.0.1:5/x' })).not.toThrow();
  });
});

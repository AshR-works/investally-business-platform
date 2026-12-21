import { controlerEtat, controlerModele, type Referentiel, type SaisieModele } from './modele';

const ref: Referentiel = {
  journaux: new Map([
    ['jod', { code: 'OD', actif: true, type: 'OD' }],
    ['jan', { code: 'AN', actif: true, type: 'A_NOUVEAUX' }],
    ['jinactif', { code: 'VX', actif: false, type: 'VENTES' }],
  ]),
  comptes: new Map([
    ['c613', { numero: '613000', actif: true, collectif: false }],
    ['c401', { numero: '401100', actif: true, collectif: false }],
    ['c4452', { numero: '445200', actif: true, collectif: false }],
    ['c40', { numero: '400000', actif: true, collectif: true }],
    ['cferme', { numero: '612000', actif: false, collectif: false }],
  ]),
  codesTaxe: new Map([
    ['tva', { code: 'TVA19', actif: true }],
    ['old', { code: 'OLD', actif: false }],
  ]),
};

const loyer = (lignes: SaisieModele['lignes'], extra: Partial<SaisieModele> = {}): SaisieModele => ({
  nom: 'Loyer',
  journalId: 'jod',
  libelle: 'Loyer du mois',
  lignes,
  ...extra,
});

describe('modèles d’écritures (D130)', () => {
  it('accepte montants fixes et à saisir, et une ligne de taxe avec sa base ; nom et libellés nettoyés', () => {
    const r = controlerModele(
      loyer(
        [
          { compteId: 'c613', sens: 'D', montant: 500000, libelle: '  Loyer  ' },
          { compteId: 'c4452', sens: 'D', codeTaxeId: 'tva', base: 500000 },
          { compteId: 'c401', sens: 'C' },
        ],
        { nom: '  Loyer bureau  ' },
      ),
      ref,
      ['Salaires'],
    );
    expect(r.ok && r.modele).toEqual({
      nom: 'Loyer bureau',
      journalId: 'jod',
      libelle: 'Loyer du mois',
      lignes: [
        { rang: 1, compteId: 'c613', libelle: 'Loyer', sens: 'D', montant: 500000, codeTaxeId: null, base: null },
        { rang: 2, compteId: 'c4452', libelle: null, sens: 'D', montant: null, codeTaxeId: 'tva', base: 500000 },
        { rang: 3, compteId: 'c401', libelle: null, sens: 'C', montant: null, codeTaxeId: null, base: null },
      ],
    });
  });

  it('nom unique dans la société sans tenir compte de la casse', () => {
    const r = controlerModele(
      loyer([
        { compteId: 'c613', sens: 'D' },
        { compteId: 'c401', sens: 'C' },
      ]),
      ref,
      ['LOYER'],
    );
    expect(!r.ok && r.erreurs).toEqual(['Un modèle « Loyer » existe déjà dans cette société.']);
  });

  it('refuse journal d’à-nouveaux ou inactif, compte collectif, inactif ou étranger, code de taxe désactivé ou étranger', () => {
    const erreurs = (s: SaisieModele) => {
      const r = controlerModele(s, ref, []);
      return r.ok ? [] : r.erreurs;
    };
    expect(
      erreurs(
        loyer(
          [
            { compteId: 'c613', sens: 'D' },
            { compteId: 'c401', sens: 'C' },
          ],
          { journalId: 'jan' },
        ),
      ),
    ).toEqual(['Le journal AN est réservé aux à-nouveaux.']);
    expect(
      erreurs(
        loyer(
          [
            { compteId: 'c613', sens: 'D' },
            { compteId: 'c401', sens: 'C' },
          ],
          { journalId: 'jinactif' },
        ),
      ),
    ).toEqual(['Le journal VX est inactif.']);
    expect(
      erreurs(
        loyer([
          { compteId: 'c40', sens: 'D' },
          { compteId: 'cferme', sens: 'C' },
          { compteId: 'ailleurs', sens: 'C' },
        ]),
      ),
    ).toEqual(['Ligne 1 : le compte 400000 est collectif.', 'Ligne 2 : le compte 612000 est inactif.', 'Ligne 3 : compte introuvable dans cette société.']);
    expect(
      erreurs(
        loyer([
          { compteId: 'c4452', sens: 'D', codeTaxeId: 'old', base: 10 },
          { compteId: 'c4452', sens: 'D', codeTaxeId: 'ailleurs', base: 10 },
        ]),
      ),
    ).toEqual(['Ligne 1 : le code de taxe OLD est désactivé.', 'Ligne 2 : code de taxe introuvable dans cette société.']);
  });

  it('ligne de taxe : base fixe obligatoire, pas de montant ; une base sans code est refusée', () => {
    const r = controlerModele(
      loyer([
        { compteId: 'c4452', sens: 'D', codeTaxeId: 'tva' },
        { compteId: 'c4452', sens: 'D', codeTaxeId: 'tva', base: 100, montant: 19 },
        { compteId: 'c401', sens: 'C', base: 100 },
      ]),
      ref,
      [],
    );
    expect(!r.ok && r.erreurs).toEqual([
      'Ligne 1 : une ligne de taxe a une base hors taxe fixe, en francs entiers.',
      'Ligne 2 : le montant d’une ligne de taxe est calculé au taux en vigueur à la date de la pièce ; laissez-le vide.',
      'Ligne 3 : une base hors taxe demande un code de taxe.',
    ]);
  });

  it('montants en francs entiers positifs ; sens D ou C ; au moins deux lignes', () => {
    const r = controlerModele(loyer([{ compteId: 'c613', sens: 'X', montant: 0.5 }]), ref, []);
    expect(!r.ok && r.erreurs).toEqual([
      'Un modèle compte au moins deux lignes.',
      'Ligne 1 : sens attendu, débit (D) ou crédit (C).',
      'Ligne 1 : montant en francs entiers, plus grand que zéro, ou vide (à saisir).',
    ]);
    expect(
      controlerModele(
        loyer([
          { compteId: 'c613', sens: 'D', montant: 0 },
          { compteId: 'c401', sens: 'C' },
        ]),
        ref,
        [],
      ).ok,
    ).toBe(false);
  });

  it('toutes les lignes fixes et sans taxe : le modèle doit être équilibré ; sinon aucun contrôle d’équilibre', () => {
    const desequilibre = loyer([
      { compteId: 'c613', sens: 'D', montant: 100 },
      { compteId: 'c401', sens: 'C', montant: 90 },
    ]);
    expect(controlerModele(desequilibre, ref, []).ok).toBe(false);
    expect(
      controlerModele(
        loyer([
          { compteId: 'c613', sens: 'D', montant: 100 },
          { compteId: 'c401', sens: 'C', montant: 100 },
        ]),
        ref,
        [],
      ).ok,
    ).toBe(true);
    expect(
      controlerModele(
        loyer([
          { compteId: 'c613', sens: 'D', montant: 100 },
          { compteId: 'c401', sens: 'C' },
        ]),
        ref,
        [],
      ).ok,
    ).toBe(true);
  });

  it('désactiver un modèle actif, réactiver un inactif ; le reste est un conflit', () => {
    expect(controlerEtat(true, false)).toBeNull();
    expect(controlerEtat(false, true)).toBeNull();
    expect(controlerEtat(true, true)).toBe('Ce modèle est déjà actif.');
    expect(controlerEtat(false, false)).toBe('Ce modèle est déjà désactivé.');
  });
});

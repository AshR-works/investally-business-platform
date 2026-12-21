import {
  comparerBalance,
  lignesDuBilanComparaison,
  lireArgumentsChargement,
  lireArgumentsComparaison,
  lireArgumentsInstallation,
  lireBalanceAttendue,
  rapportCsv,
} from './recette.logic';

const ID = '0b6c2b8e-3f3a-4a3e-9a51-1c1d2e3f4a5b';

describe('pile de recette (D132)', () => {
  it('installation : raison sociale nettoyée et exercice AAAA obligatoires', () => {
    expect(lireArgumentsInstallation(['--raison-sociale=  Investally   SA ', '--exercice=2026'])).toEqual({ raisonSociale: 'Investally SA', exercice: 2026 });
    expect(() => lireArgumentsInstallation(['--exercice=2026'])).toThrow(/raison-sociale/);
    expect(() => lireArgumentsInstallation(['--raison-sociale=Investally', '--exercice=26'])).toThrow(/exercice/);
    expect(() => lireArgumentsInstallation(['--raison-sociale=Investally', '--exercice=1999'])).toThrow(/exercice/);
  });

  it('chargement et comparaison : identifiants, date et mode contrôlés', () => {
    expect(lireArgumentsChargement([`--fichier=a.csv`, `--dossier=${ID}`, `--auteur=${ID}`])).toEqual({ fichier: 'a.csv', dossier: ID, auteur: ID });
    expect(() => lireArgumentsChargement([`--fichier=a.csv`, `--dossier=${ID}`, '--auteur=raf@exemple'])).toThrow(/auteur/);
    expect(lireArgumentsComparaison([`--dossier=${ID}`, '--attendu=b.csv', '--au=2026-11-30'])).toEqual({
      dossier: ID,
      attendu: 'b.csv',
      au: '2026-11-30',
      brouillons: false,
      mode: 'mouvements',
      sortie: null,
    });
    expect(
      lireArgumentsComparaison([`--dossier=${ID}`, '--attendu=b.csv', '--au=2026-11-30', '--brouillons', '--mode=soldes', '--sortie=r.csv']),
    ).toMatchObject({
      brouillons: true,
      mode: 'soldes',
      sortie: 'r.csv',
    });
    expect(() => lireArgumentsComparaison([`--dossier=${ID}`, '--attendu=b.csv', '--au=2026-02-30'])).toThrow(/--au/);
    expect(() => lireArgumentsComparaison([`--dossier=${ID}`, '--attendu=b.csv', '--au=2026-11-30', '--mode=totaux'])).toThrow(/mode/);
  });

  it('balance attendue : en-tête, montants entiers (espaces de milliers admis), doublons et double solde refusés', () => {
    const ok = lireBalanceAttendue('\uFEFFcompte;debit;credit\n605000;500 000;\n401100;;596\u202F250\n\n', 'mouvements');
    expect(ok).toEqual({
      lignes: [
        { compte: '605000', debit: 500000, credit: 0 },
        { compte: '401100', debit: 0, credit: 596250 },
      ],
      erreurs: [],
    });
    expect(lireBalanceAttendue('numero;debit;credit\n', 'mouvements').erreurs).toEqual(['En-tête attendu : compte;debit;credit']);
    expect(lireBalanceAttendue('compte;debit;credit\n6050;12,5;\n6050;1;\nabc;1;2\n', 'mouvements').erreurs).toEqual([
      'Ligne 2 : montant invalide (francs entiers).',
      'Ligne 3 : compte 6050 en double.',
      'Ligne 4 : compte invalide.',
    ]);
    expect(lireBalanceAttendue('compte;debit;credit\n521000;10;5\n', 'soldes').erreurs).toEqual([
      'Ligne 2 : un solde est débiteur ou créditeur, pas les deux.',
    ]);
    expect(lireBalanceAttendue('compte;debit;credit\n521000;10;5\n', 'mouvements').erreurs).toEqual([]);
    expect(lireBalanceAttendue('compte;debit;credit\n', 'mouvements').erreurs).toEqual(['Aucun compte dans le fichier.']);
  });

  it('comparaison au franc près : écart par compte, compte absent d’un côté = zéro, totaux', () => {
    const c = comparerBalance(
      [
        { compte: '605000', debit: 500000, credit: 0 },
        { compte: '445200', debit: 96250, credit: 0 },
        { compte: '401100', debit: 0, credit: 596250 },
      ],
      [
        { compte: '401100', libelle: 'Fournisseurs', debit: 0, credit: 596250 },
        { compte: '445200', libelle: 'TVA récupérable', debit: 96249, credit: 0 },
        { compte: '605000', libelle: 'Autres achats', debit: 500000, credit: 0 },
        { compte: '521000', libelle: 'Banque', debit: 1, credit: 0 },
      ],
    );
    expect(c.lignes.map((l) => l.compte)).toEqual(['401100', '445200', '521000', '605000']);
    expect(c.ecarts.map((l) => [l.compte, l.ecartDebit, l.ecartCredit, l.ecartSolde])).toEqual([
      ['445200', -1, 0, -1],
      ['521000', 1, 0, 1],
    ]);
    expect(c.totaux).toEqual({ attenduDebit: 596250, attenduCredit: 596250, obtenuDebit: 596250, obtenuCredit: 596250 });
    const lignes = lignesDuBilanComparaison(c, 'mouvements', 3);
    expect(lignes[0]).toBe('Balance comparée (mouvements, édition provisoire, 3 brouillon(s) compris) : 4 compte(s), 2 en écart.');
    expect(lignes).toContain('  ✘ 445200 : débit -1, crédit +0');
    expect(lignes.join('\n')).not.toContain('TVA récupérable');
  });

  it('identique : « au franc près » ; rapport CSV avec libellés protégés', () => {
    const c = comparerBalance([{ compte: '521000', debit: 10, credit: 0 }], [{ compte: '521000', libelle: 'Banque; "principale"', debit: 10, credit: 0 }]);
    expect(lignesDuBilanComparaison(c, 'soldes', null)).toEqual([
      'Balance comparée (soldes, pièces validées seulement) : 1 compte(s), 0 en écart.',
      'Totaux attendus 10 / 0 ; obtenus 10 / 0.',
      '✔ Identique au franc près.',
    ]);
    expect(rapportCsv(c)).toBe(
      'compte;libelle;debit_attendu;credit_attendu;debit_obtenu;credit_obtenu;ecart_debit;ecart_credit;ecart_solde\n521000;"Banque; ""principale""";10;0;10;0;0;0;0\n',
    );
  });
});

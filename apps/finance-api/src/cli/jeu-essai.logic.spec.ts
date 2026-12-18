import { lignesDuBilanJeuEssai, lireJeuEssai, manquesDuDossier, totalDebit } from './jeu-essai.logic';

const ENTETE = 'piece;date;journal;libelle;compte;debit;credit';
const fichier = (...lignes: string[]): string => [ENTETE, ...lignes].join('\r\n') + '\r\n';
const APPORT = ['BQ1-2026-000001;2026-11-01;BQ1;Apport;521000;1000;0', 'BQ1-2026-000001;2026-11-01;BQ1;Apport;101000;0;1000'];

describe('jeu d’essai du RAF (D117)', () => {
  it('regroupe les lignes par pièce, dans l’ordre du fichier (BOM et CRLF acceptés)', () => {
    const jeu = lireJeuEssai(
      '﻿' + fichier(...APPORT, 'CA-2026-000001;2026-11-02;CA;Dépense;625000;200;0', 'CA-2026-000001;2026-11-02;CA;Dépense;571000;0;200'),
    );
    expect(jeu.erreurs).toEqual([]);
    expect(jeu.pieces.map((p) => [p.numero, p.journal, p.date, p.libelle, p.lignes.length])).toEqual([
      ['BQ1-2026-000001', 'BQ1', '2026-11-01', 'Apport', 2],
      ['CA-2026-000001', 'CA', '2026-11-02', 'Dépense', 2],
    ]);
    expect(totalDebit(jeu.pieces)).toBe(1200);
  });

  it('refuse un en-tête différent', () => {
    expect(lireJeuEssai('piece;date;compte\n').erreurs).toEqual([`En-tête attendu : ${ENTETE}`]);
  });

  it('refuse une pièce déséquilibrée ou d’une seule ligne', () => {
    const jeu = lireJeuEssai(fichier('X;2026-11-01;OD;A;601000;100;0', 'X;2026-11-01;OD;A;401000;0;90', 'Y;2026-11-01;OD;B;601000;5;0'));
    expect(jeu.erreurs).toEqual([
      'Pièce X : déséquilibrée (débit 100, crédit 90).',
      'Pièce Y : au moins deux lignes.',
      'Pièce Y : déséquilibrée (débit 5, crédit 0).',
    ]);
  });

  it('signale chaque ligne fautive par son numéro dans le fichier', () => {
    const jeu = lireJeuEssai(
      fichier(
        'A;2026-02-30;OD;x;601000;10;0',
        'A;2026-02-30;OD;x;40A;0;10',
        'B;2026-11-01;OD;x;601000;10;10',
        'B;2026-11-01;OD;x;401000;1,5;0',
        'C;2026-11-01;;x;601000;10;0',
        'D;2026-11-01;OD;x',
      ),
    );
    expect(jeu.erreurs).toEqual(
      expect.arrayContaining([
        'Ligne 2 : date invalide (AAAA-MM-JJ).',
        'Ligne 3 : compte invalide.',
        'Ligne 4 : un débit ou un crédit, pas les deux ni aucun.',
        'Ligne 5 : montant invalide (francs entiers).',
        'Ligne 6 : journal manquant.',
        'Ligne 7 : 7 colonnes attendues.',
      ]),
    );
  });

  it('refuse qu’une pièce change de date ou de journal', () => {
    const jeu = lireJeuEssai(fichier('A;2026-11-01;OD;x;601000;10;0', 'A;2026-11-02;OD;x;401000;0;10'));
    expect(jeu.erreurs).toContain('Ligne 3 : la pièce A change de date ou de journal.');
  });

  it('refuse un fichier vide', () => {
    expect(lireJeuEssai(fichier()).erreurs).toEqual(['Aucune écriture dans le fichier.']);
  });

  it('liste les comptes et journaux absents du dossier', () => {
    const { pieces } = lireJeuEssai(fichier(...APPORT));
    expect(manquesDuDossier(pieces, new Set(['521000']), new Set(['OD']))).toEqual(['compte 101000 absent du plan', 'journal BQ1 absent']);
    expect(manquesDuDossier(pieces, new Set(['521000', '101000']), new Set(['BQ1']))).toEqual([]);
  });

  it('résume le rejeu, avec ou sans écart de numérotation', () => {
    expect(lignesDuBilanJeuEssai({ dejaPresentes: 0, validees: 20, total: 20_082_708, ecartsDeNumero: [] })).toEqual([
      "✔ Jeu d'essai du RAF : 20 pièce(s) saisies et validées, 20 082 708 F au débit comme au crédit.",
      '✔ Numéros de pièce identiques au fichier.',
    ]);
    expect(lignesDuBilanJeuEssai({ dejaPresentes: 0, validees: 1, total: 1, ecartsDeNumero: ['A → B'] })[1]).toBe(
      '⚠ Numérotation différente du fichier : A → B.',
    );
    expect(lignesDuBilanJeuEssai({ dejaPresentes: 3, validees: 0, total: 0, ecartsDeNumero: [] })).toEqual([
      "ℹ Jeu d'essai : le dossier a déjà 3 pièce(s), rien n'est ajouté.",
    ]);
  });
});

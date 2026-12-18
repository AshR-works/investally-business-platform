import type { BilanImportTaxes } from '../modules/taxes';
import { lignesDuBilanTaxes } from './taxes.logic';

const bilan = (b: Partial<BilanImportTaxes>): BilanImportTaxes => ({
  dossierId: 'd',
  codesCrees: 0,
  codesModifies: 0,
  versionsCreees: 0,
  versionsModifiees: 0,
  inchanges: 0,
  absents: [],
  erreurs: [],
  ...b,
});

describe('bilan de l’import des codes de taxe (R1e-1)', () => {
  it('résume un import réussi, avec les codes absents du fichier', () => {
    expect(lignesDuBilanTaxes(bilan({ codesCrees: 2, versionsCreees: 3 }))).toEqual([
      'Codes de taxe importés : 2 créé(s), 0 modifié(s), 0 inchangé(s) ; versions datées : 3 ajoutée(s), 0 corrigée(s).',
    ]);
    expect(lignesDuBilanTaxes(bilan({ inchanges: 1, absents: ['A', 'B'] }))[0]).toContain(', 2 absent(s) du fichier laissé(s) tel(s) quel(s) ;');
  });

  it('liste au plus 50 erreurs et compte les autres', () => {
    const lignes = lignesDuBilanTaxes(bilan({ erreurs: Array.from({ length: 53 }, (_, i) => `Ligne ${i + 2} : faux`) }));
    expect(lignes[0]).toBe('Import refusé, rien n’a changé :');
    expect(lignes).toHaveLength(52);
    expect(lignes[1]).toBe('  Ligne 2 : faux');
    expect(lignes.at(-1)).toBe('  … et 3 autres');
  });
});

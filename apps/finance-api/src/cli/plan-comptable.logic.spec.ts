import { DOSSIER_DEMO, exerciceCivil, lignesDuBilan, lireArguments, refuserBaseDistante, refuserProduction } from './plan-comptable.logic';

describe('commandes du plan de comptes (R1b-1, D109)', () => {
  it('exige --fichier et --provisoire tant que la pièce P1 n’est pas validée', () => {
    expect(() => lireArguments([])).toThrow('--fichier');
    expect(() => lireArguments(['--fichier=plan.csv'])).toThrow('--provisoire est obligatoire');
    expect(lireArguments(['--fichier=plan.csv', '--provisoire', '--dossier=abc'])).toEqual({ fichier: 'plan.csv', dossier: 'abc', provisoire: true });
  });

  it('refuse la production et les bases distantes', () => {
    expect(() => refuserProduction('Essai', { NODE_ENV: 'production' })).toThrow('interdit en production');
    expect(() => refuserProduction('Essai', {})).not.toThrow();
    expect(() => refuserBaseDistante({ DATABASE_URL: 'postgresql://u:p@db.exemple.test:5432/f' })).toThrow('réservé aux bases locales');
    expect(() => refuserBaseDistante({ DATABASE_URL: 'postgresql://u:p@127.0.0.1:54340/f' })).not.toThrow();
    expect(() => refuserBaseDistante({})).toThrow('DATABASE_URL');
  });

  it('dossier fictif en XAF à 6 chiffres, exercice civil', () => {
    expect(DOSSIER_DEMO).toMatchObject({ pays: 'CM', zone: 'CEMAC', devise: 'XAF', longueurComptes: 6 });
    expect(exerciceCivil(2026)).toEqual({ debut: new Date('2026-01-01T00:00:00Z'), fin: new Date('2026-12-31T00:00:00Z') });
  });

  it('bilan sans contenu du fichier : compteurs, ou erreurs limitées à 50', () => {
    expect(lignesDuBilan({ dossierId: 'd', crees: 2, modifies: 1, inchanges: 3, absents: ['108000'], erreurs: [] })).toEqual([
      'Plan de comptes provisoire importé : 2 créé(s), 1 modifié(s), 3 inchangé(s), 1 absent(s) du fichier laissé(s) tel(s) quel(s).',
    ]);
    const erreurs = Array.from({ length: 60 }, (_, i) => `Ligne ${i}`);
    const lignes = lignesDuBilan({ dossierId: 'd', crees: 0, modifies: 0, inchanges: 0, absents: [], erreurs });
    expect(lignes[0]).toBe('Import refusé, rien n’a changé :');
    expect(lignes).toHaveLength(52);
    expect(lignes.at(-1)).toBe('  … et 10 autres');
  });
});

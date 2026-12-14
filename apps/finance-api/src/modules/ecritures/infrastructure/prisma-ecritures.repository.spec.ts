import { gardeEcriture } from './prisma-ecritures.repository';

describe('garde de la base sur les écritures', () => {
  it('garde le message de la règle, sans le reste de l’erreur technique', () => {
    const erreur = new Error(
      'Invalid `prisma.piece.update()` invocation:\n\nERROR: pièce validée intangible : modification interdite (contrepasser)\nCONTEXT: PL/pgSQL',
    );
    expect(gardeEcriture(erreur)).toBe('Refusé par la base : pièce validée intangible : modification interdite (contrepasser)');
    expect(gardeEcriture(new Error('ligne : compte d’un autre dossier'))).toBe('Refusé par la base : ligne : compte d’un autre dossier');
    expect(gardeEcriture(new Error('connexion perdue'))).toBeNull();
    expect(gardeEcriture('rien')).toBeNull();
  });
});

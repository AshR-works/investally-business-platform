import { gardeExercice } from './prisma-exercices.repository';

describe('garde de la base sur les exercices (R1b-2)', () => {
  it('ne garde que la règle refusée, jamais le reste du message technique', () => {
    const erreur = new Error('Invalid `prisma.exercice.create()` invocation:\nERROR: exercice : deux exercices ouverts au plus\nCONTEXT: PL/pgSQL …');
    expect(gardeExercice(erreur)).toBe('Refusé par la base : deux exercices ouverts au plus');
    expect(gardeExercice(new Error('connexion perdue'))).toBeNull();
    expect(gardeExercice('pas une erreur')).toBeNull();
  });
});

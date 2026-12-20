import { erreursDemande } from './habilitation';

const P = '00000000-0000-4000-8000-00000000000a';
const D = '00000000-0000-4000-8000-00000000000b';

describe('demande d’habilitation (D124)', () => {
  it('accepte une portée cohérente', () => {
    expect(erreursDemande({ personneId: P, portee: 'GROUPE' }, null)).toEqual([]);
    expect(erreursDemande({ personneId: P, portee: 'SOCIETE', dossierId: D }, null)).toEqual([]);
  });

  it('refuse une société pour le groupe, et l’absence de société pour la portée SOCIETE', () => {
    expect(erreursDemande({ personneId: P, portee: 'GROUPE', dossierId: D }, null)).toEqual(['Une habilitation sur tout le groupe ne désigne pas de société.']);
    expect(erreursDemande({ personneId: P, portee: 'SOCIETE' }, null)).toEqual(['Précisez la société.']);
  });

  it('refuse de s’habiliter soi-même, quelle que soit la casse', () => {
    expect(erreursDemande({ personneId: P, portee: 'GROUPE' }, P.toUpperCase())).toEqual(['Vous ne pouvez pas vous habiliter vous-même.']);
  });
});

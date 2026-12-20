import { couvre, dansLePerimetre, perimetreDe } from './perimetre';

const TETE = '00000000-0000-4000-8000-000000000001';
const FILIALE = '00000000-0000-4000-8000-000000000002';
const AUTRE = '00000000-0000-4000-8000-000000000003';

describe('périmètre dans le groupe (D124, ADR-0025)', () => {
  it('sans habilitation : les têtes de groupe seulement (G-10), une société rattachée reste fermée', () => {
    const p = perimetreDe([], [TETE]);
    expect(couvre(p, TETE)).toBe(true);
    expect(couvre(p, FILIALE)).toBe(false);
  });

  it('habilitations SOCIETE : exactement leurs sociétés, la tête de groupe n’est plus ajoutée', () => {
    const p = perimetreDe([{ portee: 'SOCIETE', dossierId: FILIALE }], [TETE]);
    expect(couvre(p, FILIALE)).toBe(true);
    expect(couvre(p, TETE)).toBe(false);
    expect(couvre(p, AUTRE)).toBe(false);
  });

  it('habilitation GROUPE : toutes les sociétés, présentes et futures', () => {
    const p = perimetreDe(
      [
        { portee: 'SOCIETE', dossierId: FILIALE },
        { portee: 'GROUPE', dossierId: null },
      ],
      [],
    );
    expect(p.groupe).toBe(true);
    expect(couvre(p, AUTRE)).toBe(true);
  });

  it('sans tête de groupe connue ni habilitation : rien', () => {
    expect(couvre(perimetreDe([], []), TETE)).toBe(false);
  });

  it('filtre une liste par société', () => {
    const p = perimetreDe([{ portee: 'SOCIETE', dossierId: FILIALE }], [TETE]);
    expect(dansLePerimetre(p, [{ d: TETE }, { d: FILIALE }], (x) => x.d)).toEqual([{ d: FILIALE }]);
  });
  it('ouvre tout le groupe à qui gère les sociétés, même sans habilitation (D127)', () => {
    expect(perimetreDe([], ['tete'], true)).toEqual({ groupe: true });
    expect(perimetreDe([{ portee: 'SOCIETE', dossierId: 'f' }], ['tete'], true)).toEqual({ groupe: true });
  });
});

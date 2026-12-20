import { composerAccueil, exerciceEnCours } from './accueil';

const ex = (dossierId: string, id: string, debut: string, fin: string) => ({ dossierId, id, debut, fin });

describe('accueil Finance (G-c, D125)', () => {
  it('exercice en cours : celui qui contient la date du jour, sinon le plus récent des exercices ouverts', () => {
    const liste = [ex('d', '2025', '2025-01-01', '2025-12-31'), ex('d', '2026', '2026-01-01', '2026-12-31')];
    expect(exerciceEnCours(liste, '2025-06-01')?.id).toBe('2025');
    expect(exerciceEnCours(liste, '2027-02-01')?.id).toBe('2026');
    expect(exerciceEnCours([], '2026-06-01')).toBeNull();
  });

  it('tête de groupe d’abord, puis par raison sociale ; chiffres seulement avec le droit ; zéro par défaut', () => {
    const base = {
      groupe: false,
      societes: [
        { id: 'z', raisonSociale: 'Zeta', societeMereId: 'a' },
        { id: 'b', raisonSociale: 'Beta', societeMereId: 'a' },
        // Nom classé entre les deux autres : l'ordre ne doit rien à l'alphabet.
        { id: 'a', raisonSociale: 'Omega', societeMereId: null },
      ],
      exercices: [ex('a', 'ea', '2026-01-01', '2026-12-31')],
      compteurs: [{ dossierId: 'a', mesBrouillons: 2, brouillonsDesAutres: 5 }],
      integrite: [{ dossierId: 'a', etat: 'DEFAUT' as const, lanceLe: new Date('2026-12-19T02:00:00Z') }],
      aujourdhui: '2026-12-20',
    };
    const tout = composerAccueil({ ...base, droits: new Set(['finance.entry.create', 'finance.entry.validate', 'finance.integrity.read']) });
    expect(tout.societes.map((s) => [s.id, s.teteDeGroupe, s.mesBrouillons, s.aValider, s.integrite?.etat ?? null, s.exercice?.id ?? null])).toEqual([
      ['a', true, 2, 5, 'DEFAUT', 'ea'],
      ['b', false, 0, 0, 'EN_ATTENTE', null],
      ['z', false, 0, 0, 'EN_ATTENTE', null],
    ]);
    const rien = composerAccueil({ ...base, droits: new Set() });
    expect(rien.societes.map((s) => [s.mesBrouillons, s.aValider, s.integrite])).toEqual([
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ]);
    expect(composerAccueil({ ...base, groupe: true, droits: new Set() }).groupe).toBe(true);
  });
});

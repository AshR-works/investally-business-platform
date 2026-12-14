import { ajouterJours, debutSuivant, estDate, ExerciceExistant, finParDefaut, preparerOuverture } from './exercice';

const ex = (debut: string, fin: string, statut: 'OUVERT' | 'CLOS' = 'OUVERT'): ExerciceExistant => ({ debut, fin, statut });

describe('ouverture d’un exercice (R1b-2, D101)', () => {
  it('dates du calendrier seulement ; calculs sans fuseau', () => {
    expect(estDate('2026-02-28')).toBe(true);
    expect(estDate('2026-02-30')).toBe(false);
    expect(estDate('2026-2-1')).toBe(false);
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(finParDefaut('2027-01-01')).toBe('2027-12-31');
    expect(finParDefaut('2027-07-01')).toBe('2028-06-30');
  });

  it('premier exercice : début obligatoire, durée libre', () => {
    expect(preparerOuverture([], { fin: '2026-12-31' })).toEqual({ ok: false, erreur: 'Premier exercice du dossier : la date de début est obligatoire.' });
    expect(preparerOuverture([], { debut: '2026-03-15', fin: '2027-12-31' })).toEqual({ ok: true, debut: '2026-03-15', fin: '2027-12-31' });
  });

  it('exercice suivant : commence le lendemain du dernier, même s’il est clos ; un autre début est refusé', () => {
    const existants = [ex('2025-01-01', '2025-12-31', 'CLOS'), ex('2026-01-01', '2026-12-31')];
    expect(debutSuivant(existants)).toBe('2027-01-01');
    expect(preparerOuverture(existants, { fin: '2027-12-31' })).toEqual({ ok: true, debut: '2027-01-01', fin: '2027-12-31' });
    expect(preparerOuverture(existants, { debut: '2027-01-01', fin: '2027-12-31' })).toMatchObject({ ok: true });
    expect(preparerOuverture(existants, { debut: '2027-02-01', fin: '2027-12-31' })).toEqual({
      ok: false,
      erreur: 'L’exercice suivant commence obligatoirement le 2027-01-01, lendemain du précédent.',
    });
  });

  it('deux exercices ouverts au plus', () => {
    const r = preparerOuverture([ex('2026-01-01', '2026-12-31'), ex('2027-01-01', '2027-12-31')], { fin: '2028-12-31' });
    expect(r).toEqual({ ok: false, erreur: 'Deux exercices sont déjà ouverts : clôturez le plus ancien avant d’en ouvrir un autre.' });
  });

  it('fin après le début, dates valides', () => {
    expect(preparerOuverture([ex('2026-01-01', '2026-12-31', 'CLOS')], { fin: '2027-01-01' })).toEqual({
      ok: false,
      erreur: 'La date de fin doit suivre la date de début.',
    });
    expect(preparerOuverture([], { debut: '2026-01-01', fin: '31/12/2026' })).toEqual({ ok: false, erreur: 'Date de fin invalide (AAAA-MM-JJ).' });
    expect(preparerOuverture([], { debut: '2026-13-01', fin: '2026-12-31' })).toEqual({ ok: false, erreur: 'Date de début invalide (AAAA-MM-JJ).' });
  });
});

import { differences, erreurExercice, erreursIdentite, memeNom, normaliserIdentite, premierExercice } from './societe';

describe('Société du groupe (G-b)', () => {
  it('nettoie la fiche : espaces réduits, champ vide = non renseigné', () => {
    expect(normaliserIdentite({ raisonSociale: '  Investudy   SARL ', sigle: '  ', rccm: null })).toEqual({
      raisonSociale: 'Investudy SARL',
      sigle: null,
      formeJuridique: null,
      identifiantFiscal: null,
      rccm: null,
      activite: null,
      regimeFiscal: null,
    });
  });

  it('exige une raison sociale et borne chaque champ à la longueur de la base', () => {
    expect(erreursIdentite(normaliserIdentite({ raisonSociale: ' ' }))).toEqual(['La raison sociale est obligatoire (2 caractères au moins).']);
    expect(erreursIdentite(normaliserIdentite({ raisonSociale: 'Investudy', sigle: 'x'.repeat(21), identifiantFiscal: 'n'.repeat(41) }))).toEqual([
      'Le sigle dépasse 20 caractères.',
      'Le NIU dépasse 40 caractères.',
    ]);
    expect(erreursIdentite(normaliserIdentite({ raisonSociale: 'Investudy', sigle: 'x'.repeat(20) }))).toEqual([]);
  });

  it('ne garde que les champs modifiés, avec leur ancienne valeur', () => {
    const avant = normaliserIdentite({ raisonSociale: 'Investudy', sigle: 'IVS', formeJuridique: 'SARL' });
    const apres = normaliserIdentite({ raisonSociale: 'Investudy', sigle: null, formeJuridique: 'SA' });
    expect(differences(avant, apres)).toEqual({ avant: { sigle: 'IVS', formeJuridique: 'SARL' }, apres: { sigle: null, formeJuridique: 'SA' } });
    expect(differences(avant, avant)).toEqual({ avant: {}, apres: {} });
  });

  it('compare les raisons sociales sans casse, accents ni espaces superflus', () => {
    expect(memeNom('Société Générale', '  societe   GENERALE ')).toBe(true);
    expect(memeNom('Investally', 'Investudy')).toBe(false);
  });

  it('premier exercice : celui de la source qui contient le jour, sinon son exercice ouvert le plus récent, sinon l’année civile', () => {
    const exercices = [
      { debut: '2025-01-01', fin: '2025-12-31', statut: 'CLOS' },
      { debut: '2026-01-01', fin: '2026-12-31', statut: 'OUVERT' },
      { debut: '2027-01-01', fin: '2027-12-31', statut: 'OUVERT' },
    ];
    expect(premierExercice(exercices, '2026-06-15')).toEqual({ debut: '2026-01-01', fin: '2026-12-31' });
    expect(premierExercice(exercices, '2030-01-01')).toEqual({ debut: '2027-01-01', fin: '2027-12-31' });
    expect(premierExercice([{ debut: '2024-01-01', fin: '2024-12-31', statut: 'CLOS' }], '2030-01-01')).toEqual({ debut: '2024-01-01', fin: '2024-12-31' });
    expect(premierExercice([], '2026-03-04')).toEqual({ debut: '2026-01-01', fin: '2026-12-31' });
  });

  it('exercice demandé : les deux dates ou aucune, jours du calendrier, fin après le début', () => {
    expect(erreurExercice(undefined, undefined)).toBeNull();
    expect(erreurExercice('2026-01-01', undefined)).toMatch(/les deux dates/);
    expect(erreurExercice('2026-02-30', '2026-12-31')).toMatch(/Date invalide/);
    expect(erreurExercice('2026-07-01', '2026-07-01')).toMatch(/doit suivre/);
    expect(erreurExercice('2026-07-01', '2027-06-30')).toBeNull();
  });
});

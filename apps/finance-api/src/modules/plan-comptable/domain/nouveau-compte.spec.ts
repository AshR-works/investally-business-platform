import { controlerNouveauCompte } from './nouveau-compte';

const existants = new Set(['521000', '571000']);
const saisie = (numero: string, libelle = 'Caisse siège', autres: Partial<{ collectif: boolean; lettrable: boolean }> = {}) => ({
  numero,
  libelle,
  collectif: false,
  lettrable: false,
  ...autres,
});

describe('controlerNouveauCompte (D116)', () => {
  it('accepte un numéro à six chiffres, absent du plan, et nettoie les espaces', () => {
    expect(controlerNouveauCompte(saisie(' 571100 ', '  Caisse succursale ', { lettrable: true }), 6, existants)).toEqual({
      ok: true,
      compte: { numero: '571100', libelle: 'Caisse succursale', collectif: false, lettrable: true },
    });
  });

  it.each([
    ['57110', 'Le numéro compte 6 chiffres.'],
    ['5711000', 'Le numéro compte 6 chiffres.'],
    ['57A100', 'Le numéro ne contient que des chiffres.'],
    ['', 'Le numéro ne contient que des chiffres.'],
    ['071100', 'Le numéro commence par la classe, de 1 à 9.'],
    ['521000', 'Le compte 521000 existe déjà dans ce dossier.'],
  ])('refuse le numéro « %s »', (numero, erreur) => {
    expect(controlerNouveauCompte(saisie(numero), 6, existants)).toEqual({ ok: false, erreurs: [erreur] });
  });

  it('exige un libellé de 200 caractères au plus', () => {
    expect(controlerNouveauCompte(saisie('571100', '   '), 6, existants)).toEqual({ ok: false, erreurs: ['Le libellé est obligatoire.'] });
    expect(controlerNouveauCompte(saisie('571100', 'x'.repeat(201)), 6, existants)).toEqual({ ok: false, erreurs: ['Le libellé dépasse 200 caractères.'] });
  });

  it('cumule les erreurs du numéro et du libellé', () => {
    const decision = controlerNouveauCompte(saisie('12', ''), 6, existants);
    expect(decision.ok ? [] : decision.erreurs).toEqual(['Le numéro compte 6 chiffres.', 'Le libellé est obligatoire.']);
  });
});

import type { CompteMouvemente } from './editions';
import { composerTableauDeBord, debutDuMois } from './tableau-de-bord';

const compte = (numero: string, anterieur: [number, number], periode: [number, number], libelle = `Compte ${numero}`): CompteMouvemente => ({
  numero,
  libelle,
  anterieur: { debit: anterieur[0], credit: anterieur[1] },
  periode: { debit: periode[0], credit: periode[1] },
});

describe('Tableau de bord (R1h, D134)', () => {
  const comptes = [
    compte('521000', [1_000_000, 200_000], [300_000, 100_000], 'Banque locale'),
    compte('571000', [50_000, 0], [0, 80_000], 'Caisse'),
    compte('701000', [0, 400_000], [0, 250_000]),
    compte('706000', [10_000, 0], [0, 0]),
    compte('605000', [120_000, 0], [90_000, 5_000]),
    compte('443100', [0, 70_000], [0, 43_750]),
    compte('445200', [21_000, 0], [15_750, 0]),
    compte('471000', [0, 0], [12_000, 0]),
    compte('471100', [5_000, 0], [0, 5_000]),
    compte('401100', [0, 300_000], [100_000, 0]),
  ];
  const t = composerTableauDeBord(comptes);

  it('trésorerie : solde net de la classe 5 à la date, comptes non soldés seulement', () => {
    expect(t.tresorerie.total).toBe(1_000_000 - 200_000 + 300_000 - 100_000 + 50_000 - 80_000);
    expect(t.tresorerie.comptes.map((c) => [c.numero, c.solde])).toEqual([
      ['521000', 1_000_000],
      ['571000', -30_000],
    ]);
  });

  it('produits et charges du mois et cumulés ; le résultat en est la différence', () => {
    expect(t.produits).toEqual({ mois: 250_000, cumul: 640_000 });
    expect(t.charges).toEqual({ mois: 85_000, cumul: 205_000 });
    expect(t.resultat).toEqual({ mois: 165_000, cumul: 435_000 });
  });

  it('TVA du mois seulement : collectée moins déductible', () => {
    expect(t.tva).toEqual({ collectee: 43_750, deductible: 15_750, solde: 28_000 });
  });

  it('points d’attention : caisse créditrice, compte d’attente non soldé (un compte soldé n’y figure pas)', () => {
    expect(t.pointsAttention.map((p) => [p.genre, p.compte.numero, p.compte.solde])).toEqual([
      ['caisse-creditrice', '571000', -30_000],
      ['attente-non-soldee', '471000', 12_000],
    ]);
  });

  it('une banque créditrice (découvert) n’est pas une alerte ; sans pièce, tout est à zéro', () => {
    const decouvert = composerTableauDeBord([compte('521000', [0, 10_000], [0, 0])]);
    expect(decouvert.pointsAttention).toEqual([]);
    expect(decouvert.tresorerie.total).toBe(-10_000);
    const vide = composerTableauDeBord([]);
    expect(vide.resultat).toEqual({ mois: 0, cumul: 0 });
    expect(vide.tresorerie).toEqual({ total: 0, comptes: [] });
  });

  it('début du mois, borné par le début de l’exercice', () => {
    expect(debutDuMois('2026-11-17', '2026-01-01')).toBe('2026-11-01');
    expect(debutDuMois('2026-03-20', '2026-03-15')).toBe('2026-03-15');
  });
});

import { ecrireTaux, lireTaux, montantTaxe, TAUX_MAX, tauxCompose, tauxPourLaBase } from './taux';

describe('taux de taxe en dix-millièmes de point (R1e-1)', () => {
  it('lit un pourcentage à virgule, à point ou suivi de %', () => {
    expect(lireTaux('19,25')).toBe(192_500);
    expect(lireTaux('19.25')).toBe(192_500);
    expect(lireTaux(' 19,25 % ')).toBe(192_500);
    expect(lireTaux('5,5')).toBe(55_000);
    expect(lireTaux('0')).toBe(0);
    expect(lireTaux('100')).toBe(TAUX_MAX);
    expect(lireTaux('1,2345')).toBe(12_345);
  });

  it('refuse plus de quatre décimales, un négatif, plus de 100 % et le texte', () => {
    for (const faux of ['1,23456', '-1', '100,0001', '101', '', 'dix', '19,25 %%', '1 000']) expect(lireTaux(faux)).toBeNull();
  });

  it('écrit un taux sans zéros inutiles, et pour la base à quatre décimales', () => {
    expect(ecrireTaux(192_500)).toBe('19,25');
    expect(ecrireTaux(TAUX_MAX)).toBe('100');
    expect(ecrireTaux(55_000)).toBe('5,5');
    expect(ecrireTaux(1)).toBe('0,0001');
    expect(tauxPourLaBase(192_500)).toBe('19.2500');
    expect(tauxPourLaBase(0)).toBe('0.0000');
    expect(() => ecrireTaux(TAUX_MAX + 1)).toThrow(RangeError);
    expect(() => tauxPourLaBase(1.5)).toThrow(RangeError);
  });

  it('compose un taux principal et des centimes additionnels, au dix-millième, moitié vers le haut', () => {
    expect(tauxCompose(175_000, 100_000)).toBe(192_500);
    expect(tauxCompose(55_000, 0)).toBe(55_000);
    // 1,2345 × 1,015 = 1,25301 75 → 1,2530
    expect(tauxCompose(12_345, 15_000)).toBe(12_530);
    // 0,0005 × 1,5 = 0,00075 → 0,0008 (moitié vers le haut)
    expect(tauxCompose(5, 500_000)).toBe(8);
  });

  it('calcule la taxe en francs entiers, arrondie à la moitié supérieure', () => {
    expect(montantTaxe(1000, 192_500)).toBe(193);
    expect(montantTaxe(100_000, 192_500)).toBe(19_250);
    expect(montantTaxe(2, 250_000)).toBe(1);
    expect(montantTaxe(1, 185_000)).toBe(0);
    expect(montantTaxe(9_999_999_999_999, 192_500)).toBe(1_925_000_000_000);
    expect(montantTaxe(0, 192_500)).toBe(0);
    expect(() => montantTaxe(-1, 192_500)).toThrow(RangeError);
    expect(() => montantTaxe(1.5, 192_500)).toThrow(RangeError);
    expect(() => montantTaxe(1, TAUX_MAX + 1)).toThrow(RangeError);
  });
});

/**
 * Taux de taxe (R1e-1, D118, D119). Un taux est un entier en dix-millièmes de point de pourcentage : 19,25 % = 192 500, 100 % =
 * 1 000 000. Aucun calcul en virgule flottante : la base garde `numeric(7, 4)`, le code garde des entiers, les montants sont des
 * francs entiers arrondis à la moitié supérieure (RG-TVA-01, RG-TVA-02).
 */

/** 100 %, en dix-millièmes de point. */
export const TAUX_MAX = 1_000_000;

const FORME = /^(\d{1,3})(?:[.,](\d{1,4}))?\s*%?$/;

/** Lit « 19,25 », « 19.25 » ou « 19,25 % » ; null si illisible, négatif, au-delà de 100 % ou à plus de quatre décimales. */
export function lireTaux(texte: string): number | null {
  const m = FORME.exec(texte.trim());
  if (!m) return null;
  const valeur = Number(m[1]) * 10_000 + Number((m[2] ?? '').padEnd(4, '0'));
  return valeur > TAUX_MAX ? null : valeur;
}

const controler = (taux: number) => {
  if (!Number.isInteger(taux) || taux < 0 || taux > TAUX_MAX) throw new RangeError(`Taux invalide : ${taux}`);
};

/** Écrit un taux pour un lecteur français, sans zéros inutiles : 192 500 → « 19,25 », 1 000 000 → « 100 ». */
export function ecrireTaux(taux: number): string {
  controler(taux);
  const entier = Math.floor(taux / 10_000);
  const decimales = String(taux % 10_000)
    .padStart(4, '0')
    .replace(/0+$/, '');
  return decimales ? `${entier},${decimales}` : String(entier);
}

/** Valeur `numeric(7, 4)` pour la base : 192 500 → « 19.2500 ». */
export function tauxPourLaBase(taux: number): string {
  controler(taux);
  return `${Math.floor(taux / 10_000)}.${String(taux % 10_000).padStart(4, '0')}`;
}

/** n / d arrondi à la moitié supérieure, pour des entiers positifs. */
const arrondi = (n: bigint, d: bigint): bigint => (2n * n + d) / (2n * d);

/**
 * Taux appliqué d'un taux décomposé : principal × (1 + additionnel / 100), au dix-millième, moitié vers le haut, comme
 * `round(taux_principal * (1 + taux_additionnel / 100), 4)` en base. 17,5 % avec 10 % de centimes additionnels → 19,25 %.
 */
export function tauxCompose(principal: number, additionnel: number): number {
  controler(principal);
  controler(additionnel);
  return Number(arrondi(BigInt(principal) * BigInt(TAUX_MAX + additionnel), BigInt(TAUX_MAX)));
}

/** Montant de la taxe en francs entiers, arrondi à la moitié supérieure : 1 000 F à 19,25 % → 193 F. */
export function montantTaxe(base: number, taux: number): number {
  if (!Number.isSafeInteger(base) || base < 0) throw new RangeError(`Base invalide : ${base}`);
  controler(taux);
  return Number(arrondi(BigInt(base) * BigInt(taux), BigInt(TAUX_MAX)));
}

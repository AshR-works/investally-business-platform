/**
 * Calculs dans les montants (R1f-1, D114) : « 250k », « 1,5m », « 250000*19,25% », « (1200+300)/2 ». Un analyseur à descente récursive
 * lit le texte caractère par caractère ; aucun code n'est jamais exécuté (pas d'`eval`, pas de `Function`). Le calcul est exact (fractions
 * en entiers longs), puis arrondi au franc, la moitié vers le haut, comme le calcul de la taxe.
 *
 * Grammaire : expression = terme { (+ | -) terme } ; terme = facteur { (* | / | ×) facteur } ;
 * facteur = [-] ( nombre [k | m] | « ( » expression « ) » ) [%].
 */

/** Longueur maximale d'un calcul saisi : au-delà, ce n'est plus un montant. */
export const LONGUEUR_MAX_CALCUL = 100;
/** Plus grand montant accepté : quatorze chiffres, comme la saisie simple et la base. */
export const MONTANT_MAX = 99_999_999_999_999;

export type ResultatCalcul = { ok: true; valeur: number } | { ok: false; erreur: string };

interface Fraction {
  n: bigint;
  d: bigint;
}

const fraction = (n: bigint, d: bigint = 1n): Fraction => (d < 0n ? { n: -n, d: -d } : { n, d });
const plus = (a: Fraction, b: Fraction): Fraction => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
const moins = (a: Fraction, b: Fraction): Fraction => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
const fois = (a: Fraction, b: Fraction): Fraction => fraction(a.n * b.n, a.d * b.d);

class ErreurCalcul extends Error {}

/** Un texte est un calcul s'il contient autre chose que des chiffres et des espaces. */
export const estUnCalcul = (texte: string): boolean => /[^\d\s  ]/.test(texte);

export function evaluerMontant(texte: string): ResultatCalcul {
  const source = texte
    .replace(/[\s  ]/g, '')
    .replace(/×/g, '*')
    .toLowerCase();
  if (source === '') return { ok: false, erreur: 'Montant vide.' };
  if (source.length > LONGUEUR_MAX_CALCUL) return { ok: false, erreur: `Calcul trop long (${LONGUEUR_MAX_CALCUL} caractères au plus).` };
  let i = 0;
  let profondeur = 0;

  const expression = (): Fraction => {
    let valeur = terme();
    while (source[i] === '+' || source[i] === '-') {
      const op = source[i++];
      const droite = terme();
      valeur = op === '+' ? plus(valeur, droite) : moins(valeur, droite);
    }
    return valeur;
  };

  const terme = (): Fraction => {
    let valeur = facteur();
    while (source[i] === '*' || source[i] === '/') {
      const op = source[i++];
      const droite = facteur();
      if (op === '*') valeur = fois(valeur, droite);
      else {
        if (droite.n === 0n) throw new ErreurCalcul('Division par zéro.');
        valeur = fraction(valeur.n * droite.d, valeur.d * droite.n);
      }
    }
    return valeur;
  };

  const facteur = (): Fraction => {
    if (source[i] === '-') {
      i++;
      const v = facteur();
      return fraction(-v.n, v.d);
    }
    let valeur: Fraction;
    if (source[i] === '(') {
      if (++profondeur > 10) throw new ErreurCalcul('Trop de parenthèses imbriquées.');
      i++;
      valeur = expression();
      if (source[i] !== ')') throw new ErreurCalcul('Parenthèse fermante manquante.');
      i++;
      profondeur--;
    } else valeur = nombre();
    if (source[i] === '%') {
      i++;
      valeur = fois(valeur, fraction(1n, 100n));
    }
    return valeur;
  };

  const nombre = (): Fraction => {
    const debut = i;
    while (/\d/.test(source[i] ?? '')) i++;
    let entier = source.slice(debut, i);
    let decimales = '';
    if (source[i] === ',' || source[i] === '.') {
      i++;
      const debutDecimales = i;
      while (/\d/.test(source[i] ?? '')) i++;
      decimales = source.slice(debutDecimales, i);
      if (!decimales) throw new ErreurCalcul('Chiffre attendu après la virgule.');
    }
    if (!entier && !decimales) throw new ErreurCalcul(i < source.length ? `Caractère inattendu : « ${source[i]} ».` : 'Calcul incomplet.');
    if (entier.length + decimales.length > 18) throw new ErreurCalcul('Nombre trop long.');
    entier ||= '0';
    let valeur = fraction(BigInt(entier + decimales), 10n ** BigInt(decimales.length));
    if (source[i] === 'k') {
      i++;
      valeur = fois(valeur, fraction(1_000n));
    } else if (source[i] === 'm') {
      i++;
      valeur = fois(valeur, fraction(1_000_000n));
    }
    return valeur;
  };

  try {
    const valeur = expression();
    if (i < source.length) throw new ErreurCalcul(source[i] === ')' ? 'Parenthèse ouvrante manquante.' : `Caractère inattendu : « ${source[i]} ».`);
    if (valeur.n < 0n) return { ok: false, erreur: 'Montant négatif : saisissez-le dans l’autre colonne.' };
    const arrondi = (2n * valeur.n + valeur.d) / (2n * valeur.d);
    if (arrondi > BigInt(MONTANT_MAX)) return { ok: false, erreur: 'Montant trop grand (quatorze chiffres au plus).' };
    return { ok: true, valeur: Number(arrondi) };
  } catch (error) {
    if (error instanceof ErreurCalcul) return { ok: false, erreur: error.message };
    throw error;
  }
}

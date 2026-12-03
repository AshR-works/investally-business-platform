/**
 * Dates « AAAA-MM-JJ » communes aux plateformes. Copie des fonctions de `apps/web/lib/receipts.ts` (métier CRM, non déplacé) :
 * les deux copies doivent rester identiques tant que `receipts` ne s'appuie pas sur celle-ci (dette du jet RH).
 */

/** Date du jour au format « AAAA-MM-JJ » (UTC, comme le serveur : une date « de demain » serait refusée). */
export const todayIso = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

/** Vrai pour une date « AAAA-MM-JJ » qui existe (le 31 février non). */
export function isRealDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return m !== null && new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)).toISOString().slice(0, 10) === text;
}

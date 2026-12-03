import { describe, expect, it } from 'vitest';
import { isRealDate as sharedIsRealDate, todayIso as sharedTodayIso } from '@investally/ui/lib/dates';
import { isRealDate, todayIso } from '../lib/receipts';

/** Jet RH : `packages/ui/lib/dates.ts` est une copie des dates de `lib/receipts.ts` ; les deux doivent rester identiques. */
describe('dates communes (packages/ui) et dates des décharges (CRM)', () => {
  it('même date du jour', () => {
    const now = new Date('2026-12-03T23:30:00Z');
    expect(sharedTodayIso(now)).toBe(todayIso(now));
  });
  it('même contrôle de date réelle', () => {
    for (const text of ['2026-02-28', '2026-02-29', '2024-02-29', '2026-13-01', '2026-1-1', '']) {
      expect(sharedIsRealDate(text)).toBe(isRealDate(text));
    }
  });
});

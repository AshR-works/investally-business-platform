import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  activityKey,
  formatRemaining,
  idleState,
  isRealGesture,
  KEEPALIVE_MS,
  needsKeepAlive,
  readStamp,
  refreshKey,
  shouldAnnounce,
  WARNING_MS,
} from '@investally/ui/lib/inactivity';

const H = 3_600_000;
const T0 = 1_800_000_000_000;

describe('inactivité (IW-3)', () => {
  it('active jusqu’à deux minutes de l’échéance, puis avertissement, puis expirée', () => {
    expect(idleState(T0 + 3 * H - WARNING_MS - 1, T0, 3 * H)).toEqual({ kind: 'active' });
    expect(idleState(T0 + 3 * H - WARNING_MS, T0, 3 * H)).toEqual({ kind: 'warning', remainingMs: WARNING_MS });
    expect(idleState(T0 + 3 * H - 1000, T0, 3 * H)).toEqual({ kind: 'warning', remainingMs: 1000 });
    expect(idleState(T0 + 3 * H, T0, 3 * H)).toEqual({ kind: 'expired' });
    // Horloge d'un autre onglet légèrement en avance : jamais d'inactivité négative.
    expect(idleState(T0 - 5000, T0, 3 * H)).toEqual({ kind: 'active' });
  });

  it('Finance : une heure', () => {
    expect(idleState(T0 + H - 1, T0, H).kind).toBe('warning');
    expect(idleState(T0 + H, T0, H).kind).toBe('expired');
  });

  it('entretien de la session : seulement après un geste, et au plus toutes les 10 minutes', () => {
    expect(needsKeepAlive(T0 + KEEPALIVE_MS, T0 + 1, T0)).toBe(true);
    expect(needsKeepAlive(T0 + KEEPALIVE_MS - 1, T0 + 1, T0)).toBe(false);
    // Aucun geste depuis le dernier rafraîchissement : la session doit pouvoir expirer.
    expect(needsKeepAlive(T0 + 2 * H, T0, T0)).toBe(false);
  });

  it('l’échéance du serveur reste postérieure à celle de l’écran (entretien au plus 10 min après le dernier geste)', () => {
    const lastRefresh = T0;
    const gesture = T0 + 9 * 60_000;
    // L'horloge passe toutes les 15 s : le premier passage après 10 min rafraîchit.
    let refreshAt = lastRefresh;
    for (let now = T0; now <= T0 + 3 * H; now += 15_000) if (needsKeepAlive(now, gesture, refreshAt)) refreshAt = now;
    expect(refreshAt).toBeGreaterThan(gesture);
    expect(refreshAt + 3 * H).toBeGreaterThanOrEqual(gesture + 3 * H);
  });

  it('compte à rebours lisible, jamais « 0 s » avant l’échéance', () => {
    expect(formatRemaining(120_000)).toBe('2 min 00 s');
    expect(formatRemaining(65_000)).toBe('1 min 05 s');
    expect(formatRemaining(42_000)).toBe('42 s');
    expect(formatRemaining(1)).toBe('1 s');
  });

  it('annonces vocales : à l’ouverture, puis à 60, 30 et 10 secondes seulement', () => {
    const marks: number[] = [];
    let previous: number | null = null;
    for (let s = 120; s >= 1; s -= 1) {
      if (shouldAnnounce(previous, s)) marks.push(s);
      previous = s;
    }
    expect(marks).toEqual([120, 60, 30, 10]);
  });

  it('clés propres à chaque plateforme ; horodatage illisible remplacé', () => {
    expect(activityKey('Investally RH')).not.toBe(activityKey('Investally Finance'));
    expect(refreshKey('Investally RH')).not.toBe(activityKey('Investally RH'));
    expect(readStamp('abc', 7)).toBe(7);
    expect(readStamp(null, 7)).toBe(7);
    expect(readStamp('-3', 7)).toBe(7);
    expect(readStamp('42', 7)).toBe(42);
  });
});

describe('réglage d’essai local', () => {
  it('raccourcit la durée sur 127.0.0.1 et localhost seulement, entre 3 et 180 minutes', async () => {
    const { effectiveLimitMs } = await import('@investally/ui/lib/inactivity');
    expect(effectiveLimitMs(3 * H, '127.0.0.1', '3')).toBe(3 * 60_000);
    expect(effectiveLimitMs(3 * H, 'localhost', '3')).toBe(3 * 60_000);
    expect(effectiveLimitMs(3 * H, 'rh.exemple.cm', '3')).toBe(3 * H);
    for (const raw of [null, '1', '2', '181', '2.5', 'abc', '-5']) expect(effectiveLimitMs(3 * H, '127.0.0.1', raw)).toBe(3 * H);
  });
  it('un mousemove artificiel (curseur immobile, contenu qui bouge) ne prolonge pas la session', () => {
    expect(isRealGesture({ type: 'mousemove', movementX: 0, movementY: 0 })).toBe(false);
    expect(isRealGesture({ type: 'mousemove' })).toBe(false);
    expect(isRealGesture({ type: 'mousemove', movementX: 3, movementY: 0 })).toBe(true);
    expect(isRealGesture({ type: 'mousemove', movementX: 0, movementY: -1 })).toBe(true);
    for (const type of ['keydown', 'pointerdown', 'wheel', 'touchstart', 'scroll']) expect(isRealGesture({ type })).toBe(true);
  });

  it('le garde filtre les faux gestes et ignore tout geste dès que l’avertissement est décidé (sans attendre le rendu)', () => {
    const guard = readFileSync(join(__dirname, '../../../packages/ui/components/inactivity-guard.tsx'), 'utf8');
    expect(guard).toMatch(/if \(!warning\.current && isRealGesture\(event as MouseEvent\)\) markActivity\(\);/);
    expect(guard).toMatch(/warning\.current = true;\s*setRemaining\(state\.remainingMs\);/);
    // Retour sur un onglet dont les minuteries ont été ralenties : l'échéance est réévaluée tout de suite.
    expect(guard).toMatch(/document\.addEventListener\('visibilitychange', onReturn\)/);
    expect(guard).toMatch(/window\.addEventListener\('focus', onReturn\)/);
  });
});

import { describe, expect, it } from 'vitest';
import { canEditCell, cellOf, inWindow, weekStart } from '../lib/presences';

// Mercredi 9 décembre 2026 ; les fenêtres reprennent celles du serveur (le serveur reste juge).
const today = '2026-12-09';
const board = (viewer: string | null, all = false, team = false) => ({ viewerEmployeeId: viewer, canDeclareForAll: all, canDeclareForTeam: team });
const row = (employeeId: string, leaveDays: string[] = []) => ({ employeeId, leaveDays });

describe('présences de l’application RH (RH-5b, D84)', () => {
  it('chacun saisit sa propre ligne, pas celle d’un autre', () => {
    expect(canEditCell(board('moi'), row('moi'), today, today)).toBe(true);
    expect(canEditCell(board('moi'), row('autre'), today, today)).toBe(false);
    expect(canEditCell(board(null), row('moi'), today, today)).toBe(false);
  });
  it('le manager d’équipe saisit pour les lignes de son tableau, dans la fenêtre de l’employé (7 jours en arrière, 30 en avant)', () => {
    const manager = board('chef', false, true);
    expect(canEditCell(manager, row('collaborateur'), today, today)).toBe(true);
    expect(canEditCell(manager, row('collaborateur'), '2026-12-02', today)).toBe(true);
    expect(canEditCell(manager, row('collaborateur'), '2026-12-01', today)).toBe(false);
    expect(canEditCell(manager, row('collaborateur'), '2027-01-08', today)).toBe(true);
    expect(canEditCell(manager, row('collaborateur'), '2027-01-09', today)).toBe(false);
  });
  it('la RH saisit pour tous avec la fenêtre large (90 jours)', () => {
    const hr = board('rh', true, false);
    expect(canEditCell(hr, row('autre'), '2026-10-01', today)).toBe(true);
    expect(inWindow('2026-09-09', today, true)).toBe(false);
  });
  it('jamais sur un jour d’absence validée, même pour la RH ou le manager', () => {
    expect(canEditCell(board('chef', false, true), row('collaborateur', [today]), today, today)).toBe(false);
    expect(canEditCell(board('rh', true), row('autre', [today]), today, today)).toBe(false);
  });
  it('un week-end au milieu d’une absence reste neutre ; la semaine commence le lundi', () => {
    expect(cellOf({ entries: [], leaveDays: ['2026-12-12'] }, '2026-12-12')).toEqual({ kind: 'none' });
    expect(cellOf({ entries: [], leaveDays: [today] }, today)).toEqual({ kind: 'leave' });
    expect(weekStart(today)).toBe('2026-12-07');
  });
});

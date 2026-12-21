import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHAMPS_IDENTITE,
  controlerExercice,
  controlerIdentite,
  DROIT_SOCIETES,
  ficheDe,
  type Habilitation,
  porteeLisible,
  rattachement,
  resumeCopie,
  type Societe,
} from '../lib/societes';

const societe = (champs: Partial<Societe> = {}): Societe => ({
  id: 's',
  raisonSociale: 'Investudy',
  sigle: null,
  formeJuridique: null,
  identifiantFiscal: null,
  rccm: null,
  activite: null,
  regimeFiscal: null,
  societeMereId: 'm',
  societeMere: 'Investally',
  devise: 'XAF',
  creeLe: '2026-12-20T00:00:00Z',
  ...champs,
});

describe('sociétés du groupe (G-b, D127)', () => {
  it('le droit est celui de la gestion des sociétés, et la fiche suit les longueurs de la base', () => {
    expect(DROIT_SOCIETES).toBe('finance.companies.manage');
    expect(CHAMPS_IDENTITE.map((c) => [c.cle, c.max])).toEqual([
      ['raisonSociale', 200],
      ['sigle', 20],
      ['formeJuridique', 60],
      ['identifiantFiscal', 40],
      ['rccm', 60],
      ['activite', 200],
      ['regimeFiscal', 60],
    ]);
  });

  it('fiche : vide, ou reprise d’une société (non renseigné = vide)', () => {
    expect(ficheDe().raisonSociale).toBe('');
    expect(ficheDe(societe({ sigle: 'IVS' }))).toMatchObject({ raisonSociale: 'Investudy', sigle: 'IVS', rccm: '' });
  });

  it('contrôle de la fiche avant l’envoi : raison sociale obligatoire, longueurs, espaces retirés', () => {
    expect(controlerIdentite({ ...ficheDe(), raisonSociale: '  ' })).toEqual({
      ok: false,
      erreurs: ['La raison sociale est obligatoire (2 caractères au moins).'],
    });
    expect(controlerIdentite({ ...ficheDe(), raisonSociale: 'Investudy', sigle: 'x'.repeat(21) })).toEqual({
      ok: false,
      erreurs: ['Sigle : 20 caractères au plus.'],
    });
    const r = controlerIdentite({ ...ficheDe(), raisonSociale: ' Investudy ', rccm: ' RC/DLA ' });
    expect(r.ok && r.corps).toMatchObject({ raisonSociale: 'Investudy', rccm: 'RC/DLA' });
  });

  it('premier exercice : deux dates ou aucune, la fin après le début', () => {
    expect(controlerExercice('', '')).toBeNull();
    expect(controlerExercice('2026-07-01', '')).toMatch(/les deux dates/);
    expect(controlerExercice('2026-07-01', '2026-06-30')).toMatch(/doit suivre/);
    expect(controlerExercice('2026-07-01', '2027-06-30')).toBeNull();
  });

  it('libellés : rattachement, portée, résumé de la copie', () => {
    expect(rattachement(societe())).toBe('Rattachée à Investally');
    expect(rattachement(societe({ societeMereId: null, societeMere: null }))).toBe('Tête de groupe');
    const h = { portee: 'GROUPE', raisonSociale: null } as Habilitation;
    expect(porteeLisible(h)).toBe('Tout le groupe');
    expect(porteeLisible({ ...h, portee: 'SOCIETE', raisonSociale: 'Investudy' })).toBe('Investudy');
    expect(resumeCopie({ comptes: 1, journaux: 1, codesTaxe: 1, versionsTaxe: 1, modeles: 0 })).toBe('1 compte, 1 journal et 1 code de taxe copiés');
    expect(resumeCopie({ comptes: 812, journaux: 6, codesTaxe: 9, versionsTaxe: 12, modeles: 0 })).toBe('812 comptes, 6 journaux et 9 codes de taxe copiés');
    expect(resumeCopie({ comptes: 812, journaux: 6, codesTaxe: 9, versionsTaxe: 12, modeles: 1 })).toBe(
      '812 comptes, 6 journaux, 9 codes de taxe et 1 modèle d’écriture copiés',
    );
    expect(resumeCopie({ comptes: 812, journaux: 6, codesTaxe: 9, versionsTaxe: 12, modeles: 4 })).toBe(
      '812 comptes, 6 journaux, 9 codes de taxe et 4 modèles d’écriture copiés',
    );
  });

  it('l’écran se ferme sans le droit, et demande confirmation avant un retrait', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/societes/page.tsx'), 'utf8');
    expect(source).toContain('can(profile, DROIT_SOCIETES)');
    expect(source).toContain('function RetraitDialog');
    expect(source).toContain('Le service des comptes ne répond pas');
  });
});

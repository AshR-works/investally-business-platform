import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Journal } from '../lib/ecritures';
import { corpsModele, formulaireDepuis, formulaireVide, type ModeleEcriture, resumeLignes, saisieDepuisModele } from '../lib/modeles';
import type { CodeTaxe } from '../lib/taxes';

const journal = (id: string, code: string, extra: Partial<Journal> = {}): Journal => ({
  id,
  code,
  libelle: code,
  type: 'OD',
  actif: true,
  contrepartie: null,
  ...extra,
});
const JOURNAUX = [journal('jan', 'AN', { type: 'A_NOUVEAUX' }), journal('jod', 'OD'), journal('jac', 'AC', { type: 'ACHATS' })];

const modele = (extra: Partial<ModeleEcriture> = {}): ModeleEcriture => ({
  id: 'm1',
  nom: 'Loyer',
  journal: { id: 'jac', code: 'AC', libelle: 'Achats' },
  libelle: 'Loyer du mois',
  actif: true,
  version: 1,
  lignes: [
    { rang: 1, compte: { id: 'c613', numero: '613000', libelle: 'Locations' }, libelle: 'Loyer', sens: 'D', montant: 500000, codeTaxe: null, base: null },
    {
      rang: 2,
      compte: { id: 'c445', numero: '445200', libelle: 'TVA' },
      libelle: null,
      sens: 'D',
      montant: null,
      codeTaxe: { id: 'tva', code: 'TVAD' },
      base: 500000,
    },
    { rang: 3, compte: { id: 'c401', numero: '401100', libelle: 'Fournisseurs' }, libelle: null, sens: 'C', montant: null, codeTaxe: null, base: null },
  ],
  ...extra,
});
const code = (taux: string | null) => ({ id: 'tva', code: 'TVAD', actif: true, tauxEnVigueur: taux }) as CodeTaxe;

describe('modèles d’écritures à l’écran (D130)', () => {
  it('formulaire : nouveau modèle sur le premier journal de saisie (pas les à-nouveaux), deux lignes ; aller-retour depuis un modèle', () => {
    expect(formulaireVide(JOURNAUX)).toMatchObject({ journalId: 'jod', lignes: [{ sens: 'D' }, { sens: 'C' }] });
    const f = formulaireDepuis(modele());
    expect(f.lignes.map((l) => [l.compteId, l.sens, l.montant, l.codeTaxeId, l.base])).toEqual([
      ['c613', 'D', '500000', '', ''],
      ['c445', 'D', '', 'tva', '500000'],
      ['c401', 'C', '', '', ''],
    ]);
    const r = corpsModele(f);
    expect(r.ok && r.corps.lignes).toEqual([
      { compteId: 'c613', libelle: 'Loyer', sens: 'D', montant: 500000, codeTaxeId: null, base: null },
      { compteId: 'c445', libelle: null, sens: 'D', montant: null, codeTaxeId: 'tva', base: 500000 },
      { compteId: 'c401', libelle: null, sens: 'C', montant: null, codeTaxeId: null, base: null },
    ]);
  });

  it('formulaire : erreurs repérées avant l’envoi (nom, compte, montant illisible ou nul, base manquante)', () => {
    const f = formulaireDepuis(modele());
    f.nom = ' ';
    f.lignes[0] = { ...f.lignes[0], montant: '12,5' };
    f.lignes[1] = { ...f.lignes[1], base: '' };
    f.lignes[2] = { ...f.lignes[2], compteId: '', montant: '0' };
    const r = corpsModele(f);
    expect(!r.ok && r.erreurs).toEqual([
      'Le nom du modèle est obligatoire.',
      'Ligne 1 : montant en francs entiers, plus grand que zéro, ou vide (à saisir).',
      'Ligne 2 : la ligne de taxe demande une base hors taxe en francs entiers.',
      'Ligne 3 : choisissez le compte.',
      'Ligne 3 : montant en francs entiers, plus grand que zéro, ou vide (à saisir).',
    ]);
  });

  it('résumé des lignes', () => {
    expect(resumeLignes(modele())).toBe('3 lignes, dont 1 à saisir et 1 de taxe');
    expect(resumeLignes(modele({ lignes: modele().lignes.slice(0, 1) }))).toBe('1 ligne');
  });

  it('pièce depuis un modèle : date du jour, montants fixes au bon côté, taxe calculée au taux du jour, montants à saisir vides', () => {
    const { saisie, remarques } = saisieDepuisModele(modele(), JOURNAUX, [code('19,25')], '2026-12-20');
    expect(saisie).toMatchObject({ journalId: 'jac', datePiece: '2026-12-20', libelle: 'Loyer du mois', referenceJustificatif: '', dateJustificatif: '' });
    expect(saisie.lignes).toEqual([
      { compteId: 'c613', libelle: 'Loyer', debit: '500000', credit: '' },
      { compteId: 'c445', libelle: '', debit: '96250', credit: '', taxe: { codeTaxeId: 'tva', base: 500000, code: 'TVAD', taux: '19,25' } },
      { compteId: 'c401', libelle: '', debit: '', credit: '' },
    ]);
    expect(remarques).toEqual(['1 montant à saisir ; « = » dans une case pose le solde.']);
  });

  it('pièce depuis un modèle : journal fermé remplacé et signalé ; taxe sans taux du jour laissée à saisir et signalée', () => {
    const { saisie, remarques } = saisieDepuisModele(
      modele(),
      JOURNAUX.filter((j) => j.id !== 'jac'),
      [code(null)],
      '2026-12-20',
    );
    expect(saisie.journalId).toBe('jod');
    expect(saisie.lignes[1]).toMatchObject({ debit: '', credit: '' });
    expect(remarques).toEqual([
      'Le journal AC du modèle n’est plus ouvert à la saisie : choisissez le journal.',
      'Ligne 2 : aucun taux du code TVAD n’est valable aujourd’hui ; saisissez le montant de la taxe.',
      '1 montant à saisir ; « = » dans une case pose le solde.',
    ]);
  });

  it('écrans : tenue réservée au droit de tenue ; « Depuis un modèle » pour qui saisit, et seulement s’il y a des modèles', () => {
    const lire = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
    const tenue = lire('app/(app)/modeles/page.tsx');
    expect(tenue).toContain('const peutTenir = can(profile, DROIT_TENIR_MODELES);');
    expect(tenue).toContain('if (!peutTenir)');
    const ecritures = lire('app/(app)/ecritures/page.tsx');
    expect(ecritures).toContain('{peutSaisir && journauxDeSaisie(journaux).length > 0 && modeles.length > 0 && (');
    expect(ecritures).toContain('if (!dossierId || !peutSaisir) return;');
  });
});

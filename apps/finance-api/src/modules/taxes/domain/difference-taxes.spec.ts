import { CodeExistant, differenceTaxes } from './difference-taxes';
import type { CodeLu, VersionLue } from './taxes-csv';

const COMPTES = new Map([
  ['443100', 'c-4431'],
  ['445400', 'c-4454'],
  ['447200', 'c-4472'],
]);
const version = (v: Partial<VersionLue>): VersionLue => ({
  ligne: 2,
  taux: 192_500,
  tauxPrincipal: null,
  tauxAdditionnel: null,
  valableDu: '2026-01-01',
  valableAu: null,
  ...v,
});
const lu = (c: Partial<CodeLu>): CodeLu => ({
  ligne: 2,
  code: 'TVAC',
  libelle: 'TVA collectée',
  sens: 'VENTE',
  compteTaxe: '443100',
  compteMiroir: null,
  compteAttente: null,
  exigibilite: null,
  prixTtc: false,
  rubrique: null,
  actif: true,
  versions: [version({})],
  ...c,
});
const existant = (c: Partial<CodeExistant>): CodeExistant => ({
  id: 'k-tvac',
  code: 'TVAC',
  libelle: 'TVA collectée',
  sens: 'VENTE',
  compteTaxeId: 'c-4431',
  compteMiroirId: null,
  compteAttenteId: null,
  exigibilite: null,
  prixTtc: false,
  rubrique: null,
  actif: true,
  versions: [{ id: 'v-2026', taux: 192_500, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2026-01-01', valableAu: null }],
  ...c,
});

describe('différence entre le classeur des taxes et la base (R1e-1)', () => {
  it('crée un code nouveau avec ses versions, comptes résolus', () => {
    const d = differenceTaxes([], [lu({ compteAttente: '445400' })], COMPTES);
    expect(d.refus).toEqual([]);
    expect(d.aCreer).toEqual([
      {
        donnees: expect.objectContaining({ code: 'TVAC', compteTaxeId: 'c-4431', compteAttenteId: 'c-4454', compteMiroirId: null }),
        versions: [version({})],
      },
    ]);
  });

  it('ne change rien à un code identique, et compte les codes absents du fichier sans les toucher', () => {
    const d = differenceTaxes([existant({}), existant({ id: 'k-air', code: 'AIR', compteTaxeId: 'c-4472' })], [lu({})], COMPTES);
    expect(d).toMatchObject({ aCreer: [], aModifier: [], versionsACreer: [], versionsAModifier: [], inchanges: 1, absents: ['AIR'], refus: [] });
  });

  it('met à jour les caractéristiques, ajoute une version et corrige une version repérée par sa date de début', () => {
    const d = differenceTaxes(
      [existant({ versions: [{ id: 'v-2025', taux: 185_000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2025-01-01', valableAu: null }] })],
      [lu({ libelle: 'TVA', versions: [version({ taux: 185_000, valableDu: '2025-01-01', valableAu: '2025-12-31' }), version({ ligne: 3 })] })],
      COMPTES,
    );
    expect(d.refus).toEqual([]);
    expect(d.aModifier).toEqual([{ id: 'k-tvac', donnees: expect.objectContaining({ libelle: 'TVA' }) }]);
    expect(d.versionsAModifier).toEqual([{ id: 'v-2025', version: expect.objectContaining({ valableAu: '2025-12-31' }) }]);
    expect(d.versionsACreer).toEqual([{ codeTaxeId: 'k-tvac', version: version({ ligne: 3 }) }]);
    expect(d.inchanges).toBe(0);
  });

  it('garde une version enregistrée absente du fichier, sauf si elle recouvre une version du fichier', () => {
    const ancienne = { id: 'v-2024', taux: 180_000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2024-01-01', valableAu: '2024-12-31' };
    expect(differenceTaxes([existant({ versions: [ancienne, ...existant({}).versions] })], [lu({})], COMPTES)).toMatchObject({ inchanges: 1, refus: [] });
    const ouverte = { ...ancienne, valableAu: null };
    expect(differenceTaxes([existant({ versions: [ouverte] })], [lu({})], COMPTES).refus).toEqual([
      'Ligne 2 : la version du code TVAC recouvre la version enregistrée du 2024-01-01, absente du fichier (une version ne se supprime pas : reprenez-la dans le fichier)',
    ]);
  });

  it('refuse un compte absent du plan du dossier', () => {
    expect(differenceTaxes([], [lu({ compteTaxe: '443999', compteMiroir: '448000', sens: 'POUR_COMPTE' })], COMPTES).refus).toEqual([
      'Ligne 2 : le compte de taxe 443999 du code TVAC n’existe pas dans le plan du dossier',
      'Ligne 2 : le compte miroir 448000 du code TVAC n’existe pas dans le plan du dossier',
    ]);
  });
});

describe('version appliquée par des pièces validées (R1e-2a, RG-TVA-06)', () => {
  const v2025 = { id: 'v-2025', taux: 185_000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2025-01-01', valableAu: null };
  const base = (derniereUtilisation: string | null) => [existant({ versions: [{ ...v2025, derniereUtilisation }] })];
  const fichier = (v: Partial<VersionLue>) => [lu({ versions: [version({ taux: 185_000, valableDu: '2025-01-01', ...v })] })];

  it('une version jamais utilisée se corrige', () => {
    const d = differenceTaxes(base(null), fichier({ taux: 190_000 }), COMPTES);
    expect(d.refus).toEqual([]);
    expect(d.versionsAModifier).toEqual([{ id: 'v-2025', version: expect.objectContaining({ taux: 190_000 }) }]);
  });

  it('utilisée : le taux ne se corrige plus', () => {
    expect(differenceTaxes(base('2025-12-31'), fichier({ taux: 190_000 }), COMPTES).refus).toEqual([
      'Ligne 2 : la version du code TVAC du 2025-01-01 est appliquée par des pièces validées (jusqu’au 31/12/2025) : son taux ne se corrige plus ; ajoutez une nouvelle version datée',
    ]);
  });

  it('utilisée : la fin se pose au 31/12 ou à la date de la dernière pièce, pas la veille', () => {
    expect(differenceTaxes(base('2025-11-15'), fichier({ valableAu: '2025-12-31' }), COMPTES).refus).toEqual([]);
    const meme = differenceTaxes(base('2025-11-15'), fichier({ valableAu: '2025-11-15' }), COMPTES);
    expect(meme.refus).toEqual([]);
    expect(meme.versionsAModifier).toHaveLength(1);
    expect(differenceTaxes(base('2025-11-15'), fichier({ valableAu: '2025-11-14' }), COMPTES).refus).toEqual([
      'Ligne 2 : la version du code TVAC du 2025-01-01 est appliquée par une pièce validée du 15/11/2025 : sa fin de validité ne peut pas la précéder',
    ]);
  });
});

import {
  anomalies,
  apresModification,
  auteurs,
  controlerContrepassation,
  controlerSaisie,
  controlerSuppression,
  controlerValidation,
  type CodeTaxeContexte,
  type ContexteSaisie,
  estDate,
  lignesInversees,
  LIGNES_MAX,
  memesLignes,
  MONTANT_MAX,
  numeroAffiche,
  type SaisiePiece,
  TOLERANCE_TAXE_DEFAUT,
  totaux,
  versionValable,
} from './piece';

const comptes = new Map([
  ['c-605', { id: 'c-605', numero: '605000', actif: true, collectif: false }],
  ['c-521', { id: 'c-521', numero: '521000', actif: true, collectif: false }],
  ['c-old', { id: 'c-old', numero: '609000', actif: false, collectif: false }],
  ['c-411', { id: 'c-411', numero: '411000', actif: true, collectif: true }],
  ['c-4431', { id: 'c-4431', numero: '443100', actif: true, collectif: false }],
]);
const TVAC: CodeTaxeContexte = {
  id: 't-tvac',
  code: 'TVAC',
  actif: true,
  comptes: ['c-4431'],
  versions: [
    { id: 'v25', valableDu: '2025-01-01', valableAu: '2025-12-31' },
    { id: 'v26', valableDu: '2026-01-01', valableAu: null },
  ],
};
const ANC: CodeTaxeContexte = {
  id: 't-anc',
  code: 'ANC',
  actif: false,
  comptes: ['c-4431'],
  versions: [{ id: 'va', valableDu: '2020-01-01', valableAu: null }],
};
const contexte = (surcharge: Partial<ContexteSaisie> = {}): ContexteSaisie => ({
  journal: { id: 'j', code: 'BQ1', type: 'BANQUE', actif: true, compteContrepartieId: 'c-521' },
  exercices: [
    { id: 'e25', debut: '2025-01-01', fin: '2025-12-31', statut: 'CLOS' },
    { id: 'e26', debut: '2026-01-01', fin: '2026-12-31', statut: 'OUVERT' },
  ],
  comptes,
  codesTaxe: new Map([
    [TVAC.id, TVAC],
    [ANC.id, ANC],
  ]),
  ...surcharge,
});
const saisie = (surcharge: Partial<SaisiePiece> = {}): SaisiePiece => ({
  journalId: 'j',
  datePiece: '2026-11-03',
  libelle: 'Achat de fournitures',
  lignes: [
    { compteId: 'c-605', debit: 250000, credit: 0 },
    { compteId: 'c-521', debit: 0, credit: 250000 },
  ],
  ...surcharge,
});
const erreurs = (s: SaisiePiece, c = contexte()) => {
  const d = controlerSaisie(s, c);
  return d.ok ? [] : d.erreurs;
};

describe('brouillon : règles de saisie (R1c-1)', () => {
  it('accepte une pièce complète et trouve son exercice par la date', () => {
    expect(controlerSaisie(saisie(), contexte())).toEqual({ ok: true, exerciceId: 'e26', versions: [null, null] });
  });

  it('un brouillon déséquilibré s’enregistre (l’équilibre est exigé à la validation)', () => {
    expect(controlerSaisie(saisie({ lignes: [{ compteId: 'c-605', debit: 1, credit: 0 }] }), contexte()).ok).toBe(true);
  });

  it('libellé, date, exercice', () => {
    expect(erreurs(saisie({ libelle: '   ' }))).toContain('Le libellé de la pièce est obligatoire.');
    expect(erreurs(saisie({ libelle: 'x'.repeat(301) }))[0]).toMatch(/dépasse 300/);
    expect(erreurs(saisie({ datePiece: '2026-02-30' }))[0]).toMatch(/Date de la pièce invalide/);
    expect(erreurs(saisie({ datePiece: '2025-06-30' }))).toEqual(['L’exercice de cette date est clos.']);
    expect(erreurs(saisie({ datePiece: '2027-01-01' }))).toEqual(['Aucun exercice du dossier ne couvre cette date.']);
    expect(erreurs(saisie({ dateJustificatif: '2026-13-01' }))).toEqual(['Date du justificatif invalide (AAAA-MM-JJ).']);
    expect(erreurs(saisie({ referenceJustificatif: 'r'.repeat(101) }))[0]).toMatch(/dépasse 100/);
  });

  it('journal absent, inactif ou des à-nouveaux', () => {
    expect(erreurs(saisie(), contexte({ journal: null }))).toEqual(['Journal introuvable dans ce dossier.']);
    expect(erreurs(saisie(), contexte({ journal: { id: 'j', code: 'OD', type: 'OD', actif: false, compteContrepartieId: null } }))).toEqual([
      'Le journal OD est inactif.',
    ]);
    expect(erreurs(saisie(), contexte({ journal: { id: 'j', code: 'AN', type: 'A_NOUVEAUX', actif: true, compteContrepartieId: null } }))[0]).toMatch(
      /à-nouveaux/,
    );
  });

  it('lignes : compte du dossier, actif, non collectif ; débit ou crédit, entiers positifs bornés', () => {
    const une = (l: Partial<SaisiePiece['lignes'][number]>) => erreurs(saisie({ lignes: [{ compteId: 'c-605', debit: 10, credit: 0, ...l }] }));
    expect(une({ compteId: 'autre' })).toEqual(['Ligne 1 : compte introuvable dans ce dossier.']);
    expect(une({ compteId: 'c-old' })).toEqual(['Ligne 1 : le compte 609000 est inactif.']);
    expect(une({ compteId: 'c-411' })[0]).toMatch(/collectif/);
    expect(une({ debit: 10, credit: 10 })[0]).toMatch(/pas les deux/);
    expect(une({ debit: 0, credit: 0 })[0]).toMatch(/pas aucun/);
    expect(une({ debit: -5 })[0]).toMatch(/montant invalide/);
    expect(une({ debit: 10.5 })[0]).toMatch(/montant invalide/);
    expect(une({ debit: MONTANT_MAX + 1 })[0]).toMatch(/montant invalide/);
    expect(une({ debit: MONTANT_MAX })).toEqual([]);
    expect(une({ libelle: 'l'.repeat(301) })[0]).toMatch(/libellé trop long/);
    expect(erreurs(saisie({ lignes: [] }))).toEqual(['La pièce doit avoir au moins une ligne.']);
    const trop = Array.from({ length: LIGNES_MAX + 1 }, () => ({ compteId: 'c-605', debit: 1, credit: 0 }));
    expect(erreurs(saisie({ lignes: trop }))).toEqual([`La pièce dépasse ${LIGNES_MAX} lignes.`]);
  });
});

describe('anomalies avant la validation, totaux, numéro affiché', () => {
  it('signale moins de deux lignes, le déséquilibre et la contrepartie absente du journal de trésorerie', () => {
    expect(
      anomalies(
        saisie().lignes.map((l) => ({ ...l, taxe: null })),
        { compteContrepartieId: 'c-521' },
      ),
    ).toEqual([]);
    expect(anomalies([{ compteId: 'c-605', debit: 5, credit: 0 }], { compteContrepartieId: null })).toEqual([
      'Au moins deux lignes sont nécessaires.',
      'Pièce déséquilibrée : débit 5, crédit 0.',
    ]);
    expect(
      anomalies(
        [
          { compteId: 'c-605', debit: 5, credit: 0 },
          { compteId: 'c-605', debit: 0, credit: 5 },
        ],
        { compteContrepartieId: 'c-521', contrepartieNumero: '521000' },
      ),
    ).toEqual(['Aucune ligne sur le compte de contrepartie du journal (521000).']);
  });

  it('totaux et écart', () => {
    expect(totaux(saisie().lignes)).toEqual({ debit: 250000, credit: 250000, ecart: 0 });
  });

  it('numéro D111 : AC-2026-000001 ; pas de numéro pour un brouillon', () => {
    expect(numeroAffiche('AC', '2026-01-01', 1)).toBe('AC-2026-000001');
    expect(numeroAffiche('BQ1', '2026-07-01', 123456)).toBe('BQ1-2026-123456');
    expect(numeroAffiche('AC', '2026-01-01', null)).toBeNull();
    expect(estDate('2026-02-29')).toBe(false);
  });
});

describe('validation et contrepassation (R1c-2)', () => {
  const brouillon = { statut: 'BROUILLON' as const, creePar: 'a', modifieePar: ['b'], anomalies: [] as string[] };

  it('personne ne valide ce qu’il a saisi ou modifié ; anomalies bloquantes ; pièce déjà validée', () => {
    expect(controlerValidation(brouillon, 'c')).toEqual([]);
    expect(controlerValidation(brouillon, 'a')[0]).toContain('Vous avez saisi ou modifié');
    expect(controlerValidation(brouillon, 'b')[0]).toContain('Vous avez saisi ou modifié');
    expect(controlerValidation({ ...brouillon, anomalies: ['Pièce déséquilibrée.'] }, 'c')).toEqual(['Pièce non validable : Pièce déséquilibrée.']);
    expect(controlerValidation({ ...brouillon, statut: 'VALIDEE' }, 'c')).toEqual(['Pièce déjà validée.']);
  });

  it('pièce corrigée (D128) : validée après la contrepassation de l’origine ; contrepassation supprimée après la pièce corrigée', () => {
    const corrigee = { ...brouillon, pieceCorrigee: { numero: 'BQ1-2026-000001', contrepassationValidee: false } };
    expect(controlerValidation(corrigee, 'c')).toEqual([
      'Validez d’abord la contrepassation de la pièce BQ1-2026-000001 : sinon l’opération compterait deux fois.',
    ]);
    expect(controlerValidation({ ...corrigee, pieceCorrigee: { numero: 'BQ1-2026-000001', contrepassationValidee: true } }, 'c')).toEqual([]);
    expect(controlerSuppression({ correctionEnAttente: { id: 'x' } })[0]).toContain('supprimez d’abord la pièce corrigée');
    expect(controlerSuppression({ correctionEnAttente: null })).toEqual([]);
    expect(controlerSuppression({})).toEqual([]);
  });

  it('auteurs : l’auteur d’une modification s’ajoute une fois, jamais le créateur', () => {
    expect(apresModification(brouillon, 'c')).toEqual(['b', 'c']);
    expect(apresModification(brouillon, 'b')).toEqual(['b']);
    expect(apresModification(brouillon, 'a')).toEqual(['b']);
    expect(auteurs(brouillon)).toEqual(['a', 'b']);
  });

  it('contrepassation : lignes inversées, une seule, pièce validée seulement', () => {
    expect(
      lignesInversees([
        { compteId: 'x', libelle: 'l', debit: 5, credit: 0 },
        { compteId: 'y', debit: 0, credit: 5 },
      ]),
    ).toEqual([
      { compteId: 'x', libelle: 'l', debit: 0, credit: 5, taxe: null },
      { compteId: 'y', libelle: null, debit: 5, credit: 0, taxe: null },
    ]);
    expect(memesLignes([{ compteId: 'x', debit: 5, credit: 0 }], [{ compteId: 'x', debit: 5, credit: 0 }])).toBe(true);
    expect(memesLignes([{ compteId: 'x', debit: 5, credit: 0 }], [{ compteId: 'x', debit: 0, credit: 5 }])).toBe(false);
    expect(controlerContrepassation({ statut: 'VALIDEE', contrepassation: null })).toEqual([]);
    expect(controlerContrepassation({ statut: 'BROUILLON', contrepassation: null })[0]).toContain('Seule une pièce validée');
    expect(controlerContrepassation({ statut: 'VALIDEE', contrepassation: { numero: 'OD-2026-000002' } })).toEqual([
      'Pièce déjà contrepassée (OD-2026-000002).',
    ]);
    expect(controlerContrepassation({ statut: 'VALIDEE', contrepassation: { numero: null } })[0]).toContain('brouillon de contrepassation existe déjà');
  });
});

describe('taxe portée par les lignes (R1e-2a, D120)', () => {
  const vente = (datePiece: string, taxe: SaisiePiece['lignes'][number]['taxe'], compteId = 'c-4431') =>
    saisie({
      datePiece,
      lignes: [
        { compteId: 'c-521', debit: 119250, credit: 0 },
        { compteId: 'c-605', debit: 0, credit: 100000 },
        { compteId, debit: 0, credit: 19250, taxe },
      ],
    });
  const exercice25 = contexte({
    exercices: [
      { id: 'e25', debut: '2025-01-01', fin: '2025-12-31', statut: 'OUVERT' },
      { id: 'e26', debut: '2026-01-01', fin: '2026-12-31', statut: 'OUVERT' },
    ],
  });

  it('version selon la date de la pièce, bornes comprises', () => {
    expect(versionValable(TVAC.versions, '2025-12-31')?.id).toBe('v25');
    expect(versionValable(TVAC.versions, '2026-01-01')?.id).toBe('v26');
    expect(versionValable(TVAC.versions, '2024-12-31')).toBeUndefined();
    expect(controlerSaisie(vente('2026-01-01', { codeTaxeId: 't-tvac', base: 100000 }), exercice25)).toEqual({
      ok: true,
      exerciceId: 'e26',
      versions: [null, null, 'v26'],
    });
    expect(controlerSaisie(vente('2025-12-31', { codeTaxeId: 't-tvac', base: 100000 }), exercice25)).toMatchObject({ ok: true, versions: [null, null, 'v25'] });
  });

  it('refus : base, code d’un autre dossier, compte hors du code, code inactif, aucun taux à la date', () => {
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 't-tvac', base: 0 }))).toEqual([
      'Ligne 3 : base de taxe invalide (francs entiers, strictement positifs).',
    ]);
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 't-tvac', base: 12.5 }))[0]).toMatch(/base de taxe invalide/);
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 'ailleurs', base: 100000 }))).toEqual(['Ligne 3 : code de taxe introuvable dans ce dossier.']);
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 't-tvac', base: 100000 }, 'c-605'))).toEqual([
      'Ligne 3 : le compte 605000 n’est ni le compte de taxe, ni le compte miroir, ni le compte d’attente du code TVAC.',
    ]);
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 't-anc', base: 100000 }))).toEqual(['Ligne 3 : le code de taxe ANC est inactif.']);
    const sansVersion = contexte({ codesTaxe: new Map([[TVAC.id, { ...TVAC, versions: [TVAC.versions[0]] }]]) });
    expect(erreurs(vente('2026-03-01', { codeTaxeId: 't-tvac', base: 100000 }), sansVersion)).toEqual([
      'Ligne 3 : aucun taux du code TVAC n’est valable le 01/03/2026.',
    ]);
  });

  it('contrepassation : la version d’origine est gardée, sans contrôle d’activité ni de date, si elle appartient au code', () => {
    const s = vente('2026-01-15', { codeTaxeId: 't-tvac', base: 100000 });
    expect(controlerSaisie(s, contexte(), [null, null, 'v25'])).toMatchObject({ ok: true, versions: [null, null, 'v25'] });
    const inactif = vente('2026-01-15', { codeTaxeId: 't-anc', base: 100000 });
    expect(controlerSaisie(inactif, contexte(), [null, null, 'va'])).toMatchObject({ ok: true, versions: [null, null, 'va'] });
    expect(erreurs(s, contexte()).length).toBe(0);
    const d = controlerSaisie(s, contexte(), [null, null, 'va']);
    expect(d).toEqual({ ok: false, erreurs: ['Ligne 3 : la version de taxe d’origine n’appartient pas au code TVAC.'] });
  });

  it('anomalie au-delà d’un franc d’écart : 19 249, 19 250 et 19 251 passent, 19 252 non', () => {
    expect(TOLERANCE_TAXE_DEFAUT).toBe(1);
    const lignes = (montant: number) => [
      { compteId: 'c-521', debit: 100000 + montant, credit: 0 },
      { compteId: 'c-605', debit: 0, credit: 100000 },
      { compteId: 'c-4431', debit: 0, credit: montant, taxe: { code: 'TVAC', base: 100000, montantAttendu: 19250 } },
    ];
    for (const m of [19249, 19250, 19251]) expect([m, anomalies(lignes(m), { compteContrepartieId: null })]).toEqual([m, []]);
    expect(anomalies(lignes(19252), { compteContrepartieId: null })).toEqual([
      'Ligne 3 : taxe TVAC de 19252 F pour une base de 100000 F, 19250 F attendus (1 F d’écart au plus).',
    ]);
  });

  it('tolérance du dossier (D122) : 0 F refuse le moindre écart, 3 F admet 19 253', () => {
    const lignes = (montant: number) => [
      { compteId: 'c-521', debit: 100000 + montant, credit: 0 },
      { compteId: 'c-605', debit: 0, credit: 100000 },
      { compteId: 'c-4431', debit: 0, credit: montant, taxe: { code: 'TVAC', base: 100000, montantAttendu: 19250 } },
    ];
    expect(anomalies(lignes(19250), { compteContrepartieId: null }, 0)).toEqual([]);
    expect(anomalies(lignes(19251), { compteContrepartieId: null }, 0)).toEqual([
      'Ligne 3 : taxe TVAC de 19251 F pour une base de 100000 F, 19250 F attendus (aucun écart admis).',
    ]);
    expect(anomalies(lignes(19253), { compteContrepartieId: null }, 3)).toEqual([]);
    expect(anomalies(lignes(19254), { compteContrepartieId: null }, 3)).toEqual([
      'Ligne 3 : taxe TVAC de 19254 F pour une base de 100000 F, 19250 F attendus (3 F d’écart au plus).',
    ]);
  });

  it('contrepassation : la taxe et sa base sont gardées et comparées', () => {
    const avecTaxe = { compteId: 'c-4431', debit: 0, credit: 19250, taxe: { codeTaxeId: 't-tvac', base: 100000 } };
    expect(lignesInversees([avecTaxe])).toEqual([{ compteId: 'c-4431', libelle: null, debit: 19250, credit: 0, taxe: { codeTaxeId: 't-tvac', base: 100000 } }]);
    expect(memesLignes([avecTaxe], [avecTaxe])).toBe(true);
    expect(memesLignes([avecTaxe], [{ ...avecTaxe, taxe: { codeTaxeId: 't-tvac', base: 99999 } }])).toBe(false);
    expect(memesLignes([avecTaxe], [{ ...avecTaxe, taxe: null }])).toBe(false);
    expect(memesLignes([{ ...avecTaxe, taxe: null }], [{ ...avecTaxe, taxe: undefined }])).toBe(true);
  });
});

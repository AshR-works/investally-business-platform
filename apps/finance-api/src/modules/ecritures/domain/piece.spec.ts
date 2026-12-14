import {
  anomalies,
  apresModification,
  auteurs,
  controlerContrepassation,
  controlerSaisie,
  controlerValidation,
  type ContexteSaisie,
  estDate,
  lignesInversees,
  LIGNES_MAX,
  memesLignes,
  MONTANT_MAX,
  numeroAffiche,
  type SaisiePiece,
  totaux,
} from './piece';

const comptes = new Map([
  ['c-605', { id: 'c-605', numero: '605000', actif: true, collectif: false }],
  ['c-521', { id: 'c-521', numero: '521000', actif: true, collectif: false }],
  ['c-old', { id: 'c-old', numero: '609000', actif: false, collectif: false }],
  ['c-411', { id: 'c-411', numero: '411000', actif: true, collectif: true }],
]);
const contexte = (surcharge: Partial<ContexteSaisie> = {}): ContexteSaisie => ({
  journal: { id: 'j', code: 'BQ1', type: 'BANQUE', actif: true, compteContrepartieId: 'c-521' },
  exercices: [
    { id: 'e25', debut: '2025-01-01', fin: '2025-12-31', statut: 'CLOS' },
    { id: 'e26', debut: '2026-01-01', fin: '2026-12-31', statut: 'OUVERT' },
  ],
  comptes,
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
    expect(controlerSaisie(saisie(), contexte())).toEqual({ ok: true, exerciceId: 'e26' });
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
    expect(anomalies(saisie().lignes, { compteContrepartieId: 'c-521' })).toEqual([]);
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
      { compteId: 'x', libelle: 'l', debit: 0, credit: 5 },
      { compteId: 'y', libelle: null, debit: 5, credit: 0 },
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

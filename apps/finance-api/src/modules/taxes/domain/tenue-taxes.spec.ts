import type { CodeExistant } from './difference-taxes';
import { controlerEtat, controlerNouveauCode, controlerNouvelleVersion, controlerTolerance, type SaisieCode, veille } from './tenue-taxes';

const ouverts = new Map([
  ['443100', 'c-4431'],
  ['443200', 'c-4432'],
  ['445400', 'c-4454'],
  ['447200', 'c-4472'],
  ['471000', 'c-4710'],
]);

const saisie = (champs: Partial<SaisieCode> = {}): SaisieCode => ({
  code: 'tvac',
  libelle: 'TVA collectée',
  sens: 'VENTE',
  compteTaxe: '443100',
  compteAttente: '471000',
  exigibilite: 'LIVRAISON',
  rubrique: 'R01',
  prixTtc: false,
  taux: '19,25',
  valableDu: '2026-01-01',
  ...champs,
});

describe('tenue des codes de taxe (R1e-3, D121)', () => {
  it('crée un code complet : code en majuscules, actif, première version en dix-millièmes', () => {
    expect(controlerNouveauCode(saisie(), [], ouverts)).toEqual({
      ok: true,
      code: {
        code: 'TVAC',
        libelle: 'TVA collectée',
        sens: 'VENTE',
        compteTaxe: '443100',
        compteMiroir: null,
        compteAttente: '471000',
        exigibilite: 'LIVRAISON',
        prixTtc: false,
        rubrique: 'R01',
        actif: true,
      },
      version: { ligne: 0, taux: 192500, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2026-01-01', valableAu: null },
    });
  });

  it('taux décomposé : 17,5 % et 10 % de centimes donnent 19,25 % ; un taux discordant est refusé', () => {
    const r = controlerNouveauCode(saisie({ taux: null, tauxPrincipal: '17,5', tauxAdditionnel: '10' }), [], ouverts);
    expect(r.ok && r.version).toEqual({ ligne: 0, taux: 192500, tauxPrincipal: 175000, tauxAdditionnel: 100000, valableDu: '2026-01-01', valableAu: null });
    expect(controlerNouveauCode(saisie({ taux: '19,5', tauxPrincipal: '17,5', tauxAdditionnel: '10' }), [], ouverts)).toEqual({
      ok: false,
      erreurs: ['Le taux appliqué vaut 19,25 % avec ce taux principal et ces centimes additionnels.'],
    });
    expect(controlerNouveauCode(saisie({ taux: null, tauxPrincipal: '17,5', tauxAdditionnel: '' }), [], ouverts)).toEqual({
      ok: false,
      erreurs: ['Taux principal et centimes additionnels : deux pourcentages de 0 à 100, quatre décimales au plus.'],
    });
  });

  it.each<[string, Partial<SaisieCode>, string]>([
    ['code invalide', { code: 'TVA C' }, 'Le code compte de 1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ ».'],
    ['libellé vide', { libelle: '  ' }, 'Le libellé est obligatoire.'],
    ['libellé trop long', { libelle: 'x'.repeat(201) }, 'Le libellé compte 200 caractères au plus.'],
    ['sens inconnu', { sens: 'AUTRE' }, 'Sens attendu : VENTE, ACHAT, POUR_COMPTE ou RETENUE.'],
    ['exigibilité inconnue', { exigibilite: 'JAMAIS' }, 'Exigibilité attendue : LIVRAISON, ENCAISSEMENT ou DEDOUANEMENT.'],
    ['rubrique trop longue', { rubrique: 'r'.repeat(31) }, 'La rubrique de déclaration compte 30 caractères au plus.'],
    ['compte de taxe absent', { compteTaxe: '' }, 'Le compte de taxe est obligatoire.'],
    ['compte fermé ou collectif', { compteTaxe: '411000' }, 'Le compte de taxe 411000 n’est pas un compte du plan ouvert à la saisie (actif, non collectif).'],
    ['miroir fermé', { compteMiroir: '448000' }, 'Le compte miroir 448000 n’est pas un compte du plan ouvert à la saisie (actif, non collectif).'],
    ['pour compte sans miroir', { sens: 'POUR_COMPTE' }, 'Une taxe « pour compte » a un compte miroir.'],
    ['attente égale au compte de taxe', { compteAttente: '443100' }, 'Le compte d’attente est distinct du compte de taxe.'],
    ['taux absent', { taux: '' }, 'Le taux est obligatoire.'],
    ['taux au-delà de 100', { taux: '101' }, 'Le taux est un pourcentage de 0 à 100, quatre décimales au plus.'],
    ['début irréel', { valableDu: '2026-02-30' }, 'La date de début est une date réelle (JJ/MM/AAAA).'],
    ['fin irréelle', { valableAu: '2026-13-01' }, 'La date de fin est une date réelle (JJ/MM/AAAA).'],
    ['fin avant le début', { valableAu: '2025-12-31' }, 'La date de fin précède la date de début.'],
  ])('refus : %s', (_cas, champs, message) => {
    expect(controlerNouveauCode(saisie(champs), [], ouverts)).toEqual({ ok: false, erreurs: [message] });
  });

  it('refuse un code qui existe déjà dans le dossier', () => {
    expect(controlerNouveauCode(saisie(), [{ code: 'TVAC' }], ouverts)).toEqual({ ok: false, erreurs: ['Le code TVAC existe déjà dans ce dossier.'] });
  });

  const code = (versions: CodeExistant['versions']): CodeExistant => ({
    id: 'k-tvac',
    code: 'TVAC',
    libelle: 'TVA',
    sens: 'VENTE',
    compteTaxeId: 'c-4431',
    compteMiroirId: null,
    compteAttenteId: null,
    exigibilite: null,
    prixTtc: false,
    rubrique: null,
    actif: true,
    versions,
  });
  const v2025 = { id: 'v-2025', taux: 185000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2025-01-01', valableAu: null };

  it('nouveau taux daté : la version ouverte est close la veille', () => {
    expect(controlerNouvelleVersion(code([v2025]), { taux: '19,25', valableDu: '2026-01-01' })).toEqual({
      ok: true,
      version: { ligne: 0, taux: 192500, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2026-01-01', valableAu: null },
      cloture: {
        id: 'v-2025',
        version: { ligne: 0, taux: 185000, tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2025-01-01', valableAu: '2025-12-31' },
      },
    });
  });

  it('veille en UTC, année bissextile comprise', () => {
    expect(veille('2028-03-01')).toBe('2028-02-29');
    expect(veille('2027-03-01')).toBe('2027-02-28');
    expect(veille('2026-01-01')).toBe('2025-12-31');
  });

  it('après une version déjà close avant le nouveau début : aucune clôture', () => {
    const r = controlerNouvelleVersion(code([{ ...v2025, valableAu: '2025-06-30' }]), { taux: '19,25', valableDu: '2026-01-01' });
    expect(r.ok && r.cloture).toBeNull();
  });

  it('refuse une version qui ne commence pas après la dernière', () => {
    expect(controlerNouvelleVersion(code([v2025]), { taux: '19,25', valableDu: '2025-01-01' })).toEqual({
      ok: false,
      erreurs: [
        'La nouvelle version commence après la dernière version du code TVAC (du 01/01/2025) : une version enregistrée ne se corrige pas depuis l’écran.',
      ],
    });
  });

  it('RG-TVA-06 : pas de clôture avant la dernière pièce validée ; accepté le lendemain', () => {
    const utilisee = code([{ ...v2025, derniereUtilisation: '2026-01-15' }]);
    expect(controlerNouvelleVersion(utilisee, { taux: '19,25', valableDu: '2026-01-15' })).toEqual({
      ok: false,
      erreurs: ['Une pièce validée du 15/01/2026 applique déjà le taux de 18,5 % du code TVAC : la nouvelle version commence au plus tôt le lendemain.'],
    });
    const r = controlerNouvelleVersion(utilisee, { taux: '19,25', valableDu: '2026-01-16' });
    expect(r.ok && r.cloture?.version.valableAu).toBe('2026-01-15');
  });

  it('état : refus si déjà dans l’état demandé', () => {
    expect(controlerEtat({ code: 'TVAC', actif: true }, true)).toBe('Le code TVAC est déjà actif.');
    expect(controlerEtat({ code: 'TVAC', actif: false }, false)).toBe('Le code TVAC est déjà inactif.');
    expect(controlerEtat({ code: 'TVAC', actif: true }, false)).toBeNull();
  });

  it('tolérance (D122) : entier de 0 à 10, différent de la valeur actuelle', () => {
    expect(controlerTolerance(1, 0)).toBeNull();
    expect(controlerTolerance(1, 10)).toBeNull();
    expect(controlerTolerance(1, 11)).toBe('La tolérance est un nombre entier de francs, de 0 à 10.');
    expect(controlerTolerance(1, -1)).toBe('La tolérance est un nombre entier de francs, de 0 à 10.');
    expect(controlerTolerance(1, 1.5)).toBe('La tolérance est un nombre entier de francs, de 0 à 10.');
    expect(controlerTolerance(1, 1)).toBe('La tolérance est déjà de 1 F.');
  });
});

import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { PlanComptableService } from '../src/modules/plan-comptable';
import { TaxesService } from '../src/modules/taxes';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const ACTEUR = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'test' };
/** Plan et classeur FICTIFS : jamais les fichiers du RAF dans le dépôt (D111). 411000 rendu collectif, 448000 inactif. */
const PLAN = [
  'Numéro;Libellé',
  '411000;Clients',
  '443100;TVA facturée',
  '443200;TVA sur prestations',
  '445400;TVA sur services',
  '447200;AIR',
  '448000;Ancien compte',
  '471000;Compte d’attente',
  '571000;Caisse',
  '701000;Ventes',
].join('\n');
const CLASSEUR = ['Code;Libellé;Sens;Compte de taxe;Taux;Valable du;Valable au', 'TVAC;TVA collectée;Vente;443100;"18,5";01/01/2025;'].join('\r\n');

/**
 * R1e-3 (D118 option C, D121) : tenue des codes de taxe à l'écran par le responsable financier (`finance.taxes.manage`), et D122 :
 * tolérance de la taxe réglable par dossier, lue par T7 à la validation.
 */
describeDb('Tenue des codes de taxe (R1e-3) et tolérance (D122)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.94.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  interface Dossier {
    id: string;
    c: Record<string, string>;
    tvac: string;
    ve: string;
  }
  const nouveauDossier = async (): Promise<Dossier> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai tenue des taxes', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    await t.get(PlanComptableService).importer({ dossierId: id, texte: PLAN, source: { nom: 'plan.csv', empreinte: 'e'.repeat(64) } }, ACTEUR);
    await q(`UPDATE comptabilite.compte SET collectif = true WHERE dossier_id = $1 AND numero = '411000'`, [id]);
    await q(`UPDATE comptabilite.compte SET actif = false WHERE dossier_id = $1 AND numero = '448000'`, [id]);
    const bilan = await t.get(TaxesService).importer({ dossierId: id, texte: CLASSEUR, source: { nom: 'taxes.csv', empreinte: 'f'.repeat(64) } }, ACTEUR);
    expect(bilan.erreurs).toEqual([]);
    const c = Object.fromEntries(
      (await q(`SELECT numero, id FROM comptabilite.compte WHERE dossier_id = $1`, [id])).map((r) => [r.numero as string, r.id as string]),
    );
    const [{ id: tvac }] = await q(`SELECT id FROM comptabilite.code_taxe WHERE dossier_id = $1 AND code = 'TVAC'`, [id]);
    const [{ id: ve }] = await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'VE', 'Ventes', 'VENTES') RETURNING id`, [id]);
    return { id, c, tvac, ve };
  };
  const jeton = async (roles: RoleCode[]) => (await mfaSession(t, api, (await createUserWithRoles(t, roles)).email)).token;
  const url = (d: string, suite: string) => `/api/v1/dossiers/${d}${suite}`;
  const appel = (methode: 'GET' | 'POST' | 'PUT', token: string, d: string, suite: string, body?: unknown) =>
    api.call(methode, url(d, suite), { token, ip: ip(), ...(body === undefined ? {} : { body }) });
  const audits = (entite: string) =>
    q(`SELECT action, entity_type, old_value, new_value FROM audit.audit_logs WHERE entity_id = $1 ORDER BY created_at, id`, [entite]);
  const NOUVEAU = {
    code: 'tvs',
    libelle: 'TVA sur services',
    sens: 'POUR_COMPTE',
    compteTaxe: '445400',
    compteMiroir: '443200',
    taux: '19,25',
    valableDu: '2026-01-01',
  };

  let dossier: Dossier;
  let autre: Dossier;
  let manager: string;
  beforeAll(async () => {
    dossier = await nouveauDossier();
    autre = await nouveauDossier();
    manager = await jeton([RoleCode.FinManager]);
  }, 60_000);

  it('403 pour les sept autres rôles Finance et l’administrateur des comptes, sur les quatre routes d’écriture', async () => {
    const autres = [...[...ROLES_FINANCE].filter((r) => r !== RoleCode.FinManager), RoleCode.AccountsAdmin];
    expect(autres).toHaveLength(8);
    for (const role of autres) {
      const token = await jeton([role]);
      const statuts = [
        (await appel('POST', token, dossier.id, '/taxes', NOUVEAU)).status,
        (await appel('POST', token, dossier.id, `/taxes/${dossier.tvac}/versions`, { taux: '19,25', valableDu: '2026-01-01' })).status,
        (await appel('PUT', token, dossier.id, `/taxes/${dossier.tvac}/etat`, { actif: false })).status,
        (await appel('PUT', token, dossier.id, '/tolerance-taxe', { tolerance: 2 })).status,
      ];
      expect([role, statuts]).toEqual([role, [403, 403, 403, 403]]);
    }
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.code_taxe WHERE dossier_id = $1`, [dossier.id])).toEqual([{ n: 1 }]);
  });

  it('création : 201, code en base avec sa version, audit CREATE', async () => {
    const r = await appel('POST', manager, dossier.id, '/taxes', NOUVEAU);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({
      code: 'TVS',
      sens: 'POUR_COMPTE',
      actif: true,
      compteTaxe: { numero: '445400' },
      compteMiroir: { numero: '443200' },
      versions: [{ taux: '19,25', valableDu: '2026-01-01', valableAu: null }],
    });
    const [ligne] = await q(`SELECT code, actif, compte_miroir_id FROM comptabilite.code_taxe WHERE id = $1`, [r.body.id]);
    expect(ligne).toEqual({ code: 'TVS', actif: true, compte_miroir_id: dossier.c['443200'] });
    const [audit] = await audits(r.body.id);
    expect(audit).toMatchObject({ action: 'CREATE', entity_type: 'CodeTaxe' });
    expect(audit.new_value).toMatchObject({ dossierId: dossier.id, code: 'TVS', version: { taux: '19,25', valableDu: '2026-01-01', valableAu: null } });
  });

  it.each<[string, Record<string, unknown>, string]>([
    ['doublon', { code: 'TVAC' }, 'Le code TVAC existe déjà dans ce dossier.'],
    ['compte collectif', { code: 'C1', compteTaxe: '411000' }, 'Le compte de taxe 411000 n’est pas un compte du plan ouvert à la saisie'],
    ['compte inactif', { code: 'C2', compteTaxe: '448000' }, 'Le compte de taxe 448000 n’est pas un compte du plan ouvert à la saisie'],
    ['pour compte sans miroir', { code: 'C3', compteMiroir: null }, 'Une taxe « pour compte » a un compte miroir.'],
    ['taux de 101', { code: 'C4', taux: '101' }, 'Le taux est un pourcentage de 0 à 100'],
    ['sens inconnu', { code: 'C5', sens: 'AUTRE' }, 'Sens attendu : VENTE, ACHAT, POUR_COMPTE ou RETENUE'],
  ])('refus 400 : %s', async (_cas, champs, message) => {
    const r = await appel('POST', manager, dossier.id, '/taxes', { ...NOUVEAU, ...champs });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).toContain(message);
  });

  it('nouveau taux daté : l’ancien est clos la veille, audit ; refus d’une date non postérieure', async () => {
    const r = await appel('POST', manager, dossier.id, `/taxes/${dossier.tvac}/versions`, {
      tauxPrincipal: '17,5',
      tauxAdditionnel: '10',
      valableDu: '2026-01-01',
    });
    expect(r.status).toBe(201);
    expect(r.body.versions).toEqual([
      expect.objectContaining({ taux: '18,5', valableDu: '2025-01-01', valableAu: '2025-12-31' }),
      expect.objectContaining({ taux: '19,25', tauxPrincipal: '17,5', tauxAdditionnel: '10', valableDu: '2026-01-01', valableAu: null }),
    ]);
    const derniere = (await audits(dossier.tvac)).at(-1);
    expect(derniere).toMatchObject({ action: 'UPDATE', entity_type: 'CodeTaxe' });
    expect(derniere.new_value).toMatchObject({
      code: 'TVAC',
      nouvelleVersion: { taux: '19,25' },
      versionClose: { valableDu: '2025-01-01', valableAu: '2025-12-31' },
    });
    const refus = await appel('POST', manager, dossier.id, `/taxes/${dossier.tvac}/versions`, { taux: '20', valableDu: '2026-01-01' });
    expect(refus.status).toBe(400);
    expect(JSON.stringify(refus.body)).toContain('La nouvelle version commence après la dernière version du code TVAC (du 01/01/2026)');
  });

  describe('avec une pièce validée du 10/03/2026 au taux 2026', () => {
    beforeAll(async () => {
      const saisie = await jeton([RoleCode.FinClerk]);
      const cree = await appel('POST', saisie, dossier.id, '/pieces', {
        journalId: dossier.ve,
        datePiece: '2026-03-10',
        libelle: 'Vente au comptant',
        lignes: [
          { compteId: dossier.c['571000'], debit: 119250, credit: 0 },
          { compteId: dossier.c['701000'], debit: 0, credit: 100000 },
          { compteId: dossier.c['443100'], debit: 0, credit: 19250, taxe: { codeTaxeId: dossier.tvac, base: 100000 } },
        ],
      });
      expect(cree.status).toBe(201);
      const valide = await appel('POST', manager, dossier.id, `/pieces/${cree.body.id}/validation`, { version: cree.body.version });
      expect(valide.status).toBe(200);
    }, 60_000);

    it('RG-TVA-06 : refus d’un taux au 01/03, accepté au 11/03', async () => {
      const refus = await appel('POST', manager, dossier.id, `/taxes/${dossier.tvac}/versions`, { taux: '20', valableDu: '2026-03-01' });
      expect(refus.status).toBe(400);
      expect(refus.body.detail).toBe(
        'Une pièce validée du 10/03/2026 applique déjà le taux de 19,25 % du code TVAC : la nouvelle version commence au plus tôt le lendemain.',
      );
      const ok = await appel('POST', manager, dossier.id, `/taxes/${dossier.tvac}/versions`, { taux: '20', valableDu: '2026-03-11' });
      expect(ok.status).toBe(201);
      expect(ok.body.versions.at(-2)).toMatchObject({ valableDu: '2026-01-01', valableAu: '2026-03-10' });
    });
  });

  it('désactiver, 409 si déjà inactif, réactiver ; audits avant et après ; 404 depuis un autre dossier', async () => {
    const off = await appel('PUT', manager, dossier.id, `/taxes/${dossier.tvac}/etat`, { actif: false });
    expect([off.status, off.body.actif]).toEqual([200, false]);
    const deja = await appel('PUT', manager, dossier.id, `/taxes/${dossier.tvac}/etat`, { actif: false });
    expect([deja.status, deja.body.detail]).toEqual([409, 'Le code TVAC est déjà inactif.']);
    const on = await appel('PUT', manager, dossier.id, `/taxes/${dossier.tvac}/etat`, { actif: true });
    expect([on.status, on.body.actif]).toEqual([200, true]);
    const etats = (await audits(dossier.tvac)).filter((a) => a.old_value && 'actif' in a.old_value);
    expect(etats.map((a) => [a.old_value.actif, a.new_value.actif])).toEqual([
      [true, false],
      [false, true],
    ]);
    const ailleurs = await appel('PUT', manager, autre.id, `/taxes/${dossier.tvac}/etat`, { actif: false });
    expect([ailleurs.status, ailleurs.body.detail]).toEqual([404, 'Code de taxe introuvable']);
    const version = await appel('POST', manager, autre.id, `/taxes/${dossier.tvac}/versions`, { taux: '20', valableDu: '2027-01-01' });
    expect(version.status).toBe(404);
  });

  describe('tolérance de la taxe (D122)', () => {
    it('1 F au départ, lisible par les huit rôles ; réglée par le responsable financier, auditée ; 400 hors bornes, 409 inchangée', async () => {
      const lecteur = await jeton([RoleCode.FinClerk]);
      expect((await appel('GET', lecteur, dossier.id, '/tolerance-taxe')).body).toEqual({ dossierId: dossier.id, tolerance: 1 });
      expect((await appel('PUT', manager, dossier.id, '/tolerance-taxe', { tolerance: 11 })).status).toBe(400);
      expect((await appel('PUT', manager, dossier.id, '/tolerance-taxe', { tolerance: 1.5 })).status).toBe(400);
      const meme = await appel('PUT', manager, dossier.id, '/tolerance-taxe', { tolerance: 1 });
      expect([meme.status, meme.body.detail]).toEqual([409, 'La tolérance est déjà de 1 F.']);
      const r = await appel('PUT', manager, dossier.id, '/tolerance-taxe', { tolerance: 0 });
      expect([r.status, r.body]).toEqual([200, { dossierId: dossier.id, tolerance: 0 }]);
      const [audit] = await q(`SELECT entity_type, old_value, new_value FROM audit.audit_logs WHERE entity_id = $1 AND entity_type = 'ToleranceTaxe'`, [
        dossier.id,
      ]);
      expect(audit).toEqual({ entity_type: 'ToleranceTaxe', old_value: { tolerance: 1 }, new_value: { tolerance: 0 } });
      expect((await appel('GET', lecteur, autre.id, '/tolerance-taxe')).body.tolerance).toBe(1);
    });

    it('la base garde la tolérance entre 0 et 10', async () => {
      await expect(q(`UPDATE comptabilite.dossier SET tolerance_taxe = 11 WHERE id = $1`, [dossier.id])).rejects.toThrow(/dossier_tolerance_taxe/);
    });

    it('à 0 F, un franc d’écart est une anomalie à la saisie et un refus en base (T7) ; à 3 F, accepté', async () => {
      const saisie = await jeton([RoleCode.FinClerk]);
      const piece = (taxe: number) => ({
        journalId: dossier.ve,
        datePiece: '2026-06-01',
        libelle: 'Vente',
        lignes: [
          { compteId: dossier.c['571000'], debit: 100000 + taxe, credit: 0 },
          { compteId: dossier.c['701000'], debit: 0, credit: 100000 },
          { compteId: dossier.c['443100'], debit: 0, credit: taxe, taxe: { codeTaxeId: dossier.tvac, base: 100000 } },
        ],
      });
      const p = (await appel('POST', saisie, dossier.id, '/pieces', piece(20001))).body;
      expect(p.anomalies).toEqual(['Ligne 3 : taxe TVAC de 20001 F pour une base de 100000 F, 20000 F attendus (aucun écart admis).']);
      await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [p.id])).rejects.toThrow(
        /ligne 3 : taxe TVAC de 20001 F pour une base de 100000 F, 20000 F attendus à 0 F près/,
      );
      expect((await appel('PUT', manager, dossier.id, '/tolerance-taxe', { tolerance: 3 })).status).toBe(200);
      const relue = (await appel('GET', saisie, dossier.id, `/pieces/${p.id}`)).body;
      expect(relue.anomalies).toEqual([]);
      const valide = await appel('POST', manager, dossier.id, `/pieces/${p.id}/validation`, { version: relue.version });
      expect(valide.status).toBe(200);
    });
  });
});

import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/** R1b-2 : dossier et exercices. Consultation par les huit rôles Finance, ouverture de l'exercice suivant par le responsable financier. */
describeDb('Dossier et exercices (R1b-2)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.96.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  const nouveauDossier = async () =>
    (
      await q(
        `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, identifiant_fiscal) VALUES ('Essai exercices', 'CM', 'CEMAC', 'XAF', 6, 'M000000000000X') RETURNING id`,
      )
    )[0].id as string;
  const jeton = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), userId: user.id };
  };
  const ouvrir = (token: string, dossier: string, body: unknown) => api.call('POST', `/api/v1/dossiers/${dossier}/exercices`, { token, ip: ip(), body });
  const lire = (token: string | undefined, path: string) => api.call('GET', `/api/v1/dossiers/${path}`, { token, ip: ip() });

  it('responsable financier : ouvre le premier exercice, ses douze périodes naissent avec lui ; une ligne d’audit', async () => {
    const dossier = await nouveauDossier();
    const { token, userId } = await jeton([RoleCode.FinManager]);
    const res = await ouvrir(token, dossier, { debut: '2026-01-01', fin: '2026-12-31' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ debut: '2026-01-01', fin: '2026-12-31', statut: 'OUVERT', closLe: null });
    expect(res.body.periodes).toHaveLength(12);
    expect(res.body.periodes[0]).toEqual({ mois: '2026-01-01', statut: 'OUVERTE', closeLe: null });
    expect(res.body.periodes[11].mois).toBe('2026-12-01');
    const [audit] = await q(`SELECT action, entity_type, user_id, new_value FROM audit.audit_logs WHERE entity_id = $1`, [res.body.id]);
    expect(audit).toMatchObject({ action: 'CREATE', entity_type: 'Exercice', user_id: userId });
    expect(audit.new_value).toEqual({ dossierId: dossier, debut: '2026-01-01', fin: '2026-12-31' });
  });

  it('exercice suivant : début déduit du précédent ; un autre début, un troisième ouvert ou une fin avant le début : 409, rien d’écrit', async () => {
    const dossier = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinManager]);
    expect((await ouvrir(token, dossier, { fin: '2026-12-31' })).status).toBe(409);
    await ouvrir(token, dossier, { debut: '2026-01-01', fin: '2026-12-31' });
    const decale = await ouvrir(token, dossier, { debut: '2027-02-01', fin: '2027-12-31' });
    expect(decale.status).toBe(409);
    expect(decale.body.detail).toContain('2027-01-01');
    const suivant = await ouvrir(token, dossier, { fin: '2027-06-30' });
    expect(suivant.status).toBe(201);
    expect(suivant.body).toMatchObject({ debut: '2027-01-01', fin: '2027-06-30' });
    expect(suivant.body.periodes).toHaveLength(6);
    const troisieme = await ouvrir(token, dossier, { fin: '2027-12-31' });
    expect(troisieme.status).toBe(409);
    expect(troisieme.body.detail).toContain('Deux exercices sont déjà ouverts');
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.exercice WHERE dossier_id = $1`, [dossier])).toEqual([{ n: 2 }]);
  });

  it('dates invalides : 400 ; fin avant le début : 409', async () => {
    const dossier = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinManager]);
    expect((await ouvrir(token, dossier, { debut: '2026-01-01', fin: '31/12/2026' })).status).toBe(400);
    expect((await ouvrir(token, dossier, { debut: '2026-02-30', fin: '2026-12-31' })).status).toBe(400);
    expect((await ouvrir(token, dossier, { debut: '2026-01-01', fin: '2025-12-31' })).status).toBe(409);
  });

  it('consultation : les huit rôles lisent le dossier et ses exercices ; seul le responsable financier ouvre', async () => {
    const dossier = await nouveauDossier();
    const manager = await jeton([RoleCode.FinManager]);
    await ouvrir(manager.token, dossier, { debut: '2026-01-01', fin: '2026-12-31' });
    for (const role of ROLES_FINANCE) {
      const { token } = await jeton([role]);
      const detail = await lire(token, dossier);
      expect([role, detail.status]).toEqual([role, 200]);
      expect(detail.body).toEqual({
        id: dossier,
        raisonSociale: 'Essai exercices',
        pays: 'CM',
        zone: 'CEMAC',
        devise: 'XAF',
        longueurComptes: 6,
        identifiantFiscal: 'M000000000000X',
        rccm: null,
      });
      const liste = await lire(token, `${dossier}/exercices`);
      expect(liste.body.map((e: { debut: string }) => e.debut)).toEqual(['2026-01-01']);
      if (role !== RoleCode.FinManager) expect([role, (await ouvrir(token, dossier, { fin: '2027-12-31' })).status]).toEqual([role, 403]);
    }
  });

  it('refus : 401 sans jeton, 403 sans rôle Finance, 404 dossier inconnu, 400 identifiant mal formé', async () => {
    const dossier = await nouveauDossier();
    expect((await lire(undefined, dossier)).status).toBe(401);
    expect((await lire((await jeton([RoleCode.Hr])).token, `${dossier}/exercices`)).status).toBe(403);
    const { token } = await jeton([RoleCode.FinManager]);
    expect((await lire(token, '00000000-0000-4000-8000-000000000000')).status).toBe(404);
    expect((await ouvrir(token, '00000000-0000-4000-8000-000000000000', { debut: '2026-01-01', fin: '2026-12-31' })).status).toBe(404);
    expect((await lire(token, 'pas-un-uuid/exercices')).status).toBe(400);
  });
});

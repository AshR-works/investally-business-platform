import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { PlanComptableService } from '../src/modules/plan-comptable';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const ACTEUR = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'test' };
/** Extrait FICTIF au format du plan rapproché (colonnes en trop ignorées) : jamais le plan réel dans le dépôt (D109). */
const PLAN = [
  'Numéro;Libellé;Classe;Collectif;Lettrable;Actif;À vérifier',
  '101000;Capital social;1;Non;Non;Oui;Non',
  '401000;Fournisseurs;4;Oui;Oui;Oui;Non',
  '521000;Banque;5;Non;Non;Oui;Non',
  '601000;Achats de marchandises;6;Non;Non;Oui;Oui',
].join('\r\n');

/** R1b-1 (D109) : import du plan de comptes (commande du serveur ; plan validé, D116) et sa consultation (route, droit `finance.accounts.read`). */
describeDb('Plan de comptes (R1b-1)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.97.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  const nouveauDossier = async (nom = 'Essai plan') =>
    (
      await q(`INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ($1, 'CM', 'CEMAC', 'XAF', 6) RETURNING id`, [
        nom,
      ])
    )[0].id as string;
  const importer = (dossierId: string, texte = PLAN) =>
    t.get(PlanComptableService).importer({ dossierId, texte, source: { nom: 'plan-essai.csv', empreinte: 'e'.repeat(64) } }, ACTEUR);
  const jeton = async (roles: RoleCode[]) => (await mfaSession(t, api, (await createUserWithRoles(t, roles)).email)).token;
  const get = (token: string | undefined, path: string) => api.call('GET', `/api/v1/dossiers${path}`, { token, ip: ip() });

  it('importe tout le fichier, une ligne d’audit sans contenu du plan ; un second import identique ne change rien', async () => {
    const dossier = await nouveauDossier();
    expect(await importer(dossier)).toEqual({ dossierId: dossier, crees: 4, modifies: 0, inchanges: 0, absents: [], erreurs: [] });
    const comptes = await q(`SELECT numero, libelle, collectif, lettrable, actif FROM comptabilite.compte WHERE dossier_id = $1 ORDER BY numero`, [dossier]);
    expect(comptes[1]).toEqual({ numero: '401000', libelle: 'Fournisseurs', collectif: true, lettrable: true, actif: true });
    const [audit] = await q(`SELECT action, entity_type, new_value FROM audit.audit_logs WHERE entity_id = $1`, [dossier]);
    expect(audit).toMatchObject({ action: 'UPDATE', entity_type: 'PlanComptable' });
    expect(audit.new_value).toEqual({
      fichier: 'plan-essai.csv',
      empreinte: 'e'.repeat(64),
      crees: 4,
      modifies: 0,
      inchanges: 0,
      absents: 0,
    });
    expect(JSON.stringify(audit.new_value)).not.toContain('Fournisseurs');
    expect(await importer(dossier)).toMatchObject({ crees: 0, modifies: 0, inchanges: 4 });
  });

  it('tout ou rien : une ligne fausse et rien n’est écrit ; met à jour sans jamais supprimer', async () => {
    const dossier = await nouveauDossier();
    const refus = await importer(dossier, `${PLAN}\r\n60100;Trop court;6;;;;`);
    expect(refus.erreurs).toEqual(['Ligne 6 : le compte 60100 doit compter 6 chiffres']);
    expect(await q(`SELECT 1 FROM comptabilite.compte WHERE dossier_id = $1`, [dossier])).toHaveLength(0);
    await importer(dossier);
    const bilan = await importer(dossier, ['Numéro;Libellé;Actif', '101000;Capital social;Oui', '521000;Banque principale;Non'].join('\n'));
    expect(bilan).toMatchObject({ crees: 0, modifies: 1, inchanges: 1, absents: ['401000', '601000'] });
    expect(await q(`SELECT numero, libelle, actif FROM comptabilite.compte WHERE dossier_id = $1 ORDER BY numero`, [dossier])).toEqual([
      { numero: '101000', libelle: 'Capital social', actif: true },
      { numero: '401000', libelle: 'Fournisseurs', actif: true },
      { numero: '521000', libelle: 'Banque principale', actif: false },
      { numero: '601000', libelle: 'Achats de marchandises', actif: true },
    ]);
  });

  it('dossier inconnu : 404 à l’import comme à la consultation', async () => {
    await expect(importer('00000000-0000-4000-8000-000000000000')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect((await get(await jeton([RoleCode.FinViewer]), '/00000000-0000-4000-8000-000000000000/comptes')).status).toBe(404);
  });

  it('consultation : chacun des huit rôles Finance lit les dossiers et les comptes, filtrés par classe ou recherche', async () => {
    const dossier = await nouveauDossier('Essai consultation');
    await importer(dossier);
    for (const role of ROLES_FINANCE) {
      const token = await jeton([role]);
      const dossiers = await get(token, '');
      expect([role, dossiers.status]).toEqual([role, 200]);
      expect(dossiers.body).toEqual(expect.arrayContaining([{ id: dossier, raisonSociale: 'Essai consultation', devise: 'XAF', longueurComptes: 6 }]));
    }
    const token = await jeton([RoleCode.FinClerk]);
    const tous = await get(token, `/${dossier}/comptes`);
    expect(tous.body.map((c: { numero: string }) => c.numero)).toEqual(['101000', '401000', '521000', '601000']);
    expect(tous.body[0]).toEqual({ id: expect.any(String), numero: '101000', libelle: 'Capital social', collectif: false, lettrable: false, actif: true });
    expect((await get(token, `/${dossier}/comptes?classe=6`)).body.map((c: { numero: string }) => c.numero)).toEqual(['601000']);
    expect((await get(token, `/${dossier}/comptes?recherche=fourn`)).body.map((c: { numero: string }) => c.numero)).toEqual(['401000']);
    expect((await get(token, `/${dossier}/comptes?recherche=52`)).body.map((c: { numero: string }) => c.numero)).toEqual(['521000']);
  });

  it('refus : 401 sans jeton, 403 sans rôle Finance, 400 sur un filtre invalide', async () => {
    const dossier = await nouveauDossier();
    expect((await get(undefined, '')).status).toBe(401);
    expect((await get(await jeton([RoleCode.Hr]), `/${dossier}/comptes`)).status).toBe(403);
    const token = await jeton([RoleCode.FinViewer]);
    expect((await get(token, `/${dossier}/comptes?classe=0`)).status).toBe(400);
    expect((await get(token, `/${dossier}/comptes?classe=10`)).status).toBe(400);
    expect((await get(token, '/pas-un-uuid/comptes')).status).toBe(400);
  });

  describe('création d’un compte par l’administrateur des comptes (D116)', () => {
    const post = (token: string | undefined, dossier: string, body: unknown) =>
      api.call('POST', `/api/v1/dossiers/${dossier}/comptes`, { token, body, ip: ip() });
    const nouveau = { numero: '571100', libelle: 'Caisse succursale', lettrable: true };

    it('crée le compte, actif, audité dans la même transaction ; le plan le liste aussitôt', async () => {
      const dossier = await nouveauDossier('Essai création');
      await importer(dossier);
      const admin = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
      const token = (await mfaSession(t, api, admin.email)).token;
      const res = await post(token, dossier, nouveau);
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ id: expect.any(String), numero: '571100', libelle: 'Caisse succursale', collectif: false, lettrable: true, actif: true });
      const id = (res.body as { id: string }).id;
      const [audit] = await q(`SELECT action, entity_type, user_id, new_value FROM audit.audit_logs WHERE entity_id = $1`, [id]);
      expect(audit).toMatchObject({ action: 'CREATE', entity_type: 'Compte', user_id: admin.id });
      expect(audit.new_value).toEqual({ dossierId: dossier, numero: '571100', libelle: 'Caisse succursale', collectif: false, lettrable: true, actif: true });
      expect((await get(token, `/${dossier}/comptes?classe=5`)).body.map((c: { numero: string }) => c.numero)).toEqual(['521000', '571100']);
    });

    it('le compte de secours et le RAF ont le même droit (D128) ; aucun autre rôle Finance ne l’a', async () => {
      const dossier = await nouveauDossier();
      expect((await post(await jeton([RoleCode.EmergencyAdmin]), dossier, nouveau)).status).toBe(201);
      expect((await post(await jeton([RoleCode.FinManager]), dossier, { ...nouveau, numero: '571300' })).status).toBe(201);
      for (const role of [...ROLES_FINANCE].filter((r) => r !== RoleCode.FinManager))
        expect([role, (await post(await jeton([role]), dossier, { ...nouveau, numero: '571200' })).status]).toEqual([role, 403]);
      expect(await q(`SELECT numero FROM comptabilite.compte WHERE dossier_id = $1 ORDER BY numero`, [dossier])).toEqual([
        { numero: '571100' },
        { numero: '571300' },
      ]);
    });

    it('refus : 401 sans jeton, 404 dossier inconnu, 400 numéro ou libellé invalide, 400 numéro déjà pris ; rien n’est écrit', async () => {
      const dossier = await nouveauDossier();
      await importer(dossier);
      const token = await jeton([RoleCode.AccountsAdmin]);
      expect((await post(undefined, dossier, nouveau)).status).toBe(401);
      expect((await post(token, '00000000-0000-4000-8000-000000000000', nouveau)).status).toBe(404);
      for (const corps of [
        { ...nouveau, numero: '57110' },
        { ...nouveau, numero: '071100' },
        { ...nouveau, numero: '57A100' },
        { ...nouveau, libelle: '  ' },
        { ...nouveau, collectif: 'oui' },
        { libelle: 'Sans numéro' },
      ])
        expect([corps, (await post(token, dossier, corps)).status]).toEqual([corps, 400]);
      const doublon = await post(token, dossier, { ...nouveau, numero: '521000' });
      expect(doublon.status).toBe(400);
      expect(JSON.stringify(doublon.body)).toContain('existe déjà');
      expect((await q(`SELECT numero FROM comptabilite.compte WHERE dossier_id = $1 ORDER BY numero`, [dossier])).map((c) => c.numero)).toEqual([
        '101000',
        '401000',
        '521000',
        '601000',
      ]);
      expect(await q(`SELECT 1 FROM audit.audit_logs WHERE entity_type = 'Compte' AND new_value->>'dossierId' = $1`, [dossier])).toHaveLength(0);
    });
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';

/**
 * Dette D222 : comme les API des plateformes (D220), l'API de la V1 d'un bloc se connecte avec un rôle d'exécution qui n'est ni
 * propriétaire des tables ni super-utilisateur. Le script joué ici est CELUI de la composition (`deploy/docker-compose.prod.yml`
 * monte `deploy/plateformes/commun/postgres/role-api.sql`), lancé par le propriétaire après les migrations.
 */
const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const SCRIPT = readFileSync(join(__dirname, '../../../deploy/plateformes/commun/postgres/role-api.sql'), 'utf8');

describeDb('Rôle d’exécution de l’API V1 (D222)', () => {
  const nom = 'investally_api_essai';
  const motDePasse = randomBytes(24).toString('hex');
  let proprietaire: Client;
  let api: Client;

  beforeAll(async () => {
    proprietaire = new Client({ connectionString: process.env.DATABASE_URL });
    await proprietaire.connect();
    await proprietaire.query(`SELECT set_config('investally.role_api', $1, false), set_config('investally.role_api_password', $2, false)`, [nom, motDePasse]);
    await proprietaire.query(SCRIPT);
    const url = new URL(process.env.DATABASE_URL!);
    url.username = nom;
    url.password = motDePasse;
    api = new Client({ connectionString: url.toString() });
    await api.connect();
  });
  afterAll(async () => {
    await api?.end();
    await proprietaire?.end();
  });

  it('fait le travail de l’API sur les six schémas : lecture, écriture de lignes, séquences, audit', async () => {
    const { rows: schemas } = await api.query(
      `SELECT n.nspname FROM pg_namespace n WHERE n.nspname IN ('audit','bd','docs','hr','iam','training') AND has_schema_privilege(current_user, n.oid, 'USAGE') ORDER BY 1`,
    );
    expect(schemas.map((s) => s.nspname)).toEqual(['audit', 'bd', 'docs', 'hr', 'iam', 'training']);
    const { rows: tables } = await api.query(
      `SELECT count(*)::int AS sans_droit FROM information_schema.tables t
        WHERE t.table_schema IN ('audit','bd','docs','hr','iam','training') AND t.table_type = 'BASE TABLE'
          AND NOT (has_table_privilege(current_user, format('%I.%I', t.table_schema, t.table_name), 'SELECT')
               AND has_table_privilege(current_user, format('%I.%I', t.table_schema, t.table_name), 'INSERT'))`,
    );
    expect(tables).toEqual([{ sans_droit: 0 }]);
    expect((await api.query(`SELECT count(*)::int AS n FROM iam.roles`)).rows[0].n).toBeGreaterThanOrEqual(0);
    await api.query(`SELECT nextval('training.certification_reference_seq')`);
    const id = randomUUID();
    await api.query(
      `INSERT INTO audit.audit_logs (id, module, entity_type, entity_id, action, ip_address, device) VALUES ($1, 'iam', 'Essai', 'x', 'CREATE', '127.0.0.1', 'essai')`,
      [id],
    );
    await expect(api.query(`DELETE FROM audit.audit_logs WHERE id = $1`, [id])).rejects.toThrow(/ajout seul/);
    await expect(api.query(`UPDATE audit.audit_logs SET module = 'x' WHERE id = $1`, [id])).rejects.toThrow(/ajout seul/);
  });

  it('ne peut contourner aucune garantie : ni déclencheur, ni réplication, ni TRUNCATE, ni création, ni élévation', async () => {
    const refus: Array<[string, RegExp]> = [
      ['SET session_replication_role = replica', /permission denied|droit refusé/i],
      ['ALTER TABLE audit.audit_logs DISABLE TRIGGER ALL', /must be owner|doit être le propriétaire/i],
      ['DROP TRIGGER audit_logs_no_update_delete ON audit.audit_logs', /must be owner|doit être le propriétaire/i],
      ['TRUNCATE audit.audit_logs', /permission denied|droit refusé/i],
      ['TRUNCATE iam.users CASCADE', /permission denied|droit refusé/i],
      ['CREATE TABLE iam.intrus (id int)', /permission denied|droit refusé/i],
      ['CREATE TABLE public.intrus (id int)', /permission denied|droit refusé/i],
      [`ALTER ROLE ${nom} SUPERUSER`, /permission denied|droit refusé|must be superuser/i],
    ];
    for (const [sql, attendu] of refus) {
      await expect([
        sql,
        await api.query(sql).then(
          () => 'ACCEPTÉ',
          (e: Error) => e.message,
        ),
      ]).toEqual([sql, expect.stringMatching(attendu)]);
    }
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';

/**
 * Dette D220 : l'API se connecte avec un rôle d'exécution qui n'est ni propriétaire des tables ni super-utilisateur.
 * Le script joué ici est CELUI des compositions (`deploy/plateformes/commun/postgres/role-api.sql`), lancé par le propriétaire
 * après les migrations (cas d'une base existante ; à la création, les privilèges par défaut font le même travail).
 * Le rôle fait le travail de l'API (écritures comptables, audit) ; il ne peut contourner aucune garantie de la base.
 */
const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const SCRIPT = readFileSync(join(__dirname, '../../../deploy/plateformes/commun/postgres/role-api.sql'), 'utf8');

describeDb('Rôle d’exécution de l’API (D220)', () => {
  const nom = 'finance_api_essai';
  const motDePasse = randomBytes(24).toString('hex');
  let proprietaire: Client;
  let api: Client;

  async function jouerLeScript(client: Client, role = nom, mdp = motDePasse): Promise<void> {
    await client.query(`SELECT set_config('investally.role_api', $1, false), set_config('investally.role_api_password', $2, false)`, [role, mdp]);
    await client.query(SCRIPT);
  }

  beforeAll(async () => {
    proprietaire = new Client({ connectionString: process.env.DATABASE_URL });
    await proprietaire.connect();
    await jouerLeScript(proprietaire);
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

  it('crée un rôle sans aucun attribut privilégié, membre d’aucun rôle, et le script se rejoue', async () => {
    // Juste après la création (branche CREATE), puis après une seconde passe (branche ALTER).
    expect(await attributs()).toEqual(SANS_PRIVILEGE);
    await jouerLeScript(proprietaire);
    expect(await attributs()).toEqual(SANS_PRIVILEGE);
    const {
      rows: [moi],
    } = await api.query('SELECT current_user AS u');
    expect(moi.u).toBe(nom);
  });

  const SANS_PRIVILEGE = [
    {
      rolsuper: false,
      rolcreatedb: false,
      rolcreaterole: false,
      rolreplication: false,
      rolbypassrls: false,
      rolinherit: false,
      rolcanlogin: true,
      appartenances: 0,
    },
  ];
  async function attributs(): Promise<unknown[]> {
    const { rows } = await proprietaire.query(
      `SELECT rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls, rolinherit, rolcanlogin,
              (SELECT count(*)::int FROM pg_auth_members m WHERE m.member = r.oid) AS appartenances
         FROM pg_roles r WHERE rolname = $1`,
      [nom],
    );
    return rows;
  }

  it('refuse un nom invalide, un mot de passe court, et le propriétaire lui-même', async () => {
    await expect(jouerLeScript(proprietaire, 'Finance-API')).rejects.toThrow(/nom invalide/);
    await expect(jouerLeScript(proprietaire, nom, 'court')).rejects.toThrow(/trop court/);
    const {
      rows: [moi],
    } = await proprietaire.query('SELECT current_user AS u');
    await expect(jouerLeScript(proprietaire, moi.u)).rejects.toThrow(/différer du propriétaire/);
  });

  it('fait le travail de l’API : paramétrage, pièce validée (numéro, chaîne), audit', async () => {
    const q = async (sql: string, params: unknown[] = []) => (await api.query(sql, params)).rows;
    const [{ id: dossier }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai rôle', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    const [{ id: exercice }] = await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2027-01-01', '2027-12-31') RETURNING id`, [
      dossier,
    ]);
    const [{ id: achat }] = await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, '601000', 'Achats') RETURNING id`, [dossier]);
    const [{ id: banque }] = await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, '521000', 'Banque') RETURNING id`, [dossier]);
    const [{ id: journal }] = await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'OD', 'OD', 'OD') RETURNING id`, [
      dossier,
    ]);
    const [{ id: piece }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par) VALUES ($1, $2, $3, '2027-02-01', 'Essai', $4) RETURNING id`,
      [dossier, journal, exercice, randomUUID()],
    );
    await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit) VALUES ($1, 1, $2, 500)`, [piece, achat]);
    await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, credit) VALUES ($1, 2, $2, 500)`, [piece, banque]);
    await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [piece, randomUUID()]);
    expect(await q(`SELECT numero, rang_chaine FROM comptabilite.piece WHERE id = $1`, [piece])).toEqual([{ numero: '1', rang_chaine: '1' }]);
    expect(await q(`SELECT * FROM comptabilite.verifier_chaine($1)`, [dossier])).toEqual([]);
    await q(
      `INSERT INTO audit.audit_logs (id, module, entity_type, entity_id, action, ip_address, device) VALUES ($1, 'finance', 'piece', $2, 'CREATE', '127.0.0.1', 'essai')`,
      [randomUUID(), piece],
    );
    // Un brouillon se supprime toujours (droit DELETE accordé ; les déclencheurs protègent ce qui est validé).
    const [{ id: brouillon }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par) VALUES ($1, $2, $3, '2027-02-02', 'Jeté', $4) RETURNING id`,
      [dossier, journal, exercice, randomUUID()],
    );
    await q(`DELETE FROM comptabilite.piece WHERE id = $1`, [brouillon]);

    // Les garanties tiennent face au rôle : pièce validée intangible, audit en ajout seul.
    await expect(q(`UPDATE comptabilite.piece SET libelle = 'x' WHERE id = $1`, [piece])).rejects.toThrow(/intangible/);
    await expect(q(`DELETE FROM audit.audit_logs WHERE entity_id = $1`, [piece])).rejects.toThrow(/ajout seul/);
  });

  it('chemin de production : un schéma et une table créés APRÈS le script (migrations futures) sont utilisables, sans plus', async () => {
    await proprietaire.query('DROP SCHEMA IF EXISTS essai_d220 CASCADE');
    await proprietaire.query('CREATE SCHEMA essai_d220');
    await proprietaire.query('CREATE TABLE essai_d220.t (id serial PRIMARY KEY, v text)');
    try {
      await api.query(`INSERT INTO essai_d220.t (v) VALUES ('a')`);
      await api.query(`UPDATE essai_d220.t SET v = 'b'`);
      expect((await api.query('SELECT v FROM essai_d220.t')).rows).toEqual([{ v: 'b' }]);
      await api.query('DELETE FROM essai_d220.t');
      await expect(api.query('TRUNCATE essai_d220.t')).rejects.toThrow(/permission denied|droit refusé/i);
      await expect(api.query('CREATE TABLE essai_d220.u (id int)')).rejects.toThrow(/permission denied|droit refusé/i);
      await expect(api.query('CREATE TRIGGER x BEFORE INSERT ON essai_d220.t FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_piece()')).rejects.toThrow(
        /permission denied|must be owner|droit refusé|propriétaire/i,
      );
    } finally {
      await proprietaire.query('DROP SCHEMA essai_d220 CASCADE');
    }
  });

  it('ne peut contourner aucune garantie : ni déclencheur, ni réplication, ni TRUNCATE, ni création, ni élévation', async () => {
    const refus: Array<[string, RegExp]> = [
      ['SET session_replication_role = replica', /permission denied|droit refusé|ne peut pas/i],
      ['ALTER TABLE comptabilite.piece DISABLE TRIGGER piece_garde', /must be owner|doit être le propriétaire/i],
      ['ALTER TABLE audit.audit_logs DISABLE TRIGGER ALL', /must be owner|doit être le propriétaire/i],
      ['DROP TRIGGER piece_garde ON comptabilite.piece', /must be owner|doit être le propriétaire/i],
      [
        'CREATE OR REPLACE FUNCTION comptabilite.garde_piece() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$',
        /must be owner|permission denied|droit refusé|doit être le propriétaire/i,
      ],
      ['TRUNCATE comptabilite.compte', /permission denied|droit refusé/i],
      ['TRUNCATE audit.audit_logs', /permission denied|droit refusé/i],
      ['CREATE TABLE comptabilite.intrus (id int)', /permission denied|droit refusé/i],
      ['CREATE TABLE public.intrus (id int)', /permission denied|droit refusé/i],
      ['CREATE SCHEMA intrus', /permission denied|droit refusé/i],
      ['ALTER TABLE comptabilite.ligne DROP CONSTRAINT ligne_debit_ou_credit', /must be owner|doit être le propriétaire/i],
      [`ALTER ROLE ${nom} SUPERUSER`, /permission denied|droit refusé|must be superuser/i],
      ['SET ROLE postgres', /permission denied|droit refusé|does not exist/i],
      [
        'CREATE TRIGGER intrus BEFORE UPDATE ON comptabilite.piece FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_piece()',
        /must be owner|permission denied|droit refusé|doit être le propriétaire/i,
      ],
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

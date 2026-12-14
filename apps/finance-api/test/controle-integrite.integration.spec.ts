import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { RoleCode } from '@investally/acces';
import { ControleIntegriteService } from '../src/modules/integrite';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const ROUTE = '/api/v1/controles-chaine';

/**
 * D221 (option B, D103) : contrôle d'intégrité de la chaîne des écritures validées, lancé à la demande (API) ou chaque nuit (tâche
 * du serveur). La base écrit elle-même le résultat de chaque contrôle, et la trace est en ajout seul.
 */
describeDb('Contrôle d’intégrité de la chaîne (D221)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.98.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  /** Falsification directe en base, déclencheurs coupés (seul un super-utilisateur le peut : jamais le rôle de l'API, D220). */
  async function falsifier(sql: string, params: unknown[] = []): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query('SET LOCAL session_replication_role = replica');
      await c.query(sql, params);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  /** Dossier avec `n` pièces validées, chaînées. */
  async function dossierAvecPieces(n: number): Promise<{ dossier: string; pieces: string[] }> {
    const [{ id: dossier }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai contrôle', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    const [{ id: exercice }] = await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2027-01-01', '2027-12-31') RETURNING id`, [
      dossier,
    ]);
    const [{ id: achat }] = await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, '601000', 'Achats') RETURNING id`, [dossier]);
    const [{ id: banque }] = await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, '521000', 'Banque') RETURNING id`, [dossier]);
    const [{ id: journal }] = await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'OD', 'OD', 'OD') RETURNING id`, [
      dossier,
    ]);
    const pieces: string[] = [];
    for (let i = 0; i < n; i++) {
      const [{ id }] = await q(
        `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par) VALUES ($1, $2, $3, '2027-02-01', $4, $5) RETURNING id`,
        [dossier, journal, exercice, `Pièce ${i}`, randomUUID()],
      );
      await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit) VALUES ($1, 1, $2, $3)`, [id, achat, 100 + i]);
      await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, credit) VALUES ($1, 2, $2, $3)`, [id, banque, 100 + i]);
      await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [id, randomUUID()]);
      pieces.push(id);
    }
    return { dossier, pieces };
  }

  const session = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return mfaSession(t, api, user.email);
  };
  const lancer = (token: string, dossierId: unknown) => api.call('POST', ROUTE, { token, ip: ip(), body: { dossierId } });
  const lister = (token: string, query = '') => api.call('GET', `${ROUTE}${query}`, { token, ip: ip() });
  /** Trace écrite directement, comme le ferait une application qui voudrait se déclarer « conforme ». */
  const tracer = (dossier: string, extra = `'CONFORME', 0`) =>
    q(
      `INSERT INTO comptabilite.controle_chaine (dossier_id, origine, lance_par, resultat, pieces_controlees) VALUES ($1, 'PLANIFIE', NULL, ${extra}) RETURNING *`,
      [dossier],
    );

  it('contrôleur : un dossier intact est conforme, avec le nombre de pièces ; trace et audit dans la même opération', async () => {
    const { dossier } = await dossierAvecPieces(3);
    const { token, userId } = await session([RoleCode.FinController]);
    const res = await lancer(token, dossier);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      dossierId: dossier,
      origine: 'MANUEL',
      lancePar: userId,
      resultat: 'CONFORME',
      piecesControlees: 3,
      pieceEnDefaut: null,
      rangEnDefaut: null,
      anomalie: null,
    });
    const audit = await t.prisma.db.auditLog.findMany({ where: { entityType: 'ControleChaine', entityId: res.body.id } });
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({ module: 'finance', action: 'CREATE', userId });
    expect(audit[0].newValue).toMatchObject({ dossierId: dossier, origine: 'MANUEL', resultat: 'CONFORME', piecesControlees: 3 });
  });

  it('pièce falsifiée : le contrôle la trouve (pièce, rang, anomalie)', async () => {
    const { dossier, pieces } = await dossierAvecPieces(3);
    await falsifier(`UPDATE comptabilite.piece SET libelle = 'Falsifié' WHERE id = $1`, [pieces[1]]);
    const { token } = await session([RoleCode.FinManager]);
    const res = await lancer(token, dossier);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ resultat: 'DEFAUT', pieceEnDefaut: pieces[1], rangEnDefaut: 2, anomalie: 'contenu modifié', piecesControlees: 3 });
  });

  it('la base écrit le résultat : une trace « conforme » écrite à la main sur une chaîne rompue devient « défaut »', async () => {
    const { dossier, pieces } = await dossierAvecPieces(2);
    await falsifier(`UPDATE comptabilite.piece SET date_piece = '2027-03-01' WHERE id = $1`, [pieces[0]]);
    const [ligne] = await tracer(dossier, `'CONFORME', 99`);
    expect(ligne).toMatchObject({ resultat: 'DEFAUT', piece_en_defaut: pieces[0], anomalie: 'contenu modifié', pieces_controlees: '2' });
    const [intact] = await tracer((await dossierAvecPieces(1)).dossier, `'DEFAUT', 7`);
    expect(intact).toMatchObject({ resultat: 'CONFORME', anomalie: null, pieces_controlees: '1' });
    // La date aussi vient de la base, jamais de l'application.
    const [date] = await q(
      `INSERT INTO comptabilite.controle_chaine (dossier_id, origine, resultat, pieces_controlees, lance_le) VALUES ($1, 'PLANIFIE', 'CONFORME', 0, '2000-01-01') RETURNING lance_le`,
      [dossier],
    );
    expect(Math.abs(new Date(date.lance_le).getTime() - Date.now())).toBeLessThan(60_000);
  });

  it('chaîne raccourcie d’un contrôle à l’autre (dernières pièces disparues, compteur ajusté) : défaut, que la chaîne seule ne voit pas', async () => {
    const { dossier, pieces } = await dossierAvecPieces(3);
    expect((await tracer(dossier))[0].resultat).toBe('CONFORME');
    await falsifier(`DELETE FROM comptabilite.ligne WHERE piece_id = $1`, [pieces[2]]);
    await falsifier(`DELETE FROM comptabilite.piece WHERE id = $1`, [pieces[2]]);
    await falsifier(`UPDATE comptabilite.compteur_piece SET dernier_numero = 2 WHERE journal_id = (SELECT journal_id FROM comptabilite.piece WHERE id = $1)`, [
      pieces[0],
    ]);
    expect(await q(`SELECT * FROM comptabilite.verifier_chaine($1)`, [dossier])).toEqual([]);
    const [ligne] = await tracer(dossier);
    expect(ligne).toMatchObject({ resultat: 'DEFAUT', piece_en_defaut: null, rang_en_defaut: '3', pieces_controlees: '2' });
    expect(ligne.anomalie).toMatch(/chaîne raccourcie : 2 pièces validées, 3 lors d'un contrôle précédent/);
  });

  it('trace en ajout seul, cohérente : ni modification, ni suppression, ni TRUNCATE ; auteur exigé pour un contrôle manuel', async () => {
    const { dossier } = await dossierAvecPieces(1);
    const [ligne] = await tracer(dossier);
    await expect(q(`UPDATE comptabilite.controle_chaine SET resultat = 'DEFAUT', anomalie = 'x' WHERE id = $1`, [ligne.id])).rejects.toThrow(/ajout seul/);
    await expect(q(`DELETE FROM comptabilite.controle_chaine WHERE id = $1`, [ligne.id])).rejects.toThrow(/ajout seul/);
    await expect(q(`TRUNCATE comptabilite.controle_chaine`)).rejects.toThrow(/ajout seul/);
    await expect(
      q(`INSERT INTO comptabilite.controle_chaine (dossier_id, origine, lance_par, resultat, pieces_controlees) VALUES ($1, 'MANUEL', NULL, 'CONFORME', 0)`, [
        dossier,
      ]),
    ).rejects.toThrow(/controle_auteur_selon_origine/);
    await expect(
      q(`INSERT INTO comptabilite.controle_chaine (dossier_id, origine, lance_par, resultat, pieces_controlees) VALUES ($1, 'PLANIFIE', $2, 'CONFORME', 0)`, [
        dossier,
        randomUUID(),
      ]),
    ).rejects.toThrow(/controle_auteur_selon_origine/);
    await expect(
      q(`INSERT INTO comptabilite.controle_chaine (dossier_id, origine, resultat, pieces_controlees) VALUES ($1, 'AUTRE', 'CONFORME', 0)`, [dossier]),
    ).rejects.toThrow(/check/);
  });

  it('tâche de nuit : un contrôle par dossier, origine planifiée, sans auteur ; audit sans compte', async () => {
    const { dossier } = await dossierAvecPieces(2);
    const bilan = await t.get(ControleIntegriteService).lancerPlanifie();
    expect(bilan.echecs).toEqual([]);
    const dossiers = await q(`SELECT id FROM comptabilite.dossier`);
    expect(bilan.controles.map((c) => c.dossierId).sort()).toEqual(dossiers.map((d) => d.id).sort());
    const mien = bilan.controles.find((c) => c.dossierId === dossier)!;
    expect(mien).toMatchObject({ origine: 'PLANIFIE', lancePar: null, resultat: 'CONFORME', piecesControlees: 2 });
    const [audit] = await t.prisma.db.auditLog.findMany({ where: { entityType: 'ControleChaine', entityId: mien.id } });
    expect(audit).toMatchObject({ userId: null, sessionId: null, device: 'tache-planifiee', action: 'CREATE' });
  });

  it('tâche de nuit : un dossier qui ne peut être contrôlé est signalé, sans empêcher les autres', async () => {
    const vu: string[] = [];
    const faux = {
      dossiers: async () => ['d1', 'd2', 'd3'],
      lancer: async (dossierId: string) => {
        vu.push(dossierId);
        if (dossierId === 'd2') throw new Error('base indisponible');
        return {
          id: `c-${dossierId}`,
          dossierId,
          lanceLe: new Date(),
          origine: 'PLANIFIE' as const,
          lancePar: null,
          resultat: 'CONFORME' as const,
          piecesControlees: 0,
          pieceEnDefaut: null,
          rangEnDefaut: null,
          anomalie: null,
        };
      },
      lister: async () => [],
      dossierExiste: async () => true,
      etatsDesDossiers: async () => [],
    };
    const service = new ControleIntegriteService(faux, { run: (travail) => travail() }, { record: async () => undefined }, { now: () => new Date() });
    const bilan = await service.lancerPlanifie();
    expect(vu).toEqual(['d1', 'd2', 'd3']);
    expect(bilan.echecs).toEqual(['d2']);
    expect(bilan.controles.map((c) => c.dossierId)).toEqual(['d1', 'd3']);
  });

  it('lecture : du plus récent au plus ancien, filtrable par dossier, limite bornée', async () => {
    const { dossier } = await dossierAvecPieces(1);
    const { token } = await session([RoleCode.FinAccountant]);
    for (let i = 0; i < 3; i++) await tracer(dossier);
    const res = await lister(token, `?dossierId=${dossier}&limite=2`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((c: { dossierId: string }) => c.dossierId === dossier)).toBe(true);
    expect(new Date(res.body[0].lanceLe).getTime()).toBeGreaterThanOrEqual(new Date(res.body[1].lanceLe).getTime());
    // Une chaîne inchangée reste conforme d'un contrôle à l'autre (le contrôle « chaîne raccourcie » ne compare qu'à la baisse).
    expect((await lister(token, `?dossierId=${dossier}`)).body.map((c: { resultat: string }) => c.resultat)).toEqual(['CONFORME', 'CONFORME', 'CONFORME']);
    for (const mauvais of ['?limite=0', '?limite=201', '?limite=abc', '?dossierId=pas-un-uuid', '?autre=1'])
      expect([mauvais, (await lister(token, mauvais)).status]).toEqual([mauvais, 400]);
  });

  it('droits (D103) : lancer réservé au contrôleur et au responsable comptable ; lire aussi au comptable ; les autres rôles, refusés', async () => {
    const { dossier } = await dossierAvecPieces(1);
    const attendus: Array<[RoleCode, number, number]> = [
      [RoleCode.FinController, 201, 200],
      [RoleCode.FinManager, 201, 200],
      [RoleCode.FinAccountant, 403, 200],
      [RoleCode.FinViewer, 403, 403],
      [RoleCode.FinRequester, 403, 403],
      [RoleCode.FinApprover, 403, 403],
      [RoleCode.FinClerk, 403, 403],
      [RoleCode.FinSignatory, 403, 403],
    ];
    for (const [role, pourLancer, pourLire] of attendus) {
      const { token } = await session([role]);
      expect([role, (await lancer(token, dossier)).status, (await lister(token)).status]).toEqual([role, pourLancer, pourLire]);
    }
  });

  it('alertes (D223, D104) : défaut tant que le dernier contrôle l’est ; levée par un contrôle conforme ; 48 h sans contrôle ; droit de lecture', async () => {
    const alertes = async (token: string) => api.call('GET', `${ROUTE}/alertes`, { token, ip: ip() });
    const { token } = await session([RoleCode.FinAccountant]);
    const { dossier, pieces } = await dossierAvecPieces(2);
    const mienne = async () =>
      ((await alertes(token)).body as Array<{ dossierId: string; raison: string; anomalie: string | null; rangEnDefaut: number | null }>).filter(
        (a) => a.dossierId === dossier,
      );
    expect(await mienne()).toEqual([]);
    await tracer(dossier);
    expect(await mienne()).toEqual([]);
    await falsifier(`UPDATE comptabilite.piece SET libelle = 'Falsifié' WHERE id = $1`, [pieces[1]]);
    expect(await mienne()).toEqual([]);
    await tracer(dossier);
    expect(await mienne()).toEqual([
      expect.objectContaining({ raison: 'DEFAUT', anomalie: 'contenu modifié', rangEnDefaut: 2, raisonSociale: 'Essai contrôle' }),
    ]);
    await falsifier(`UPDATE comptabilite.piece SET libelle = 'Pièce 1' WHERE id = $1`, [pieces[1]]);
    await tracer(dossier);
    expect(await mienne()).toEqual([]);
    // Tâche de nuit arrêtée : plus de 48 h après le dernier contrôle, l'alerte change de nature.
    t.horloge.avance = 49 * 3_600_000;
    try {
      const jeton = (await session([RoleCode.FinAccountant])).token;
      const res = await alertes(jeton);
      expect(res.status).toBe(200);
      expect((res.body as Array<{ dossierId: string; raison: string }>).filter((a) => a.dossierId === dossier)).toEqual([
        expect.objectContaining({ raison: 'SANS_CONTROLE', anomalie: null }),
      ]);
    } finally {
      t.horloge.avance = 0;
    }
    expect((await alertes((await session([RoleCode.FinViewer])).token)).status).toBe(403);
  });

  it('dossier inconnu : 404 sans trace ; identifiant invalide : 400', async () => {
    const { token } = await session([RoleCode.FinController]);
    const avant = await q(`SELECT count(*)::int AS n FROM comptabilite.controle_chaine`);
    expect((await lancer(token, randomUUID())).status).toBe(404);
    expect((await lancer(token, 'abc')).status).toBe(400);
    expect((await lancer(token, undefined)).status).toBe(400);
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.controle_chaine`)).toEqual(avant);
  });
});

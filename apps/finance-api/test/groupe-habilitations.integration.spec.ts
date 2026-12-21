import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { RoleCode } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/**
 * Rôles Finance qui couvrent toutes les routes comptables (lecture, saisie, validation, exports, contrôle). Pas l'administrateur
 * des comptes : il gère les sociétés et voit donc tout le groupe (D127).
 */
const TOUT_FINANCE = [RoleCode.FinManager, RoleCode.FinAccountant, RoleCode.FinController];

/**
 * Toutes les routes qui portent une société dans l'adresse. Le test « aucune route oubliée » compare cette liste aux routes
 * réellement servies par l'API : une nouvelle route `:dossierId` doit y être ajoutée, donc éprouvée.
 */
const ROUTES_SOCIETE: ReadonlyArray<{ methode: 'GET' | 'POST' | 'PUT' | 'DELETE'; chemin: string; corps?: unknown; gestion?: true }> = [
  { methode: 'GET', chemin: '/dossiers/:dossierId' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/exercices' },
  { methode: 'POST', chemin: '/dossiers/:dossierId/exercices', corps: {} },
  { methode: 'GET', chemin: '/dossiers/:dossierId/journaux' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/pieces' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/pieces/:pieceId' },
  { methode: 'POST', chemin: '/dossiers/:dossierId/pieces', corps: {} },
  { methode: 'PUT', chemin: '/dossiers/:dossierId/pieces/:pieceId', corps: {} },
  { methode: 'DELETE', chemin: '/dossiers/:dossierId/pieces/:pieceId' },
  { methode: 'POST', chemin: '/dossiers/:dossierId/pieces/:pieceId/validation', corps: {} },
  { methode: 'POST', chemin: '/dossiers/:dossierId/pieces/:pieceId/contrepassation', corps: {} },
  { methode: 'POST', chemin: '/dossiers/:dossierId/pieces/:pieceId/correction', corps: {} },
  { methode: 'GET', chemin: '/dossiers/:dossierId/editions/balance' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/editions/grand-livre' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/editions/journal' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/editions/tableau-de-bord' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/editions/:edition/:format' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/comptes' },
  // Création d'un compte : le RAF l'a aussi depuis D128, donc le périmètre s'applique à lui comme aux autres routes.
  { methode: 'POST', chemin: '/dossiers/:dossierId/comptes', corps: {} },
  // Réservées à qui gère les sociétés, qui voit tout le groupe (D127) : refusées (403) aux rôles Finance avant le périmètre.
  { methode: 'PUT', chemin: '/societes/:dossierId/identite', corps: {}, gestion: true },
  { methode: 'GET', chemin: '/societes/:dossierId' },
  { methode: 'GET', chemin: '/dossiers/:dossierId/taxes' },
  { methode: 'POST', chemin: '/dossiers/:dossierId/taxes', corps: {} },
  { methode: 'POST', chemin: '/dossiers/:dossierId/taxes/:codeId/versions', corps: {} },
  { methode: 'PUT', chemin: '/dossiers/:dossierId/taxes/:codeId/etat', corps: {} },
  { methode: 'GET', chemin: '/dossiers/:dossierId/modeles' },
  { methode: 'POST', chemin: '/dossiers/:dossierId/modeles', corps: {} },
  { methode: 'PUT', chemin: '/dossiers/:dossierId/modeles/:modeleId', corps: {} },
  { methode: 'PUT', chemin: '/dossiers/:dossierId/modeles/:modeleId/etat', corps: {} },
  { methode: 'GET', chemin: '/dossiers/:dossierId/tolerance-taxe' },
  { methode: 'PUT', chemin: '/dossiers/:dossierId/tolerance-taxe', corps: {} },
];

/**
 * G-a (D124, ADR-0025) : groupe de sociétés rattachées à Investally et habilitations par société ou sur tout le groupe. Une société
 * hors du périmètre est « introuvable » sur toutes les routes ; sans habilitation, une personne garde la tête de groupe (G-10).
 */
describeDb('Groupe Investally : rattachement et habilitations (G-a)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.96.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;
  const erreurSql = async (sql: string, params: unknown[] = []) => {
    try {
      await pool.query(sql, params);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  };

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  const societe = async (nom: string, mere: string | null = null): Promise<string> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, societe_mere_id) VALUES ($1, 'CM', 'CEMAC', 'XAF', 6, $2) RETURNING id`,
      [nom, mere],
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    return id as string;
  };
  const personne = async (roles: RoleCode[]) => {
    const { email } = await createUserWithRoles(t, roles);
    return mfaSession(t, api, email);
  };
  const appel = (methode: string, token: string, chemin: string, body?: unknown) =>
    api.call(methode, `/api/v1${chemin}`, { token, ip: ip(), ...(body === undefined ? {} : { body }) });
  const habiliter = (personneId: string, portee: 'GROUPE' | 'SOCIETE', dossierId: string | null) =>
    q(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, $2, $3) RETURNING id`, [personneId, portee, dossierId]);
  const adresse = (chemin: string, dossierId: string) =>
    chemin
      .replace(':dossierId', dossierId)
      .replace(':pieceId', randomUUID())
      .replace(':codeId', randomUUID())
      .replace(':modeleId', randomUUID())
      .replace(':edition', 'balance')
      .replace(':format', 'pdf');

  describe('garanties en base', () => {
    it('G1 et G2 : pas sa propre mère, un seul niveau de rattachement', async () => {
      const tete = await societe('Tête G2');
      const filiale = await societe('Filiale G2', tete);
      const seule = await societe('Seule G1');
      expect(await erreurSql(`UPDATE comptabilite.dossier SET societe_mere_id = id WHERE id = $1`, [seule])).toMatch(/dossier_pas_sa_propre_mere/);
      expect(
        await erreurSql(
          `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, societe_mere_id) VALUES ('Petite-fille', 'CM', 'CEMAC', 'XAF', 6, $1)`,
          [filiale],
        ),
      ).toMatch(/un seul niveau/);
      const autreTete = await societe('Autre tête G2');
      expect(await erreurSql(`UPDATE comptabilite.dossier SET societe_mere_id = $1 WHERE id = $2`, [autreTete, tete])).toMatch(/déjà des sociétés rattachées/);
      expect(await erreurSql(`DELETE FROM comptabilite.dossier WHERE id = $1`, [tete])).not.toBeNull();
    });

    it('H1 à H4 : portée cohérente, une seule active, jamais supprimée, seul le retrait change', async () => {
      const tete = await societe('Tête H');
      const p = randomUUID();
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, 'GROUPE', $2)`, [p, tete])).toMatch(
        /habilitation_portee_societe/,
      );
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee) VALUES ($1, 'SOCIETE')`, [p])).toMatch(/habilitation_portee_societe/);
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee) VALUES ($1, 'TOUT')`, [p])).toMatch(/habilitation_portee/);
      const [{ id }] = await habiliter(p, 'SOCIETE', tete);
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, 'SOCIETE', $2)`, [p, tete])).toMatch(
        /habilitation_active_societe/,
      );
      await habiliter(p, 'GROUPE', null);
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee) VALUES ($1, 'GROUPE')`, [p])).toMatch(/habilitation_active_groupe/);
      expect(await erreurSql(`DELETE FROM comptabilite.habilitation WHERE id = $1`, [id])).toMatch(/jamais supprimée/);
      expect(await erreurSql(`UPDATE comptabilite.habilitation SET portee = 'GROUPE', dossier_id = NULL WHERE id = $1`, [id])).toMatch(/seul son retrait/);
      await q(`UPDATE comptabilite.habilitation SET retiree_le = now() WHERE id = $1`, [id]);
      expect(await erreurSql(`UPDATE comptabilite.habilitation SET retiree_le = NULL WHERE id = $1`, [id])).toMatch(/déjà retirée/);
      // Retirée, elle libère la place : une nouvelle habilitation identique est possible.
      expect(await erreurSql(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, 'SOCIETE', $2)`, [p, tete])).toBeNull();
    });
  });

  describe('périmètre sur les routes', () => {
    it('aucune route « :dossierId » de l’API n’échappe au balayage', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const instance = t.app.getHttpAdapter().getInstance() as any;
      const pile = (instance.router ?? instance._router).stack as Array<{ route?: { path: string; methods: Record<string, boolean> } }>;
      const servies = pile
        .filter((c) => c.route && c.route.path.includes(':dossierId'))
        .flatMap((c) => Object.keys(c.route!.methods).map((m) => `${m.toUpperCase()} ${c.route!.path.replace(/^\/api\/v1/, '')}`))
        .sort();
      expect(servies).toEqual(ROUTES_SOCIETE.map((r) => `${r.methode} ${r.chemin}`).sort());
    });

    it('sans habilitation : la tête de groupe reste ouverte, une société rattachée est introuvable partout (404) et le refus est audité', async () => {
      const tete = await societe('Investally (essai périmètre)');
      const filiale = await societe('Investudy (essai périmètre)', tete);
      const { token, userId } = await personne(TOUT_FINANCE);

      expect((await appel('GET', token, `/dossiers/${tete}/exercices`)).status).toBe(200);
      for (const route of ROUTES_SOCIETE) {
        const res = await appel(route.methode, token, adresse(route.chemin, filiale), route.corps);
        const attendu = route.gestion ? 403 : 404;
        expect({ route: `${route.methode} ${route.chemin}`, statut: res.status }).toEqual({ route: `${route.methode} ${route.chemin}`, statut: attendu });
      }
      const liste = (await appel('GET', token, '/dossiers')).body as Array<{ id: string }>;
      expect(liste.map((d) => d.id)).toContain(tete);
      expect(liste.map((d) => d.id)).not.toContain(filiale);
      const refus = await q(
        `SELECT count(*)::int AS n FROM audit.audit_logs WHERE entity_type = 'Dossier' AND entity_id = $1 AND action = 'ACCESS_DENIED' AND user_id = $2`,
        [filiale, userId],
      );
      expect(refus[0].n).toBeGreaterThan(0);
    });

    it('qui gère les sociétés voit tout le groupe sans habilitation (D127)', async () => {
      const tete = await societe('Investally (essai gestionnaire)');
      const filiale = await societe('Investudy (essai gestionnaire)', tete);
      for (const role of [RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin]) {
        const { token } = await personne([role]);
        expect((await appel('GET', token, `/dossiers/${filiale}/comptes`)).status).toBe(200);
        expect((await appel('GET', token, `/societes/${filiale}`)).status).toBe(200);
        expect(((await appel('GET', token, '/dossiers')).body as Array<{ id: string }>).map((d) => d.id)).toEqual(expect.arrayContaining([tete, filiale]));
      }
    });

    it('un identifiant mal formé reste refusé par la validation de la route (400), pas par le périmètre', async () => {
      const { token } = await personne(TOUT_FINANCE);
      expect((await appel('GET', token, '/dossiers/pas-un-identifiant/exercices')).status).toBe(400);
    });

    it('habilitation SOCIETE : la société désignée seulement, plus la tête de groupe', async () => {
      const tete = await societe('Investally (essai société)');
      const filiale = await societe('Investudy (essai société)', tete);
      const { token, userId } = await personne(TOUT_FINANCE);
      await habiliter(userId, 'SOCIETE', filiale);

      expect((await appel('GET', token, `/dossiers/${filiale}/exercices`)).status).toBe(200);
      expect((await appel('GET', token, `/dossiers/${tete}/exercices`)).status).toBe(404);
      const ids = ((await appel('GET', token, '/dossiers')).body as Array<{ id: string }>).map((d) => d.id);
      expect(ids).toEqual([filiale]);
    });

    it('habilitation GROUPE : toutes les sociétés, y compris une société créée après', async () => {
      const tete = await societe('Investally (essai groupe)');
      const { token, userId } = await personne(TOUT_FINANCE);
      await habiliter(userId, 'GROUPE', null);
      const nouvelle = await societe('Nouvelle filiale (essai groupe)', tete);
      expect((await appel('GET', token, `/dossiers/${tete}/exercices`)).status).toBe(200);
      expect((await appel('GET', token, `/dossiers/${nouvelle}/exercices`)).status).toBe(200);
    });

    it('un retrait vaut dès la requête suivante', async () => {
      const tete = await societe('Investally (essai retrait)');
      const filiale = await societe('Filiale (essai retrait)', tete);
      const { token, userId } = await personne(TOUT_FINANCE);
      const [{ id }] = await habiliter(userId, 'SOCIETE', filiale);
      expect((await appel('GET', token, `/dossiers/${filiale}/exercices`)).status).toBe(200);
      await q(`UPDATE comptabilite.habilitation SET retiree_le = now() WHERE id = $1`, [id]);
      expect((await appel('GET', token, `/dossiers/${filiale}/exercices`)).status).toBe(404);
    });

    it('contrôle d’intégrité : lancement, liste et alertes limités au périmètre', async () => {
      const tete = await societe('Investally (essai intégrité)');
      const filiale = await societe('Filiale (essai intégrité)', tete);
      const { token, userId } = await personne([RoleCode.FinController, RoleCode.FinManager]);
      await habiliter(userId, 'SOCIETE', tete);
      // Une filiale a un contrôle (lancé par la tâche de nuit) ; une autre, créée il y a trois jours sans contrôle, est en alerte :
      // ni l'un ni l'autre ne doivent apparaître pour cette personne.
      const ancienne = await societe('Filiale ancienne (essai intégrité)', tete);
      await q(`UPDATE comptabilite.dossier SET created_at = now() - interval '3 days' WHERE id = $1`, [ancienne]);
      await q(`INSERT INTO comptabilite.controle_chaine (dossier_id, origine, resultat, pieces_controlees) VALUES ($1, 'PLANIFIE', 'DEFAUT', 0)`, [filiale]);

      expect((await appel('POST', token, '/controles-chaine', { dossierId: filiale })).status).toBe(404);
      expect((await appel('POST', token, '/controles-chaine', { dossierId: tete })).status).toBe(201);
      expect((await appel('GET', token, `/controles-chaine?dossierId=${filiale}`)).status).toBe(404);
      const liste = (await appel('GET', token, '/controles-chaine?limite=200')).body as Array<{ dossierId: string }>;
      expect(liste.length).toBeGreaterThan(0);
      expect(liste.every((c) => c.dossierId === tete)).toBe(true);
      const alertes = (await appel('GET', token, '/controles-chaine/alertes')).body as Array<{ dossierId: string }>;
      expect(alertes.map((a) => a.dossierId)).not.toContain(ancienne);
      // Témoin : avec la portée GROUPE, la même personne voit le contrôle et l'alerte de la filiale.
      await habiliter(userId, 'GROUPE', null);
      expect(((await appel('GET', token, '/controles-chaine?limite=200')).body as Array<{ dossierId: string }>).map((c) => c.dossierId)).toContain(filiale);
      expect(((await appel('GET', token, '/controles-chaine/alertes')).body as Array<{ dossierId: string }>).map((a) => a.dossierId)).toContain(ancienne);
    });
  });

  describe('gestion des habilitations (finance.companies.manage)', () => {
    it('réservée aux administrateurs des comptes : 403 pour les rôles Finance, 401 sans jeton', async () => {
      const { token } = await personne([RoleCode.FinManager, RoleCode.FinAccountant, RoleCode.FinController, RoleCode.FinSignatory, RoleCode.FinClerk]);
      expect((await appel('GET', token, '/habilitations')).status).toBe(403);
      expect((await appel('POST', token, '/habilitations', { personneId: randomUUID(), portee: 'GROUPE' })).status).toBe(403);
      expect((await api.call('GET', '/api/v1/habilitations', { ip: ip() })).status).toBe(401);
    });

    it('accorder, lister, retirer, avec audit ; doublon 409, société inconnue 404, demande incohérente 400', async () => {
      const tete = await societe('Investally (essai gestion)');
      const filiale = await societe('Investudy (essai gestion)', tete);
      const admin = await personne([RoleCode.AccountsAdmin]);
      const cible = await personne(TOUT_FINANCE);

      const accordee = await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'SOCIETE', dossierId: filiale });
      expect(accordee.status).toBe(201);
      expect(accordee.body).toMatchObject({
        personneId: cible.userId,
        portee: 'SOCIETE',
        dossierId: filiale,
        raisonSociale: 'Investudy (essai gestion)',
        retireeLe: null,
      });
      expect((await appel('GET', cible.token, `/dossiers/${filiale}/exercices`)).status).toBe(200);

      expect((await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'SOCIETE', dossierId: filiale })).status).toBe(409);
      expect((await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'SOCIETE', dossierId: randomUUID() })).status).toBe(404);
      expect((await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'GROUPE', dossierId: filiale })).status).toBe(400);
      expect((await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'SOCIETE' })).status).toBe(400);
      expect((await appel('POST', admin.token, '/habilitations', { personneId: 'pas-un-identifiant', portee: 'GROUPE' })).status).toBe(400);
      expect((await appel('POST', admin.token, '/habilitations', { personneId: admin.userId, portee: 'GROUPE' })).status).toBe(400);

      const liste = ((await appel('GET', admin.token, '/habilitations')).body as { habilitations: Array<{ id: string }> }).habilitations;
      expect(liste.map((h) => h.id)).toContain(accordee.body.id);

      const retrait = await appel('POST', admin.token, `/habilitations/${accordee.body.id}/retrait`);
      expect(retrait.status).toBe(200);
      expect(retrait.body.retireeLe).not.toBeNull();
      expect((await appel('POST', admin.token, `/habilitations/${accordee.body.id}/retrait`)).status).toBe(409);
      expect((await appel('POST', admin.token, `/habilitations/${randomUUID()}/retrait`)).status).toBe(404);
      expect((await appel('GET', cible.token, `/dossiers/${filiale}/exercices`)).status).toBe(404);

      const audits = await q(`SELECT action, user_id FROM audit.audit_logs WHERE entity_type = 'Habilitation' AND entity_id = $1 ORDER BY created_at, id`, [
        accordee.body.id,
      ]);
      expect(audits.map((a) => a.action)).toEqual(['CREATE', 'UPDATE']);
      expect(audits.every((a) => a.user_id === admin.userId)).toBe(true);
    });

    it('le compte de secours a les mêmes droits que l’administrateur des comptes', async () => {
      const secours = await personne([RoleCode.EmergencyAdmin]);
      expect((await appel('GET', secours.token, '/habilitations')).status).toBe(200);
    });
  });
});

import 'reflect-metadata';
import { createHash, randomBytes } from 'node:crypto';
import { Plateforme, RoleCode } from '@investally/acces';
import { Api, ORIGINES, createUserWithRoles, grantRoleDirectly, mfaSession, startRbacApp } from './support/rbac-http';
import { TEST_PASSWORD, TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const NIL = '00000000-0000-7000-8000-000000000000';
/** Jeton de service du test, tiré au hasard à chaque exécution : seule son empreinte est donnée au service (SERVICE_TOKENS). */
const JETON_RH = randomBytes(32).toString('base64url');

/**
 * CPT-1 de bout en bout sur l'application réelle et une base jetable : une session et un cookie par plateforme (D82),
 * droits de la plateforme dans le jeton (LC-2), révocation par plateforme ou totale (IW-4), interface interne (LC-1, LC-4).
 */
describeDb('Plateformes et interface interne (PostgreSQL)', () => {
  let t: TestApp;
  let api: Api;
  beforeAll(async () => {
    process.env.SERVICE_TOKENS = `RH=${createHash('sha256').update(JETON_RH).digest('hex')}`;
    ({ t, api } = await startRbacApp());
  }, 60_000);
  afterAll(async () => {
    await t.close();
    delete process.env.SERVICE_TOKENS;
  });

  const connexion = (email: string, plateforme: Plateforme, ip: string) =>
    api.call('POST', '/api/v1/auth/login', { body: { email, password: TEST_PASSWORD }, ip, headers: { origin: ORIGINES[plateforme] } });
  const cookieDe = (res: { headers: Headers }, nom: string) => res.headers.getSetCookie().find((c) => c.startsWith(`${nom}=`));
  const interne = (path: string, headers: Record<string, string> = { authorization: `Bearer ${JETON_RH}` }) =>
    fetch(`${t.baseUrl}${path}`, { headers: { 'user-agent': 'service-rh', ...headers } });

  describe('connexion par plateforme', () => {
    it("l'origine désigne la plateforme : session, cookie et réponse de cette plateforme ; deux plateformes = deux sessions", async () => {
      // La Direction entre dans la RH et dans le CRM (D93 : un compte d'administration n'entre que dans l'Administration).
      const { email } = await createUserWithRoles(t, [RoleCode.Direction]);
      const rh = await connexion(email, Plateforme.Rh, '10.120.0.1');
      expect(rh.status).toBe(200);
      expect(rh.body.plateforme).toBe('RH');
      const cookieRh = cookieDe(rh, 'inv_session_rh');
      expect(cookieRh).toMatch(/HttpOnly/i);
      expect(cookieRh).toMatch(/SameSite=Strict/i);
      expect(cookieRh).toMatch(/Path=\/api\/v1\/auth/);
      expect(cookieDe(rh, 'inv_session_crm')).toBeUndefined();

      const crm = await connexion(email, Plateforme.Crm, '10.120.0.2');
      expect(crm.status).toBe(200);
      expect(cookieDe(crm, 'inv_session_crm')).toBeDefined();
      expect(crm.body.sessionId).not.toBe(rh.body.sessionId);
      const sessions = await t.prisma.db.userSession.findMany({ where: { userId: rh.body.userId }, orderBy: { loggedInAt: 'asc' } });
      expect(sessions.map((s) => s.plateforme)).toEqual(['RH', 'CRM']);

      // Audience du jeton = la plateforme ; le droit d'administration de la Direction (journal d'audit) n'apparaît pas dans le jeton RH.
      const payload = JSON.parse(Buffer.from(rh.body.accessToken.split('.')[1], 'base64url').toString());
      expect(payload.aud).toBe('investally:rh');
      expect(Object.keys(payload.droits).some((p) => p.startsWith('audit.') || p.startsWith('bd.'))).toBe(false);
    });

    it("un compte sans droit propre sur une plateforme n'y entre pas (401 neutre), mais entre dans la RH", async () => {
      const { email } = await createUserWithRoles(t, [RoleCode.AccountManager]);
      const refus = await connexion(email, Plateforme.Administration, '10.120.1.1');
      expect(refus.status).toBe(401);
      // Réponse identique à un mauvais mot de passe : rien ne révèle que le compte existe ni qu'il entre ailleurs.
      const mauvais = await api.call('POST', '/api/v1/auth/login', {
        body: { email, password: 'mauvais mot de passe' },
        ip: '10.120.1.4',
        headers: { origin: ORIGINES[Plateforme.Administration] },
      });
      expect(refus.body).toEqual(mauvais.body);
      expect((await connexion(email, Plateforme.Finance, '10.120.1.2')).status).toBe(401);
      expect((await connexion(email, Plateforme.Rh, '10.120.1.3')).status).toBe(200);
    });

    it("le cookie d'une plateforme ne rafraîchit pas une autre plateforme", async () => {
      const { email } = await createUserWithRoles(t, [RoleCode.Direction]);
      const rh = await connexion(email, Plateforme.Rh, '10.120.2.1');
      const paire = cookieDe(rh, 'inv_session_rh')!.split(';')[0];
      // Même valeur présentée sous le nom du cookie CRM, depuis l'origine CRM : refusée.
      const croise = await api.call('POST', '/api/v1/auth/refresh', {
        ip: '10.120.2.2',
        cookie: paire.replace('inv_session_rh', 'inv_session_crm'),
        headers: { origin: ORIGINES[Plateforme.Crm] },
      });
      expect(croise.status).toBe(401);
      // Le cookie RH depuis l'origine CRM n'est pas lu : 401 également.
      expect((await api.call('POST', '/api/v1/auth/refresh', { ip: '10.120.2.3', cookie: paire, headers: { origin: ORIGINES[Plateforme.Crm] } })).status).toBe(
        401,
      );
    });
  });

  describe('droits limités à la plateforme du jeton', () => {
    it("un jeton RH, même d'un compte qui détiendrait les droits d'administration (cumul hérité), est refusé sur les routes d'administration (403) ; le jeton Administration passe", async () => {
      // Le cumul est interdit (D93) : on le force en base pour éprouver la garde de plateforme seule.
      const { id, email } = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
      await grantRoleDirectly(t, id, RoleCode.Hr);
      const rh = await mfaSession(t, api, email, '10.120.3.1', 0, Plateforme.Rh);
      for (const path of ['/api/v1/admin/users', '/api/v1/admin/roles', '/api/v1/admin/exports/users']) {
        expect((await api.call('GET', path, { token: rh.token, ip: '10.120.3.1' })).status).toBe(403);
      }
      // Les permissions transverses (ses propres sessions) restent utilisables depuis la RH.
      expect((await api.call('GET', '/api/v1/auth/sessions', { token: rh.token, ip: '10.120.3.1' })).status).toBe(200);

      const admin = await mfaSession(t, api, email, '10.120.3.2', 0, Plateforme.Administration);
      expect((await api.call('GET', '/api/v1/admin/users', { token: admin.token, ip: '10.120.3.2' })).status).toBe(200);
      const refus = await t.prisma.db.auditLog.findMany({ where: { userId: rh.userId, action: 'ACCESS_DENIED' } });
      expect(refus.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('révocation par plateforme (IW-4)', () => {
    it('coupe la seule plateforme demandée, puis toutes ; 400 pour une plateforme inconnue ; chaque révocation est auditée', async () => {
      const boss = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
      const cible = await createUserWithRoles(t, [RoleCode.Direction]);
      const admin = await mfaSession(t, api, boss.email, '10.120.4.1', 0, Plateforme.Administration);
      const rh = await connexion(cible.email, Plateforme.Rh, '10.120.4.2');
      const adm = await connexion(cible.email, Plateforme.Crm, '10.120.4.3');
      const revoke = (body?: unknown) => api.call('POST', `/api/v1/admin/users/${cible.id}/sessions/revoke`, { token: admin.token, ip: '10.120.4.1', body });

      expect((await revoke({ plateforme: 'COMPTA' })).status).toBe(400);
      const une = await revoke({ plateforme: 'RH' });
      expect(une.status).toBe(200);
      expect(une.body).toEqual({ revoked: 1 });
      const etat = async (id: string) => (await t.prisma.db.userSession.findUniqueOrThrow({ where: { id } })).revokedAt;
      expect(await etat(rh.body.sessionId)).not.toBeNull();
      expect(await etat(adm.body.sessionId)).toBeNull();

      const toutes = await revoke();
      expect(toutes.body).toEqual({ revoked: 1 });
      expect(await etat(adm.body.sessionId)).not.toBeNull();

      const traces = await t.prisma.db.auditLog.findMany({ where: { entityId: cible.id, action: 'SESSION_REVOKE' }, orderBy: { createdAt: 'asc' } });
      expect(traces.map((a) => (a.newValue as { event: string }).event)).toEqual(['platform_sessions_revoked', 'all_sessions_revoked']);
      expect(traces[0].newValue).toMatchObject({ plateforme: 'RH', count: 1 });
      expect(traces.every((a) => a.userId === admin.userId)).toBe(true);
    });
  });

  describe('interface interne (jeton de service)', () => {
    it("401 sans jeton, avec un jeton inconnu ou avec un jeton de session ; 404 si la requête est relayée par l'aiguilleur", async () => {
      const { email } = await createUserWithRoles(t, [RoleCode.Direction]);
      const session = await mfaSession(t, api, email, '10.120.5.1', 0, Plateforme.Rh);
      expect((await interne(`/interne/v1/sessions/${NIL}`, {})).status).toBe(401);
      expect((await interne(`/interne/v1/sessions/${NIL}`, { authorization: `Bearer ${randomBytes(32).toString('base64url')}` })).status).toBe(401);
      expect((await interne(`/interne/v1/sessions/${NIL}`, { authorization: `Bearer ${session.token}` })).status).toBe(401);
      expect((await interne(`/interne/v1/sessions/${NIL}`, { authorization: `Bearer ${JETON_RH}`, 'x-forwarded-for': '203.0.113.9' })).status).toBe(404);
      expect((await interne(`/interne/v1/comptes`, { authorization: `Bearer ${JETON_RH}`, 'x-forwarded-host': 'rh.exemple.cm' })).status).toBe(404);
      // L'interface interne n'existe pas sous /api (ce que l'aiguilleur relaie).
      expect((await interne(`/api/v1/interne/v1/sessions/${NIL}`)).status).toBe(404);
    });

    it("état d'une session : actif avec compte et plateforme, puis inactif après révocation ; jamais mis en cache", async () => {
      const { email } = await createUserWithRoles(t, [RoleCode.Hr]);
      const rh = await connexion(email, Plateforme.Rh, '10.120.6.1');
      const actif = await interne(`/interne/v1/sessions/${rh.body.sessionId}`);
      expect(actif.status).toBe(200);
      expect(actif.headers.get('cache-control')).toBe('no-store');
      expect(await actif.json()).toEqual({ active: true, utilisateur: rh.body.userId, plateforme: 'RH' });

      await api.call('POST', '/api/v1/auth/logout', { token: rh.body.accessToken, ip: '10.120.6.1' });
      expect(await (await interne(`/interne/v1/sessions/${rh.body.sessionId}`)).json()).toEqual({ active: false });
      expect(await (await interne(`/interne/v1/sessions/${NIL}`)).json()).toEqual({ active: false });
      expect((await interne('/interne/v1/sessions/pas-un-uuid')).status).toBe(400);
    });

    it('lecture et recherche des comptes : nom, e-mail, statut ; aucun secret ; compte inconnu introuvable ; recherche bornée', async () => {
      const { id, email } = await createUserWithRoles(t, [RoleCode.Hr], { name: 'Compte Interne' });
      const lu = await interne(`/interne/v1/comptes/${id}`);
      expect(lu.status).toBe(200);
      const corps = await lu.json();
      expect(corps).toEqual({ id, nom: 'Compte Interne', email, statut: 'ACTIVE' });
      expect(JSON.stringify(corps)).not.toMatch(/hash|mfa|secret|password/i);

      const trouves = (await (await interne(`/interne/v1/comptes?recherche=${encodeURIComponent(email)}`)).json()) as { id: string }[];
      expect(trouves.map((c) => c.id)).toEqual([id]);
      expect((await interne(`/interne/v1/comptes/${NIL}`)).status).toBe(404);
      expect((await interne('/interne/v1/comptes?limite=500')).status).toBe(400);
    });

    it('lecture par lot et comptes assignables (API RH, CPT-2) : inconnus omis, désactivés exclus, lots bornés à 200 UUID', async () => {
      const a = await createUserWithRoles(t, [RoleCode.Hr], { name: 'Aa Lot' });
      const b = await createUserWithRoles(t, [RoleCode.Support], { name: 'Bb Lot' });
      const lot = (await (await interne(`/interne/v1/comptes/lot?ids=${a.id},${b.id},${NIL}`)).json()) as { id: string }[];
      expect(lot.map((c) => c.id).sort()).toEqual([a.id, b.id].sort());
      expect((await interne('/interne/v1/comptes/lot')).status).toBe(400);
      expect((await interne('/interne/v1/comptes/lot?ids=pas-un-uuid')).status).toBe(400);
      expect((await interne(`/interne/v1/comptes/lot?ids=${Array(201).fill(NIL).join(',')}`)).status).toBe(400);

      await t.prisma.db.user.update({ where: { id: b.id }, data: { status: 'DISABLED' } });
      const assignables = (await (await interne('/interne/v1/comptes/assignables')).json()) as { id: string; nom: string; statut: string }[];
      expect(assignables.map((c) => c.id)).toContain(a.id);
      expect(assignables.map((c) => c.id)).not.toContain(b.id);
      expect(assignables.every((c) => ['ACTIVE', 'PENDING'].includes(c.statut))).toBe(true);
      const noms = assignables.map((c) => c.nom);
      expect(noms).toEqual([...noms].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)));
      // Sans jeton de service : introuvable, comme le reste de l'interface interne.
      expect((await fetch(`${t.baseUrl}/interne/v1/comptes/assignables`)).status).not.toBe(200);
    });
  });
});

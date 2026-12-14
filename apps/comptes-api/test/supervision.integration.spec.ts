import 'reflect-metadata';
import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { Plateforme, ROLES_D_ADMINISTRATION, RoleCode } from '@investally/acces';
import { Api, ORIGINES, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TEST_PASSWORD, TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/** Supervision (D93, CPT4-4) et compte de secours (CPT4-5), sur la vraie base et en HTTP. */
describeDb('Supervision et compte de secours (PostgreSQL)', () => {
  let t: TestApp;
  let api: Api;
  let rh: Server;
  const previous = process.env.SERVICE_HEALTH_URLS;

  beforeAll(async () => {
    // Une fausse API RH qui répond, et une sonde vers un port fermé : la supervision doit montrer l'une en marche, l'autre en panne.
    rh = createServer((req, res) => {
      res.statusCode = req.url === '/health/ready' ? 200 : 404;
      res.end('{"status":"ok"}');
    });
    await new Promise<void>((resolve) => rh.listen(0, '127.0.0.1', resolve));
    const port = (rh.address() as AddressInfo).port;
    process.env.SERVICE_HEALTH_URLS = `RH=http://127.0.0.1:${port}/health/ready;FINANCE=http://127.0.0.1:1/health/ready`;
    ({ t, api } = await startRbacApp());
  }, 60_000);
  afterAll(async () => {
    await t.close();
    await new Promise<void>((resolve) => rh.close(() => resolve()));
    if (previous === undefined) delete process.env.SERVICE_HEALTH_URLS;
    else process.env.SERVICE_HEALTH_URLS = previous;
  });

  let ipCounter = 0;
  const nextIp = () => `10.94.${Math.floor(++ipCounter / 200)}.${(ipCounter % 200) + 1}`;
  async function sessionOf(roles: RoleCode[], plateforme?: Plateforme) {
    const user = await createUserWithRoles(t, roles);
    const ip = nextIp();
    return { ...user, ip, session: await mfaSession(t, api, user.email, ip, 0, plateforme) };
  }
  const get = (who: { session: { token: string }; ip: string }, path: string) => api.call('GET', path, { token: who.session.token, ip: who.ip });

  const READ_ROUTES = ['sessions', 'logins', 'denials', 'journal', 'services'].map((r) => `/api/v1/admin/supervision/${r}`);

  it('le superviseur lit les cinq écrans, sans cache ; il ne voit ni les comptes, ni les demandes, ni les exports, et ne peut rien modifier', async () => {
    const supervisor = await sessionOf([RoleCode.Supervisor]);
    expect(supervisor.session.plateforme).toBe(Plateforme.Administration);
    for (const path of READ_ROUTES) {
      const res = await get(supervisor, path);
      expect([path, res.status]).toEqual([path, 200]);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    const target = await createUserWithRoles(t, [RoleCode.Support]);
    for (const [method, path] of [
      ['GET', '/api/v1/admin/users'],
      ['GET', '/api/v1/admin/requests'],
      ['GET', '/api/v1/admin/exports/users'],
      ['POST', `/api/v1/admin/users/${target.id}/disable`],
      ['POST', `/api/v1/admin/users/${target.id}/sessions/revoke`],
      ['PUT', `/api/v1/admin/users/${target.id}/roles`],
    ] as const) {
      const res = await api.call(method, path, {
        token: supervisor.session.token,
        ip: supervisor.ip,
        body: method === 'PUT' ? { roles: ['SUPPORT'] } : method === 'POST' ? {} : undefined,
      });
      expect([method, path, res.status]).toEqual([method, path, 403]);
    }
  });

  it("un administrateur des comptes lit aussi la supervision ; un compte métier, même la Direction qui lit l'audit au CRM, est refusé", async () => {
    const admin = await sessionOf([RoleCode.AccountsAdmin]);
    for (const path of READ_ROUTES) expect([path, (await get(admin, path)).status]).toEqual([path, 200]);
    for (const roles of [[RoleCode.Direction], [RoleCode.Hr]]) {
      const user = await sessionOf(roles, Plateforme.Rh);
      for (const path of READ_ROUTES) expect([roles[0], path, (await get(user, path)).status]).toEqual([roles[0], path, 403]);
    }
  });

  it('sessions ouvertes : toutes plateformes, avec le compte, sans aucun secret ; une session fermée disparaît', async () => {
    const supervisor = await sessionOf([RoleCode.Supervisor]);
    const hr = await sessionOf([RoleCode.Hr], Plateforme.Rh);
    const res = await get(supervisor, '/api/v1/admin/supervision/sessions');
    const row = res.body.items.find((s: { id: string }) => s.id === hr.session.sessionId);
    expect(row).toMatchObject({ plateforme: 'RH', ipAddress: hr.ip, mfaVerified: true, user: { id: hr.id, email: hr.email.toLowerCase() } });
    expect(Object.keys(row).sort()).toEqual(['device', 'id', 'ipAddress', 'lastSeenAt', 'loggedInAt', 'mfaVerified', 'plateforme', 'riskLevel', 'user']);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|mfaSecret|tokenHash/);

    await t.prisma.db.userSession.update({ where: { id: hr.session.sessionId }, data: { revokedAt: new Date(), revokedReason: 'test' } });
    const after = await get(supervisor, '/api/v1/admin/supervision/sessions');
    expect(after.body.items.some((s: { id: string }) => s.id === hr.session.sessionId)).toBe(false);
  });

  it('connexions, refus et journal : chaque flux ne montre que ses actions, du plus récent au plus ancien, avec un curseur', async () => {
    const supervisor = await sessionOf([RoleCode.Supervisor]);
    const hr = await sessionOf([RoleCode.Hr], Plateforme.Rh);
    // Un échec de connexion, un refus d'accès (le compte RH sur une route d'administration) et une action sur un compte.
    await api.call('POST', '/api/v1/auth/login', {
      body: { email: hr.email, password: 'mauvais mot de passe 42' },
      ip: hr.ip,
      headers: { origin: ORIGINES[Plateforme.Rh] },
    });
    expect((await get(hr, '/api/v1/admin/users')).status).toBe(403);
    const admin = await sessionOf([RoleCode.AccountsAdmin]);
    const target = await createUserWithRoles(t, [RoleCode.Support]);
    expect((await api.call('POST', `/api/v1/admin/users/${target.id}/disable`, { token: admin.session.token, ip: admin.ip, body: {} })).status).toBe(200);

    const logins = await get(supervisor, '/api/v1/admin/supervision/logins?limit=100');
    expect(new Set(logins.body.items.map((e: { action: string }) => e.action))).toEqual(new Set(['LOGIN', 'LOGIN_FAILED']));
    expect(logins.body.items.find((e: { action: string; user: { id: string } | null }) => e.action === 'LOGIN_FAILED' && e.user?.id === hr.id)).toMatchObject({
      ipAddress: hr.ip,
    });
    const times = logins.body.items.map((e: { at: string }) => e.at);
    expect([...times].sort().reverse()).toEqual(times);

    const denials = await get(supervisor, '/api/v1/admin/supervision/denials?limit=100');
    expect(new Set(denials.body.items.map((e: { action: string }) => e.action))).toEqual(new Set(['ACCESS_DENIED']));
    expect(denials.body.items.some((e: { user: { id: string } | null }) => e.user?.id === hr.id)).toBe(true);

    const journal = await get(supervisor, '/api/v1/admin/supervision/journal?limit=100');
    expect(journal.body.items.some((e: { action: string }) => ['LOGIN', 'LOGIN_FAILED', 'ACCESS_DENIED'].includes(e.action))).toBe(false);
    expect(journal.body.items.find((e: { entityId: string }) => e.entityId === target.id)).toMatchObject({ user: { id: admin.id } });

    const first = await get(supervisor, '/api/v1/admin/supervision/logins?limit=1');
    expect(first.body.items).toHaveLength(1);
    expect(first.body.windowDays).toBe(90);
    const second = await get(supervisor, `/api/v1/admin/supervision/logins?limit=1&before=${encodeURIComponent(first.body.nextBefore)}`);
    expect(second.body.items[0].at < first.body.items[0].at).toBe(true);
    expect((await get(supervisor, '/api/v1/admin/supervision/logins?limit=101')).status).toBe(400);
    expect((await get(supervisor, '/api/v1/admin/supervision/logins?before=hier')).status).toBe(400);
  });

  it('état des services : le service des comptes et la RH en marche, un service injoignable en panne ; aucun corps de sonde renvoyé', async () => {
    const supervisor = await sessionOf([RoleCode.Supervisor]);
    const res = await get(supervisor, '/api/v1/admin/supervision/services');
    expect(res.body.services.map((s: { service: string; status: string }) => [s.service, s.status])).toEqual([
      ['COMPTES', 'UP'],
      ['RH', 'UP'],
      ['FINANCE', 'DOWN'],
    ]);
    expect(res.body.checkedAt).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toContain('"ok"');
  });

  it("compte de secours : chaque connexion crée une alerte et un bilan d'envoi audité ; un administrateur l'acquitte, jamais le compte de secours ni le superviseur", async () => {
    const supervisor = await sessionOf([RoleCode.Supervisor]);
    const admin = await sessionOf([RoleCode.AccountsAdmin]);
    const emergency = await sessionOf([RoleCode.EmergencyAdmin]);
    expect(emergency.session.plateforme).toBe(Plateforme.Administration);

    const row = await t.prisma.db.emergencyAlert.findFirstOrThrow({ where: { sessionId: emergency.session.sessionId } });
    expect(row).toMatchObject({ userId: emergency.id, plateforme: 'ADMINISTRATION', ipAddress: emergency.ip, acknowledgedAt: null });
    const audits = await t.prisma.db.auditLog.findMany({ where: { entityType: 'EmergencyAlert', entityId: row.id }, orderBy: { createdAt: 'asc' } });
    expect(audits.map((a) => (a.newValue as { event: string }).event)).toEqual(['emergency_login', 'emergency_alert_notified']);
    const expected = await t.prisma.db.user.count({
      where: { id: { not: emergency.id }, deletedAt: null, status: 'ACTIVE', roles: { some: { role: { code: { in: [...ROLES_D_ADMINISTRATION] } } } } },
    });
    expect((audits[1].newValue as { recipients: number }).recipients).toBe(expected);

    const listed = await get(supervisor, '/api/v1/admin/alerts');
    expect(listed.status).toBe(200);
    expect(listed.body.items.find((a: { id: string }) => a.id === row.id)).toMatchObject({ user: { id: emergency.id }, ipAddress: emergency.ip });

    const ack = (who: { session: { token: string }; ip: string }) =>
      api.call('POST', `/api/v1/admin/alerts/${row.id}/acknowledge`, { token: who.session.token, ip: who.ip });
    expect((await ack(supervisor)).status).toBe(403);
    expect((await ack(emergency)).status).toBe(403);
    expect((await ack(admin)).status).toBe(204);
    expect((await ack(admin)).status).toBe(409);
    expect(await t.prisma.db.emergencyAlert.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({ acknowledgedBy: admin.id });
    expect((await get(supervisor, '/api/v1/admin/alerts')).body.items.some((a: { id: string }) => a.id === row.id)).toBe(false);
    expect(
      (await api.call('POST', '/api/v1/admin/alerts/00000000-0000-7000-8000-0000000000ab/acknowledge', { token: admin.session.token, ip: admin.ip })).status,
    ).toBe(404);
  });

  it("le compte de secours n'entre sur aucune plateforme métier ; une connexion refusée ne crée pas d'alerte", async () => {
    const emergency = await createUserWithRoles(t, [RoleCode.EmergencyAdmin]);
    const res = await api.call('POST', '/api/v1/auth/login', {
      body: { email: emergency.email, password: TEST_PASSWORD },
      ip: nextIp(),
      headers: { origin: ORIGINES[Plateforme.Rh] },
    });
    expect(res.status).toBe(401);
    expect(await t.prisma.db.emergencyAlert.count({ where: { userId: emergency.id } })).toBe(0);
  });

  it("la base refuse qu'une alerte soit acquittée par le compte de secours lui-même, même par une écriture directe", async () => {
    const emergency = await sessionOf([RoleCode.EmergencyAdmin]);
    const row = await t.prisma.db.emergencyAlert.findFirstOrThrow({ where: { sessionId: emergency.session.sessionId } });
    await expect(
      t.prisma.db.emergencyAlert.update({ where: { id: row.id }, data: { acknowledgedBy: emergency.id, acknowledgedAt: new Date() } }),
    ).rejects.toThrow();
  });

  it("le rôle de secours ne s'attribue pas par l'API (400) ; le superviseur s'attribue par une demande à deux (202)", async () => {
    const admin = await sessionOf([RoleCode.AccountsAdmin]);
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    const put = (roles: string[]) => api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: admin.session.token, ip: admin.ip, body: { roles } });
    expect((await put(['EMERGENCY_ADMIN'])).status).toBe(400);
    expect((await put(['SUPERVISOR', 'ACCOUNTS_ADMIN'])).status).toBe(400);
    const asked = await put(['SUPERVISOR']);
    expect(asked.status).toBe(202);
    await api.call('POST', `/api/v1/admin/requests/${asked.body.request.id}/cancel`, { token: admin.session.token, ip: admin.ip });
  });
});

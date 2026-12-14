import 'reflect-metadata';
import { RoleCode } from '@investally/acces';
import { Api, ORIGINES, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TEST_PASSWORD, TestApp, uniqueEmail } from './support/test-app';
import { Plateforme } from '@investally/acces';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/** Validation à deux (D93, CPT4-2) et administration séparée (CPT4-1, CPT4-6), sur la vraie base et en HTTP. */
describeDb("Validation à deux et comptes d'administration (PostgreSQL)", () => {
  let t: TestApp;
  let api: Api;
  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
  }, 60_000);
  afterAll(() => t.close());

  let ipCounter = 0;
  const nextIp = () => `10.93.${Math.floor(++ipCounter / 200)}.${(ipCounter % 200) + 1}`;
  async function adminSession() {
    const admin = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
    const ip = nextIp();
    return { ...admin, ip, session: await mfaSession(t, api, admin.email, ip) };
  }
  const rolesOf = async (userId: string) =>
    (await t.prisma.db.userRole.findMany({ where: { userId }, include: { role: true } })).map((r) => r.role.code).sort();

  it("attribuer un rôle d'administration répond 202 et n'applique rien ; l'auteur ne peut pas approuver ; un second administrateur approuve et applique", async () => {
    const a = await adminSession();
    const b = await adminSession();
    const user = await createUserWithRoles(t, [RoleCode.Support]);

    const asked = await api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: a.session.token, ip: a.ip, body: { roles: ['ACCOUNTS_ADMIN'] } });
    expect(asked.status).toBe(202);
    expect(asked.body).toMatchObject({ pending: true, request: { kind: 'ROLE_CHANGE', status: 'PENDING', targetUserId: user.id } });
    expect(await rolesOf(user.id)).toEqual(['SUPPORT']);
    const id = asked.body.request.id as string;

    const self = await api.call('POST', `/api/v1/admin/requests/${id}/approve`, { token: a.session.token, ip: a.ip });
    expect(self.status).toBe(403);
    expect(await rolesOf(user.id)).toEqual(['SUPPORT']);

    const listed = await api.call('GET', '/api/v1/admin/requests', { token: b.session.token, ip: b.ip });
    expect(listed.status).toBe(200);
    expect(listed.headers.get('cache-control')).toBe('no-store');
    expect(listed.body.find((r: { id: string }) => r.id === id)).toMatchObject({ status: 'PENDING', requester: { email: a.email.toLowerCase() } });

    const approved = await api.call('POST', `/api/v1/admin/requests/${id}/approve`, { token: b.session.token, ip: b.ip });
    expect(approved.status).toBe(200);
    expect(approved.body.request).toMatchObject({ status: 'APPROVED', decidedBy: b.id });
    expect(await rolesOf(user.id)).toEqual(['ACCOUNTS_ADMIN']);
    const row = await t.prisma.db.adminRequest.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: 'APPROVED', requestedBy: a.id, decidedBy: b.id });
    const trace = await t.prisma.db.auditLog.findMany({ where: { entityId: user.id, action: 'ROLE_CHANGE' } });
    expect(trace.at(-1)).toMatchObject({ userId: b.id });
  });

  it('deux approbations simultanées : une seule passe, le changement est appliqué une fois', async () => {
    const a = await adminSession();
    const b = await adminSession();
    const c = await adminSession();
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    const asked = await api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: a.session.token, ip: a.ip, body: { roles: ['ACCOUNTS_ADMIN'] } });
    const id = asked.body.request.id as string;
    const results = await Promise.all([b, c].map((x) => api.call('POST', `/api/v1/admin/requests/${id}/approve`, { token: x.session.token, ip: x.ip })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await t.prisma.db.auditLog.count({ where: { entityId: user.id, action: 'ROLE_CHANGE' } })).toBe(1);
  });

  it('deux demandes simultanées sur le même compte : une seule est enregistrée', async () => {
    const a = await adminSession();
    const b = await adminSession();
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    const results = await Promise.all(
      [a, b].map((x) => api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: x.session.token, ip: x.ip, body: { roles: ['ACCOUNTS_ADMIN'] } })),
    );
    expect(results.map((r) => r.status).sort()).toEqual([202, 409]);
    expect(await t.prisma.db.adminRequest.count({ where: { subjectKey: user.id, status: 'PENDING' } })).toBe(1);
  });

  it("si l'opération échoue à l'approbation (adresse prise entre-temps), tout est annulé : la demande reste en attente", async () => {
    const a = await adminSession();
    const b = await adminSession();
    const email = uniqueEmail('futur-admin');
    const asked = await api.call('POST', '/api/v1/admin/users', {
      token: a.session.token,
      ip: a.ip,
      body: { email, displayName: 'Futur Admin', roles: ['ACCOUNTS_ADMIN'] },
    });
    expect(asked.status).toBe(202);
    expect(await t.prisma.db.user.count({ where: { emailKey: email.toLowerCase() } })).toBe(0);
    await createUserWithRoles(t, [RoleCode.Support], { email });
    const approved = await api.call('POST', `/api/v1/admin/requests/${asked.body.request.id}/approve`, { token: b.session.token, ip: b.ip });
    expect(approved.status).toBe(409);
    expect((await t.prisma.db.adminRequest.findUniqueOrThrow({ where: { id: asked.body.request.id } })).status).toBe('PENDING');
  });

  it("réinitialiser le second facteur d'un administrateur répond 202 ; l'auteur annule ; un compte métier reste en 204", async () => {
    const a = await adminSession();
    const target = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
    await t.prisma.db.user.update({ where: { id: target.id }, data: { mfaEnabled: true, mfaSecretEnc: 'chiffre' } });
    const asked = await api.call('POST', `/api/v1/admin/users/${target.id}/mfa/reset`, { token: a.session.token, ip: a.ip });
    expect(asked.status).toBe(202);
    expect((await t.prisma.db.user.findUniqueOrThrow({ where: { id: target.id } })).mfaEnabled).toBe(true);
    const cancelled = await api.call('POST', `/api/v1/admin/requests/${asked.body.request.id}/cancel`, { token: a.session.token, ip: a.ip });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.request.status).toBe('CANCELLED');

    const metier = await createUserWithRoles(t, [RoleCode.Support]);
    expect((await api.call('POST', `/api/v1/admin/users/${metier.id}/mfa/reset`, { token: a.session.token, ip: a.ip })).status).toBe(204);
  });

  it("l'approbation exige un second facteur récent", async () => {
    const a = await adminSession();
    const b = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
    const ip = nextIp();
    const stale = await mfaSession(t, api, b.email, ip, 15 * 60_000);
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    const asked = await api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: a.session.token, ip: a.ip, body: { roles: ['ACCOUNTS_ADMIN'] } });
    const res = await api.call('POST', `/api/v1/admin/requests/${asked.body.request.id}/approve`, { token: stale.token, ip });
    expect(res.status).toBe(403);
    expect(res.body.title).toBe('MFA_STEP_UP_REQUIRED');
    expect(await rolesOf(user.id)).toEqual(['SUPPORT']);
  });

  it("la base refuse elle-même qu'une demande soit approuvée par son auteur", async () => {
    const a = await adminSession();
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    const asked = await api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: a.session.token, ip: a.ip, body: { roles: ['ACCOUNTS_ADMIN'] } });
    await expect(
      t.prisma.db.adminRequest.update({ where: { id: asked.body.request.id }, data: { status: 'APPROVED', decidedBy: a.id, decidedAt: new Date() } }),
    ).rejects.toThrow();
  });

  it("CPT4-6 : la Direction n'entre pas dans l'Administration ; l'administrateur des comptes n'entre pas dans la RH ; réponse neutre", async () => {
    const direction = await createUserWithRoles(t, [RoleCode.Direction]);
    const admin = await createUserWithRoles(t, [RoleCode.AccountsAdmin]);
    const tryLogin = (email: string, plateforme: Plateforme) =>
      api.call('POST', '/api/v1/auth/login', { body: { email, password: TEST_PASSWORD }, ip: nextIp(), headers: { origin: ORIGINES[plateforme] } });
    const refused = [await tryLogin(direction.email, Plateforme.Administration), await tryLogin(admin.email, Plateforme.Rh)];
    expect(refused.map((r) => r.status)).toEqual([401, 401]);
    expect(refused[0].body).toEqual(refused[1].body);
    expect((await tryLogin(direction.email, Plateforme.Rh)).status).toBe(200);
    expect((await tryLogin(admin.email, Plateforme.Administration)).status).toBe(200);
  });

  it("CPT4-1 : le cumul d'un rôle d'administration et d'un rôle métier, et le Super administrateur, sont refusés (400)", async () => {
    const a = await adminSession();
    const user = await createUserWithRoles(t, [RoleCode.Support]);
    for (const roles of [['ACCOUNTS_ADMIN', 'SUPPORT'], ['SUPER_ADMIN']]) {
      const res = await api.call('PUT', `/api/v1/admin/users/${user.id}/roles`, { token: a.session.token, ip: a.ip, body: { roles } });
      expect([roles, res.status]).toEqual([roles, 400]);
    }
    expect(await rolesOf(user.id)).toEqual(['SUPPORT']);
  });
});

import 'reflect-metadata';
import { generateKeyPair } from 'jose';
import { Plateforme, ROLES_FINANCE, RoleCode, Scope, audienceDe, scopeCovers } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { discoverRoutes } from './support/route-discovery';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const NIL = '00000000-0000-4000-8000-000000000000';
const ESPACE = '/api/v1/espace';

/**
 * R1a-1 (D100) : l'API Finance ne détient aucun secret d'identité. Elle vérifie le jeton avec la clé PUBLIQUE du service des
 * comptes (émetteur, audience Finance, échéance), l'état de la session par l'interface interne (60 s de cache, LC-1 C) et
 * applique les droits du jeton (LC-2). Seuls les huit rôles Finance (D98) y entrent.
 */
describeDb('Identité de l’API Finance (HTTP + PostgreSQL + faux service des comptes)', () => {
  let t: TestApp;
  let api: Api;
  let seq = 0;
  const ip = () => `10.97.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
  }, 60_000);
  afterAll(async () => {
    await t.close();
  });
  afterEach(async () => {
    t.horloge.avance = 0;
    await t.comptes.demarrer();
  });

  const lire = (token: string | undefined) => api.call('GET', ESPACE, { token, ip: ip() });
  const compteFinance = async (roles: RoleCode[] = [RoleCode.FinAccountant]) => {
    const user = await createUserWithRoles(t, roles);
    return { user, ...(await mfaSession(t, api, user.email)) };
  };

  it('compte Finance à session active : 200, avec son identifiant et ses droits Finance, jamais son e-mail', async () => {
    const { user, token } = await compteFinance([RoleCode.FinManager, RoleCode.FinSignatory]);
    const res = await lire(token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      utilisateur: user.id,
      droits: [
        'finance.accounts.create',
        'finance.accounts.read',
        'finance.entry.create',
        'finance.entry.read',
        'finance.entry.validate',
        'finance.fiscalyear.open',
        'finance.fiscalyear.read',
        'finance.integrity.read',
        'finance.integrity.run',
        'finance.journal.read',
        'finance.report.export',
        'finance.report.read',
        'finance.taxes.manage',
        'finance.taxes.read',
        'finance.templates.manage',
        'finance.workspace.read',
        'iam.session.read',
        'iam.session.revoke',
      ],
    });
    expect(JSON.stringify(res.body)).not.toContain('@');
  });

  it('sans jeton, jeton illisible, mal formé : 401 avec WWW-Authenticate (le client rafraîchit)', async () => {
    for (const token of [undefined, 'abc', 'a.b.c']) {
      const res = await lire(token);
      expect(res.status).toBe(401);
      expect(res.headers.get('www-authenticate')).toBe('Bearer error="invalid_token"');
    }
    expect((await api.call('GET', ESPACE, { headers: { authorization: 'Basic eDp5' }, ip: ip() })).status).toBe(401);
  });

  it('jeton d’une autre plateforme (RH, CRM, Administration, Assets) : refusé, même pour un compte Finance à session active', async () => {
    const { userId, sessionId } = await compteFinance();
    const droits = t.droitsFinance([RoleCode.FinAccountant]);
    for (const plateforme of [Plateforme.Rh, Plateforme.Crm, Plateforme.Administration, Plateforme.Assets]) {
      const jeton = await t.signer({ sub: userId, sid: sessionId, droits, audience: audienceDe(plateforme) });
      expect([plateforme, (await lire(jeton)).status]).toEqual([plateforme, 401]);
    }
    expect((await lire(await t.signer({ sub: userId, sid: sessionId, droits }))).status).toBe(200);
  });

  it('jeton signé par une autre clé, ou expiré : refusé', async () => {
    const { userId, sessionId } = await compteFinance();
    const droits = t.droitsFinance([RoleCode.FinAccountant]);
    const { privateKey: autreCle } = await generateKeyPair('ES256');
    expect((await lire(await t.signer({ sub: userId, sid: sessionId, droits, cle: autreCle }))).status).toBe(401);
    expect((await lire(await t.signer({ sub: userId, sid: sessionId, droits, expireDansS: -60 }))).status).toBe(401);
  });

  it('second facteur non vérifié (jeton « pwd » seul) : 403 MFA_REQUIRED', async () => {
    const { passwordOnlyToken } = await compteFinance();
    const res = await lire(passwordOnlyToken);
    expect(res.status).toBe(403);
    expect(res.body.title).toBe('MFA_REQUIRED');
  });

  it('compte sans droit Finance (jeton sans droit finance.*) : refusé sur toutes les routes Finance, refus journalisé dans le journal de la Finance', async () => {
    const { user, sessionId } = await compteFinance();
    const jeton = await t.signer({ sub: user.id, sid: sessionId, droits: {} });
    for (const route of discoverRoutes(t.app).filter((r) => r.permission)) {
      const [methode, chemin] = route.key.split(' ');
      const res = await api.call(methode, `/api/v1${chemin.replace(/:[a-zA-Z]+/g, NIL)}`, { token: jeton, ip: ip(), body: methode === 'GET' ? undefined : {} });
      expect([route.key, res.status]).toEqual([route.key, 403]);
    }
    const refus = await t.prisma.db.auditLog.findMany({ where: { userId: user.id, action: 'ACCESS_DENIED' } });
    expect(refus.length).toBeGreaterThan(0);
    const permissions = new Set(
      discoverRoutes(t.app)
        .map((r) => r.permission)
        .filter(Boolean),
    );
    expect(refus.every((r) => r.module === 'finance' && permissions.has(r.entityId))).toBe(true);
    expect(new Set(refus.map((r) => r.entityId))).toEqual(permissions);
  });

  it('droits hors Finance glissés dans un jeton Finance : ignorés (seuls les droits de la plateforme et transverses comptent)', async () => {
    const { user, sessionId } = await compteFinance();
    const jeton = await t.signer({
      sub: user.id,
      sid: sessionId,
      droits: { 'iam.user.read': Scope.All, 'hr.employee.read': Scope.All, 'bd.company.read': Scope.All },
    });
    expect((await lire(jeton)).status).toBe(403);
  });

  it('session révoquée : acceptée au plus 60 s (cache), refusée ensuite ; le cache évite un appel par requête', async () => {
    const { token, sessionId } = await compteFinance();
    const avant = t.comptes.appels.get('/interne/v1/sessions/:id') ?? 0;
    expect((await lire(token)).status).toBe(200);
    expect((await lire(token)).status).toBe(200);
    expect(t.comptes.appels.get('/interne/v1/sessions/:id')).toBe(avant + 1);
    t.comptes.sessions.get(sessionId)!.active = false;
    t.horloge.avance = 30_000;
    expect((await lire(token)).status).toBe(200);
    t.horloge.avance = 61_000;
    expect((await lire(token)).status).toBe(401);
  });

  it('compte désactivé dans le service des comptes : sa session n’est plus active, refus en une minute', async () => {
    const { user, token } = await compteFinance();
    expect((await lire(token)).status).toBe(200);
    t.comptes.comptes.get(user.id)!.statut = 'DISABLED';
    t.horloge.avance = 61_000;
    expect((await lire(token)).status).toBe(401);
  });

  it('session d’une autre plateforme (RH, CRM) ou d’un autre compte que le jeton : refusée', async () => {
    const { user } = await compteFinance();
    const droits = t.droitsFinance([RoleCode.FinAccountant]);
    for (const plateforme of ['RH', 'CRM']) {
      const autrePlateforme = t.comptes.ouvrirSession(user.id, plateforme);
      expect([plateforme, (await lire(await t.signer({ sub: user.id, sid: autrePlateforme.id, droits }))).status]).toEqual([plateforme, 401]);
    }
    const autre = await compteFinance();
    expect((await lire(await t.signer({ sub: user.id, sid: autre.sessionId, droits }))).status).toBe(401);
    expect((await lire(await t.signer({ sub: user.id, sid: NIL, droits }))).status).toBe(401);
  });

  it('service des comptes arrêté : jetons valides acceptés sur leur signature ; une session vue révoquée reste refusée', async () => {
    const revoque = await compteFinance();
    expect((await lire(revoque.token)).status).toBe(200);
    t.comptes.sessions.get(revoque.sessionId)!.active = false;
    t.horloge.avance = 61_000;
    expect((await lire(revoque.token)).status).toBe(401);

    await t.comptes.arreter();
    t.horloge.avance = 200_000;
    const nouveau = await compteFinance();
    expect((await lire(nouveau.token)).status).toBe(200);
    expect((await lire(revoque.token)).status).toBe(401);
  });

  it('toute route est protégée par une permission Finance (sauf la santé) ; aucune route d’identité ni de compte n’existe ici', async () => {
    const routes = discoverRoutes(t.app);
    const publiques = routes.filter((r) => !r.permission).map((r) => r.key);
    expect(publiques).toEqual(['GET /health/live', 'GET /health/ready']);
    for (const r of routes.filter((x) => x.permission)) {
      expect(r.guards).toEqual(['AccessTokenGuard', 'RequireMfaGuard', 'PermissionGuard']);
      expect(r.permission!.startsWith('finance.')).toBe(true);
    }
    expect(routes.some((r) => /\/(auth|users|sessions|interne)\b/.test(r.key))).toBe(false);
  });

  it('rôle × route : les huit rôles Finance et les administrateurs des comptes (plan, D116) entrent ; tout autre rôle obtient 403 sur chaque route Finance', async () => {
    const routes = discoverRoutes(t.app).filter((r) => r.permission);
    for (const role of Object.values(RoleCode)) {
      const { token } = await compteFinance([role]);
      const droits = t.droitsFinance([role]);
      const adresse = ip();
      for (const route of routes) {
        const [methode, chemin] = route.key.split(' ');
        const res = await api.call(methode, `/api/v1${chemin.replace(/:[a-zA-Z]+/g, NIL)}`, { token, ip: adresse, body: methode === 'GET' ? undefined : {} });
        const accorde = droits[route.permission!];
        const attendu403 = !accorde || (route.minScope !== undefined && !scopeCovers(accorde, route.minScope as Scope));
        if (attendu403) expect([role, route.key, res.status]).toEqual([role, route.key, 403]);
        else expect([role, route.key, [401, 403, 500].includes(res.status)]).toEqual([role, route.key, false]);
      }
      const administrateur = role === RoleCode.AccountsAdmin || role === RoleCode.EmergencyAdmin;
      expect([role, Boolean(droits['finance.workspace.read'])]).toEqual([role, ROLES_FINANCE.has(role) || administrateur]);
    }
  }, 120_000);

  it('journal d’audit en ajout seul : ni modification ni suppression, même par le propriétaire de la table', async () => {
    const { user, sessionId } = await compteFinance();
    await lire(await t.signer({ sub: user.id, sid: sessionId, droits: {} }));
    await expect(t.prisma.db.$executeRawUnsafe(`UPDATE audit.audit_logs SET module = 'x' WHERE user_id = '${user.id}'`)).rejects.toThrow(/ajout seul/);
    await expect(t.prisma.db.$executeRawUnsafe(`DELETE FROM audit.audit_logs WHERE user_id = '${user.id}'`)).rejects.toThrow(/ajout seul/);
    await expect(t.prisma.db.$executeRawUnsafe('TRUNCATE audit.audit_logs')).rejects.toThrow(/ajout seul/);
  });
});

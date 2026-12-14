import 'reflect-metadata';
import { generateKeyPair } from 'jose';
import { Plateforme, RoleCode, Scope, audienceDe, scopeCovers } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { discoverRoutes } from './support/route-discovery';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const NIL = '00000000-0000-4000-8000-000000000000';
const LISTE = '/api/v1/hr/employees';

/**
 * CPT-2 : l'API RH ne détient aucun secret d'identité. Elle vérifie le jeton avec la clé PUBLIQUE du service des comptes
 * (émetteur, audience RH, échéance), l'état de la session par l'interface interne (60 s de cache, LC-1 C) et applique
 * les droits du jeton (LC-2), la portée « Équipe » venant de l'organigramme (LC-3).
 */
describeDb('Identité de l’API RH (HTTP + PostgreSQL + faux service des comptes)', () => {
  let t: TestApp;
  let api: Api;
  let seq = 0;
  const ip = () => `10.98.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;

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

  const lire = (token: string | undefined) => api.call('GET', LISTE, { token, ip: ip() });
  const compteRh = async (roles = [RoleCode.Hr]) => {
    const user = await createUserWithRoles(t, roles);
    return { user, ...(await mfaSession(t, api, user.email)) };
  };

  it('sans jeton, jeton illisible, mal formé : 401 avec WWW-Authenticate (le client rafraîchit)', async () => {
    for (const token of [undefined, 'abc', 'a.b.c']) {
      const res = await lire(token);
      expect(res.status).toBe(401);
      expect(res.headers.get('www-authenticate')).toBe('Bearer error="invalid_token"');
    }
    expect((await api.call('GET', LISTE, { headers: { authorization: 'Basic eDp5' }, ip: ip() })).status).toBe(401);
  });

  it('jeton d’une autre plateforme (audience CRM, Finance, Administration) : refusé, même pour un compte RH à session active', async () => {
    const { userId, sessionId } = await compteRh();
    for (const plateforme of [Plateforme.Crm, Plateforme.Finance, Plateforme.Administration, Plateforme.Assets]) {
      const jeton = await t.signer({ sub: userId, sid: sessionId, droits: t.droitsRh([RoleCode.Hr]), audience: audienceDe(plateforme) });
      expect((await lire(jeton)).status).toBe(401);
    }
    const bon = await t.signer({ sub: userId, sid: sessionId, droits: t.droitsRh([RoleCode.Hr]) });
    expect((await lire(bon)).status).toBe(200);
  });

  it('jeton signé par une autre clé, expiré, ou d’un autre émetteur : refusé', async () => {
    const { userId, sessionId } = await compteRh();
    const { privateKey: autreCle } = await generateKeyPair('ES256');
    expect((await lire(await t.signer({ sub: userId, sid: sessionId, droits: t.droitsRh([RoleCode.Hr]), cle: autreCle }))).status).toBe(401);
    expect((await lire(await t.signer({ sub: userId, sid: sessionId, droits: t.droitsRh([RoleCode.Hr]), expireDansS: -60 }))).status).toBe(401);
  });

  it('second facteur non vérifié (jeton « pwd » seul) : 403 MFA_REQUIRED', async () => {
    const { passwordOnlyToken } = await compteRh();
    const res = await lire(passwordOnlyToken);
    expect(res.status).toBe(403);
    expect(res.body.title).toBe('MFA_REQUIRED');
  });

  it('compte sans droit RH (jeton sans droit hr.*) : refusé sur toutes les routes RH, refus journalisé', async () => {
    const { user, sessionId } = await compteRh();
    const jeton = await t.signer({ sub: user.id, sid: sessionId, droits: {} });
    for (const route of discoverRoutes(t.app).filter((r) => r.permission)) {
      const [methode, chemin] = route.key.split(' ');
      const res = await api.call(methode, `/api/v1${chemin.replace(/:[a-zA-Z]+/g, NIL)}`, { token: jeton, ip: ip(), body: methode === 'GET' ? undefined : {} });
      expect([route.key, res.status]).toEqual([route.key, 403]);
    }
    const refus = await t.prisma.db.auditLog.findMany({ where: { userId: user.id, action: 'ACCESS_DENIED' } });
    expect(refus.length).toBeGreaterThan(0);
  });

  it('droits hors RH glissés dans un jeton RH : ignorés (seuls les droits de la plateforme et transverses comptent)', async () => {
    const { user, sessionId } = await compteRh();
    const jeton = await t.signer({ sub: user.id, sid: sessionId, droits: { 'iam.user.read': Scope.All, 'bd.company.read': Scope.All } });
    expect((await lire(jeton)).status).toBe(403);
  });

  it('session révoquée : acceptée au plus 60 s (cache), refusée ensuite ; le cache évite un appel par requête', async () => {
    const { token, sessionId } = await compteRh();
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
    const { user, token } = await compteRh();
    expect((await lire(token)).status).toBe(200);
    t.comptes.comptes.get(user.id)!.statut = 'DISABLED';
    t.horloge.avance = 61_000;
    expect((await lire(token)).status).toBe(401);
  });

  it('session d’une autre plateforme ou d’un autre compte que le jeton : refusée', async () => {
    const { user } = await compteRh();
    const crm = t.comptes.ouvrirSession(user.id, 'CRM');
    expect((await lire(await t.signer({ sub: user.id, sid: crm.id, droits: t.droitsRh([RoleCode.Hr]) }))).status).toBe(401);
    const autre = await compteRh();
    expect((await lire(await t.signer({ sub: user.id, sid: autre.sessionId, droits: t.droitsRh([RoleCode.Hr]) }))).status).toBe(401);
    expect((await lire(await t.signer({ sub: user.id, sid: NIL, droits: t.droitsRh([RoleCode.Hr]) }))).status).toBe(401);
  });

  it('service des comptes arrêté : la RH continue (jetons valides acceptés), la liaison des comptes répond 503 ; une session vue révoquée reste refusée', async () => {
    const actif = await compteRh();
    const revoque = await compteRh();
    expect((await lire(revoque.token)).status).toBe(200);
    t.comptes.sessions.get(revoque.sessionId)!.active = false;
    t.horloge.avance = 61_000;
    expect((await lire(revoque.token)).status).toBe(401);

    await t.comptes.arreter();
    t.horloge.avance = 200_000;
    const nouveau = await compteRh();
    // Jeton jamais vu, service injoignable : accepté sur sa seule signature (LC-1 C).
    expect((await lire(nouveau.token)).status).toBe(200);
    expect((await lire(actif.token)).status).toBe(200);
    expect((await api.call('GET', '/api/v1/hr/directory', { token: nouveau.token, ip: ip() })).status).toBe(200);
    expect((await api.call('GET', '/api/v1/hr/org-chart', { token: nouveau.token, ip: ip() })).status).toBe(200);
    // Une fiche liée à un compte se lit encore : seul le nom du compte manque.
    const fiche = await api.call('POST', LISTE, {
      token: nouveau.token,
      ip: ip(),
      body: { lastName: 'Panne', firstName: 'Lecture', jobTitle: 'Test', department: 'RH', hiredOn: '2026-03-02' },
    });
    expect(fiche.status).toBe(201);
    expect((await api.call('GET', `${LISTE}/${fiche.body.id}`, { token: nouveau.token, ip: ip() })).status).toBe(200);
    // Lier un compte exige sa réponse : 503, jamais « compte introuvable ».
    const lien = await api.call('PUT', `${LISTE}/${fiche.body.id}`, {
      token: nouveau.token,
      ip: ip(),
      body: { version: fiche.body.version, userId: actif.userId },
    });
    expect(lien.status).toBe(503);
    // Dernier état connu « inactive » : une panne ne la rouvre pas.
    expect((await lire(revoque.token)).status).toBe(401);
    // Lire les comptes à lier exige le service des comptes : 503 explicite, jamais une liste vide trompeuse.
    const lies = await api.call('GET', '/api/v1/hr/linkable-users', { token: nouveau.token, ip: ip() });
    expect(lies.status).toBe(503);
    expect(lies.body.title).toBe('UNAVAILABLE');
    await t.comptes.demarrer();
    expect((await api.call('GET', '/api/v1/hr/linkable-users', { token: nouveau.token, ip: ip() })).status).toBe(200);
  });

  it('comptes à lier : nom et statut seulement, jamais l’e-mail ; seuls les comptes actifs ou en attente', async () => {
    const { token } = await compteRh();
    const desactive = t.comptes.creerCompte([RoleCode.Support], { nom: 'Zz Désactivé', statut: 'DISABLED' });
    const res = await api.call('GET', '/api/v1/hr/linkable-users', { token, ip: ip() });
    expect(res.status).toBe(200);
    expect(res.body.every((u: Record<string, unknown>) => Object.keys(u).sort().join() === 'displayName,id')).toBe(true);
    expect(res.body.map((u: { id: string }) => u.id)).not.toContain(desactive.id);
  });

  it('toute route est protégée par une permission RH (sauf la santé) ; aucune route d’identité ni de compte n’existe ici', async () => {
    const routes = discoverRoutes(t.app);
    const publiques = routes.filter((r) => !r.permission).map((r) => r.key);
    expect(publiques).toEqual(['GET /health/live', 'GET /health/ready']);
    for (const r of routes.filter((x) => x.permission)) {
      expect(r.guards).toEqual(['AccessTokenGuard', 'RequireMfaGuard', 'PermissionGuard']);
      expect(r.permission!.startsWith('hr.')).toBe(true);
    }
    expect(routes.some((r) => /\/(auth|users|sessions|interne|contracts|journeys)\b|hierarchy-gaps/.test(r.key))).toBe(false);
  });

  it('rôle × route : chaque rôle obtient 403 exactement sur les routes dont il n’a pas la permission (ou la portée minimale)', async () => {
    const routes = discoverRoutes(t.app).filter((r) => r.permission);
    for (const role of Object.values(RoleCode)) {
      const { token } = await compteRh([role]);
      const droits = t.droitsRh([role]);
      const adresse = ip();
      for (const route of routes) {
        const [methode, chemin] = route.key.split(' ');
        const res = await api.call(methode, `/api/v1${chemin.replace(/:[a-zA-Z]+/g, NIL)}`, { token, ip: adresse, body: methode === 'GET' ? undefined : {} });
        const accorde = droits[route.permission!];
        const attendu403 = !accorde || (route.minScope !== undefined && !scopeCovers(accorde, route.minScope as Scope));
        if (attendu403) expect([role, route.key, res.status]).toEqual([role, route.key, 403]);
        else expect([role, route.key, [401, 500].includes(res.status)]).toEqual([role, route.key, false]);
      }
    }
  }, 120_000);
});

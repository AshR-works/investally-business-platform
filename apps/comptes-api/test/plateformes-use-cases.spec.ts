import { Plateforme, RoleCode, Scope } from '@investally/acces';
import { AuditAction } from '../src/modules/audit';
import { ComptesInternesHandler, EtatDeSessionHandler } from '../src/modules/iam/application/interne/interne.queries';
import { buildIamWorld } from './support/iam-world';
import { actor } from './support/iam-fakes';

const HOUR = 3_600_000;

/** Une session et des jetons par plateforme (D82), droits de la plateforme dans le jeton (D88, LC-2), inactivité (IW-3), révocation (IW-4). */
describe('Sessions par plateforme (CPT-1)', () => {
  async function connecte(w: ReturnType<typeof buildIamWorld>, email: string, plateforme: Plateforme) {
    return w.login.execute({ email, password: w.PASSWORD, plateforme, actor: actor() });
  }

  it('la connexion ouvre une session de la plateforme demandée ; le jeton ne porte que les droits de cette plateforme', async () => {
    const w = buildIamWorld();
    // La Direction entre dans la RH et dans le CRM ; l'administrateur des comptes, dans la seule Administration (D93).
    await w.createDefaultUser([RoleCode.Direction], 'direction@investally.test');
    await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin@investally.test');

    const rh = await connecte(w, 'direction@investally.test', Plateforme.Rh);
    expect(w.sessions.items.get(rh.sessionId)!.plateforme).toBe(Plateforme.Rh);
    const claimsRh = (await w.accessTokens.verify(rh.accessToken, w.clock.now()))!;
    expect(claimsRh.plateforme).toBe(Plateforme.Rh);
    expect(Object.keys(claimsRh.droits).every((p) => p.startsWith('hr.') || p.startsWith('iam.session.'))).toBe(true);
    expect(claimsRh.droits['hr.employee.read']).toBe(Scope.All);

    const crm = await connecte(w, 'direction@investally.test', Plateforme.Crm);
    const claimsCrm = (await w.accessTokens.verify(crm.accessToken, w.clock.now()))!;
    expect(claimsCrm.plateforme).toBe(Plateforme.Crm);
    expect(Object.keys(claimsCrm.droits).some((p) => p.startsWith('hr.'))).toBe(false);
    // Deux sessions distinctes, une par plateforme.
    expect(crm.sessionId).not.toBe(rh.sessionId);

    const admin = await connecte(w, 'admin@investally.test', Plateforme.Administration);
    const claimsAdmin = (await w.accessTokens.verify(admin.accessToken, w.clock.now()))!;
    expect(claimsAdmin.plateforme).toBe(Plateforme.Administration);
    expect(claimsAdmin.droits['iam.user.read']).toBe(Scope.All);
    expect(Object.keys(claimsAdmin.droits).some((p) => p.startsWith('hr.'))).toBe(false);
  });

  it("CPT4-6 : l'Administration est réservée aux comptes d'administration ; un administrateur n'entre dans aucune plateforme métier (D93), hors la Finance pour le plan de comptes (D116)", async () => {
    const w = buildIamWorld();
    await w.createDefaultUser([RoleCode.Direction], 'direction@investally.test');
    await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin@investally.test');
    w.audit.length = 0;
    // La Direction détient `audit.log.read` (droit de l'Administration) mais n'est pas un compte d'administration.
    await expect(connecte(w, 'direction@investally.test', Plateforme.Administration)).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      message: 'Identifiants invalides',
    });
    for (const plateforme of [Plateforme.Rh, Plateforme.Crm, Plateforme.Assets]) {
      await expect(connecte(w, 'admin@investally.test', plateforme)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    }
    expect(w.audit.filter((a) => a.action === AuditAction.LoginFailed).map((a) => (a.newValue as { reason: string }).reason)).toEqual(
      Array(4).fill('PLATFORM_NOT_GRANTED'),
    );
    expect(w.sessions.items.size).toBe(0);
    // D116 et D124 : session Finance limitée au plan (lecture, création d'un compte) et aux habilitations sur les sociétés du groupe.
    const finance = await connecte(w, 'admin@investally.test', Plateforme.Finance);
    const droits = JSON.parse(Buffer.from(finance.accessToken.split('|').pop()!, 'base64url').toString('utf8')) as Record<string, string>;
    expect(
      Object.keys(droits)
        .filter((d) => d.startsWith('finance.'))
        .sort(),
    ).toEqual(['finance.accounts.create', 'finance.accounts.read', 'finance.companies.manage', 'finance.workspace.read']);
  });

  it("refuse la connexion à une plateforme sans droit propre : réponse identique à un mauvais mot de passe, sans compter d'échec, auditée", async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser([RoleCode.AccountManager]);
    w.audit.length = 0;
    await expect(connecte(w, 'marie@investally.test', Plateforme.Administration)).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      message: 'Identifiants invalides',
    });
    await expect(connecte(w, 'marie@investally.test', Plateforme.Finance)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(w.users.items.get(id)!.failedLoginCount).toBe(0);
    expect(w.sessions.items.size).toBe(0);
    expect(w.audit.filter((a) => a.action === AuditAction.LoginFailed).map((a) => a.newValue)).toEqual([
      { reason: 'PLATFORM_NOT_GRANTED', plateforme: Plateforme.Administration },
      { reason: 'PLATFORM_NOT_GRANTED', plateforme: Plateforme.Finance },
    ]);
    // La même personne entre dans la RH.
    await expect(connecte(w, 'marie@investally.test', Plateforme.Rh)).resolves.toMatchObject({ mfaRequired: true });
  });

  it('un jeton de rafraîchissement ne sert que sur la plateforme de sa session (présenté ailleurs : refus, et il est consommé)', async () => {
    const w = buildIamWorld();
    await w.createDefaultUser([RoleCode.Direction], 'direction@investally.test');
    const rh = await connecte(w, 'direction@investally.test', Plateforme.Rh);
    await expect(w.refresh.execute({ refreshToken: rh.refreshToken, plateforme: Plateforme.Crm, actor: actor() })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    await expect(w.refresh.execute({ refreshToken: rh.refreshToken, plateforme: Plateforme.Rh, actor: actor() })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
  });

  it('le rafraîchissement relit les droits : accès retiré à la plateforme → la session de cette plateforme est révoquée', async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin@investally.test');
    const admin = await connecte(w, 'admin@investally.test', Plateforme.Administration);
    w.users.roles.set(id, [RoleCode.AccountManager]);
    await expect(w.refresh.execute({ refreshToken: admin.refreshToken, plateforme: Plateforme.Administration, actor: actor() })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    const session = w.sessions.items.get(admin.sessionId)!;
    expect(session.revokedReason).toBe('Accès retiré à la plateforme');
  });

  it('un rafraîchissement porte les droits du moment (changement de rôle pris en compte au jeton suivant, LC-2)', async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser([RoleCode.AccountManager]);
    const rh = await connecte(w, 'marie@investally.test', Plateforme.Rh);
    expect((await w.accessTokens.verify(rh.accessToken, w.clock.now()))!.droits['hr.employee.read']).toBe(Scope.Own);
    w.users.roles.set(id, [RoleCode.Hr]);
    const next = await w.refresh.execute({ refreshToken: rh.refreshToken, plateforme: Plateforme.Rh, actor: actor() });
    expect((await w.accessTokens.verify(next.accessToken, w.clock.now()))!.droits['hr.employee.read']).toBe(Scope.All);
  });

  it("un jeton n'est accepté que pour la session de SA plateforme", async () => {
    const w = buildIamWorld();
    await w.createDefaultUser([RoleCode.Direction], 'direction@investally.test');
    const rh = await connecte(w, 'direction@investally.test', Plateforme.Rh);
    expect(await w.authenticate.execute(rh.accessToken)).toMatchObject({ plateforme: Plateforme.Rh });
    // Jeton correctement signé mais dont l'audience (Administration) ne correspond pas à la session (RH).
    const detourne = await w.accessTokens.issue(
      { sub: rh.userId, sid: rh.sessionId, amr: ['pwd'], plateforme: Plateforme.Administration, droits: {} },
      15 * 60_000,
      w.clock.now(),
    );
    expect(await w.authenticate.execute(detourne.token)).toBeNull();
  });

  it("IW-3 : sans activité, la session se ferme après 3 h ; chaque rafraîchissement repousse l'échéance", async () => {
    const w = buildIamWorld();
    await w.createDefaultUser();
    const s = await connecte(w, 'marie@investally.test', Plateforme.Rh);
    w.clock.advance(3 * HOUR - 60_000);
    const next = await w.refresh.execute({ refreshToken: s.refreshToken, plateforme: Plateforme.Rh, actor: actor() });
    w.clock.advance(3 * HOUR - 60_000);
    expect(await w.authenticate.execute(next.accessToken)).toBeNull(); // jeton de 15 min expiré, mais la session est encore là
    const again = await w.refresh.execute({ refreshToken: next.refreshToken, plateforme: Plateforme.Rh, actor: actor() });
    w.clock.advance(3 * HOUR);
    await expect(w.refresh.execute({ refreshToken: again.refreshToken, plateforme: Plateforme.Rh, actor: actor() })).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    expect(w.sessions.items.get(s.sessionId)!.isActive(w.clock.now())).toBe(false);
  });

  it("IW-3 : une session Finance se ferme après 1 h sans activité (droit Finance simulé : le catalogue n'en a pas encore)", async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser();
    const reel = w.grantReader.grantsOf.bind(w.grantReader);
    w.grantReader.grantsOf = async (userId: string) => [
      ...(await reel(userId)),
      ...(userId === id ? [{ permission: 'finance.budget.read', scope: Scope.Own }] : []),
    ];
    const s = await connecte(w, 'marie@investally.test', Plateforme.Finance);
    const session = w.sessions.items.get(s.sessionId)!;
    expect(session.plateforme).toBe(Plateforme.Finance);
    expect(session.expiresAt.getTime() - w.clock.now().getTime()).toBe(HOUR);
    const claims = (await w.accessTokens.verify(s.accessToken, w.clock.now()))!;
    expect(claims.droits).toMatchObject({ 'finance.budget.read': Scope.Own });
    expect(Object.keys(claims.droits).some((p) => p.startsWith('hr.'))).toBe(false);
  });

  it("IW-4 : un administrateur coupe les sessions d'une seule plateforme, ou de toutes ; chaque révocation est auditée", async () => {
    const w = buildIamWorld();
    const boss = await w.createDefaultUser([RoleCode.AccountsAdmin], 'boss@investally.test');
    await w.createDefaultUser([RoleCode.Direction], 'cible@investally.test');
    const rh = await connecte(w, 'cible@investally.test', Plateforme.Rh);
    const admin = await connecte(w, 'cible@investally.test', Plateforme.Crm);
    const access = await w.authorization.contextFor(boss.id);
    w.audit.length = 0;

    await expect(
      w.revokeUserSessions.execute({ targetUserId: rh.userId, plateforme: Plateforme.Rh, access, actor: actor({ userId: boss.id }) }),
    ).resolves.toEqual({ revoked: 1 });
    expect(w.sessions.items.get(rh.sessionId)!.revokedAt).not.toBeNull();
    expect(w.sessions.items.get(admin.sessionId)!.revokedAt).toBeNull();
    expect(w.audit.at(-1)).toMatchObject({
      action: AuditAction.SessionRevoke,
      newValue: { event: 'platform_sessions_revoked', plateforme: Plateforme.Rh, count: 1 },
    });

    await expect(w.revokeUserSessions.execute({ targetUserId: rh.userId, access, actor: actor({ userId: boss.id }) })).resolves.toEqual({ revoked: 1 });
    expect(w.sessions.items.get(admin.sessionId)!.revokedAt).not.toBeNull();
    expect(w.audit.at(-1)).toMatchObject({ newValue: { event: 'all_sessions_revoked', count: 1 } });
  });

  it("une permission ne s'exerce que depuis sa plateforme ; une permission transverse passe partout ; le refus est audité", async () => {
    const w = buildIamWorld();
    w.audit.length = 0;
    await expect(w.authorization.assertPlateforme('iam.user.read', Plateforme.Rh, actor())).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(w.authorization.assertPlateforme('iam.user.read', Plateforme.Administration, actor())).resolves.toBeUndefined();
    await expect(w.authorization.assertPlateforme('iam.session.read', Plateforme.Rh, actor())).resolves.toBeUndefined();
    // Route d'administration qui utilise une permission transverse : la plateforme imposée l'emporte.
    await expect(w.authorization.assertPlateforme('iam.session.revoke', Plateforme.Rh, actor(), Plateforme.Administration)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(w.audit.map((a) => [a.action, a.newValue])).toEqual([
      [AuditAction.AccessDenied, { permission: 'iam.user.read', plateforme: Plateforme.Rh, plateformeRequise: Plateforme.Administration }],
      [AuditAction.AccessDenied, { permission: 'iam.session.revoke', plateforme: Plateforme.Rh, plateformeRequise: Plateforme.Administration }],
    ]);
  });
});

describe('Interface interne (CPT-1, LC-1 et LC-4)', () => {
  it("état d'une session : active avec son compte et sa plateforme ; inactive sans détail une fois révoquée, expirée, ou le compte désactivé", async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser();
    const etat = new EtatDeSessionHandler(w.sessions, w.users, w.clock);
    const s = await w.login.execute({ email: 'marie@investally.test', password: w.PASSWORD, plateforme: Plateforme.Rh, actor: actor() });

    expect(await etat.execute(s.sessionId)).toEqual({ active: true, utilisateur: id, plateforme: Plateforme.Rh });
    expect(await etat.execute('00000000-0000-7000-8000-000000000000')).toEqual({ active: false });
    w.users.items.get(id)!.disable();
    expect(await etat.execute(s.sessionId)).toEqual({ active: false });
  });

  it('lecture des comptes : nom, e-mail et statut seulement ; recherche bornée ; compte inconnu introuvable', async () => {
    const w = buildIamWorld();
    const { id } = await w.createDefaultUser([RoleCode.Hr]);
    const comptes = new ComptesInternesHandler(w.users);
    const lu = await comptes.lire(id);
    expect(Object.keys(lu).sort()).toEqual(['email', 'id', 'nom', 'statut']);
    expect(lu).toMatchObject({ id, email: 'marie@investally.test', nom: 'Marie Kamga' });
    expect((await comptes.rechercher({ recherche: 'marie' })).map((c) => c.id)).toEqual([id]);
    await expect(comptes.lire('00000000-0000-7000-8000-000000000000')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

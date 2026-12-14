import { RoleCode } from '@investally/acces';
import { AuditAction } from '../src/modules/audit';
import { UserStatus } from '../src/modules/iam/domain/user';
import { AdminRequestKind } from '../src/modules/iam/domain/admin-request';
import { actor } from './support/iam-fakes';
import { applied, buildIamWorld, pending } from './support/iam-world';

type World = ReturnType<typeof buildIamWorld>;
const HOUR = 3_600_000;

/** Administrateur des comptes actif, avec son contexte d'acteur et ses droits. */
async function admin(w: World, email: string) {
  const created = await w.createDefaultUser([RoleCode.AccountsAdmin], email);
  return { id: created.id, actor: actor({ userId: created.id }), access: await w.authorization.contextFor(created.id) };
}

/** Deux administrateurs : celui qui demande, celui qui approuve. */
async function pair(w: World) {
  return { asker: await admin(w, 'a1@investally.test'), approver: await admin(w, 'a2@investally.test') };
}

describe('Validation à deux (D93, CPT4-2) : rôles', () => {
  it("attribuer un rôle d'administration attend un second administrateur ; rien n'est appliqué avant ; l'approbation applique et trace tout", async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    w.audit.length = 0;

    const demand = pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    expect(demand.request).toMatchObject({
      kind: AdminRequestKind.RoleChange,
      status: 'PENDING',
      targetUserId: user.id,
      requestedBy: asker.id,
      payload: { roles: [RoleCode.AccountsAdmin] },
    });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
    expect(w.audit).toHaveLength(1);
    expect(w.audit[0]).toMatchObject({ action: AuditAction.Create, entityType: 'AdminRequest', entityId: demand.request.id });

    const { request } = await w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor });
    expect(request).toMatchObject({ status: 'APPROVED', decidedBy: approver.id });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.AccountsAdmin]);
    expect(w.audit.map((a) => [a.entityType, a.action])).toEqual([
      ['AdminRequest', AuditAction.Create],
      ['AdminRequest', AuditAction.Update],
      ['User', AuditAction.RoleChange],
    ]);
    // L'opération appliquée est rattachée à la demande et faite au nom de l'approbateur.
    expect(w.audit[2]).toMatchObject({ actor: { userId: approver.id }, newValue: { requestId: demand.request.id } });
  });

  it("retirer un rôle d'administration attend aussi un second administrateur", async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const third = await admin(w, 'a3@investally.test');
    const demand = pending(await w.assignRoles.execute({ userId: third.id, roles: [RoleCode.Support], actor: asker.actor }));
    expect(w.users.roles.get(third.id)).toEqual([RoleCode.AccountsAdmin]);
    await w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor });
    expect(w.users.roles.get(third.id)).toEqual([RoleCode.Support]);
  });

  it("les changements de rôles métier restent immédiats (aucun rôle d'administration en jeu)", async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    applied(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.Trainer], actor: asker.actor }));
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Trainer]);
    expect(w.adminRequests.items.size).toBe(0);
  });

  it("refuse le cumul d'un rôle d'administration avec un rôle métier, et le Super administrateur (CPT4-1)", async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    await expect(w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin, RoleCode.Support], actor: asker.actor })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(w.assignRoles.execute({ userId: user.id, roles: [RoleCode.SuperAdmin], actor: asker.actor })).rejects.toMatchObject({
      code: 'VALIDATION',
      message: /Super administrateur/,
    });
    await expect(
      w.createUser.execute({
        email: 'mix@investally.test',
        displayName: 'Mix',
        password: w.PASSWORD,
        roles: [RoleCode.AccountsAdmin, RoleCode.Hr],
        actor: actor(),
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION' });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
    expect(w.adminRequests.items.size).toBe(0);
  });

  it("l'auteur ne peut pas approuver sa propre demande ; elle reste en attente", async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    const demand = pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    await expect(w.approveRequest.execute({ requestId: demand.request.id, access: asker.access, actor: asker.actor })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
    expect((await w.listAdminRequests.execute())[0]).toMatchObject({ status: 'PENDING' });
  });

  it('le compte visé ne peut pas approuver le changement de ses propres rôles ; la demande reste en attente', async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const demand = pending(await w.assignRoles.execute({ userId: approver.id, roles: [RoleCode.Direction], actor: asker.actor }));
    await expect(w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(w.users.roles.get(approver.id)).toEqual([RoleCode.AccountsAdmin]);
    expect((await w.listAdminRequests.execute())[0]).toMatchObject({ status: 'PENDING' });
  });

  // L'échec d'une opération à l'approbation (demande laissée en attente) se vérifie sur la vraie base : la doublure
  // en mémoire n'annule pas une transaction. Voir test/admin-requests.integration.spec.ts.

  it("refuse l'approbation à qui n'a pas la permission de l'opération", async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    const demand = pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    const direction = await w.createDefaultUser([RoleCode.Direction], 'd@investally.test');
    const access = await w.authorization.contextFor(direction.id);
    await expect(w.approveRequest.execute({ requestId: demand.request.id, access, actor: actor({ userId: direction.id }) })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(
      w.closeRequest.execute({ requestId: demand.request.id, decision: 'reject', access, actor: actor({ userId: direction.id }) }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
  });

  it('une seule demande en attente par compte et par opération', async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    await expect(w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: approver.actor })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });
});

describe('Validation à deux : refus, annulation, expiration', () => {
  async function demandOn(w: World) {
    const { asker, approver } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    const demand = pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    return { asker, approver, user, id: demand.request.id };
  }

  it("un autre administrateur refuse : rien n'est appliqué ; l'auteur ne peut pas refuser (il annule) ; une demande refusée ne s'approuve plus", async () => {
    const w = buildIamWorld();
    const { asker, approver, user, id } = await demandOn(w);
    await expect(w.closeRequest.execute({ requestId: id, decision: 'reject', access: asker.access, actor: asker.actor })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    const { request } = await w.closeRequest.execute({ requestId: id, decision: 'reject', access: approver.access, actor: approver.actor });
    expect(request).toMatchObject({ status: 'REJECTED', decidedBy: approver.id });
    await expect(w.approveRequest.execute({ requestId: id, access: approver.access, actor: approver.actor })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
    expect(w.audit.at(-1)).toMatchObject({ entityType: 'AdminRequest', action: AuditAction.Update, newValue: { status: 'REJECTED' } });
  });

  it("seul l'auteur annule sa demande", async () => {
    const w = buildIamWorld();
    const { asker, approver, user, id } = await demandOn(w);
    await expect(w.closeRequest.execute({ requestId: id, decision: 'cancel', access: approver.access, actor: approver.actor })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(w.closeRequest.execute({ requestId: id, decision: 'cancel', access: asker.access, actor: asker.actor })).resolves.toMatchObject({
      request: { status: 'CANCELLED' },
    });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
  });

  it("une demande expire après 72 h : elle ne s'approuve plus, et une nouvelle demande devient possible", async () => {
    const w = buildIamWorld();
    const { asker, approver, user, id } = await demandOn(w);
    w.clock.advance(72 * HOUR);
    expect((await w.listAdminRequests.execute())[0]).toMatchObject({ id, status: 'EXPIRED' });
    await expect(w.approveRequest.execute({ requestId: id, access: approver.access, actor: approver.actor })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: /expiré/,
    });
    expect(w.users.roles.get(user.id)).toEqual([RoleCode.Support]);
    const again = pending(await w.assignRoles.execute({ userId: user.id, roles: [RoleCode.AccountsAdmin], actor: asker.actor }));
    expect(again.request.id).not.toBe(id);
    expect((await w.adminRequests.findById(id))!.toProps().status).toBe('EXPIRED');
  });

  it("la liste nomme l'auteur, le compte visé et celui qui a tranché", async () => {
    const w = buildIamWorld();
    const { approver, id } = await demandOn(w);
    await w.approveRequest.execute({ requestId: id, access: approver.access, actor: approver.actor });
    const [item] = await w.listAdminRequests.execute();
    expect(item.requester).toMatchObject({ email: 'a1@investally.test' });
    expect(item.target).toMatchObject({ email: 'u@investally.test' });
    expect(item.decider).toMatchObject({ email: 'a2@investally.test' });
  });

  it('une demande inconnue est introuvable', async () => {
    const w = buildIamWorld();
    const { approver } = await pair(w);
    await expect(w.approveRequest.execute({ requestId: 'inconnue', access: approver.access, actor: approver.actor })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(w.closeRequest.execute({ requestId: 'inconnue', decision: 'reject', access: approver.access, actor: approver.actor })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('Validation à deux : invitation, second facteur, mot de passe, réactivation', () => {
  it("inviter un futur administrateur attend un second administrateur ; l'approbation crée le compte et envoie l'invitation", async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const demand = pending(
      await w.inviteUser.execute({
        email: 'Futur@Investally.test',
        displayName: 'Futur Admin',
        roles: [RoleCode.AccountsAdmin],
        actor: asker.actor,
        access: asker.access,
      }),
    );
    expect(demand.request).toMatchObject({
      kind: AdminRequestKind.Invitation,
      targetUserId: null,
      payload: { email: 'Futur@Investally.test', roles: [RoleCode.AccountsAdmin] },
    });
    expect([...w.users.items.values()].some((u) => u.email.key === 'futur@investally.test')).toBe(false);
    expect(w.email.sent.filter((m) => m.to === 'Futur@Investally.test')).toHaveLength(0);
    // Même adresse, même opération : une seule demande à la fois.
    await expect(
      w.inviteUser.execute({
        email: 'futur@investally.test',
        displayName: 'Futur Admin',
        roles: [RoleCode.AccountsAdmin],
        actor: approver.actor,
        access: approver.access,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    await w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor });
    const created = [...w.users.items.values()].find((u) => u.email.key === 'futur@investally.test')!;
    expect(created.status).toBe(UserStatus.Pending);
    expect(w.users.roles.get(created.id)).toEqual([RoleCode.AccountsAdmin]);
    expect(w.email.sent.filter((m) => m.to === 'Futur@Investally.test')).toHaveLength(1);
  });

  it('une invitation métier reste immédiate ; une adresse déjà prise est refusée dès la demande', async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    applied(
      await w.inviteUser.execute({
        email: 'metier@investally.test',
        displayName: 'Métier',
        roles: [RoleCode.Support],
        actor: asker.actor,
        access: asker.access,
      }),
    );
    await expect(
      w.inviteUser.execute({
        email: 'metier@investally.test',
        displayName: 'Métier',
        roles: [RoleCode.AccountsAdmin],
        actor: asker.actor,
        access: asker.access,
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(w.adminRequests.items.size).toBe(0);
  });

  it("réinitialiser le second facteur d'un administrateur attend un second administrateur ; celui d'un compte métier reste immédiat", async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const target = await admin(w, 'a3@investally.test');
    const holder = w.users.items.get(target.id)!;
    holder.beginMfaEnrollment('secret-chiffre');
    holder.confirmMfaEnrollment(1);
    const demand = pending(await w.resetMfa.execute({ targetUserId: target.id, actor: asker.actor }));
    expect(w.users.items.get(target.id)!.mfaEnabled).toBe(true);
    // Le titulaire ne tranche jamais la réinitialisation de son propre second facteur.
    await expect(w.approveRequest.execute({ requestId: demand.request.id, access: target.access, actor: target.actor })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor });
    expect(w.users.items.get(target.id)!.mfaEnabled).toBe(false);

    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    expect(await w.resetMfa.execute({ targetUserId: user.id, actor: asker.actor })).toBeUndefined();
  });

  it("envoyer un lien de mot de passe à un administrateur attend un second administrateur ; l'e-mail part à l'approbation", async () => {
    const w = buildIamWorld();
    const { asker, approver } = await pair(w);
    const target = await admin(w, 'a3@investally.test');
    const demand = pending(await w.issuePasswordReset.execute({ userId: target.id, actor: asker.actor }));
    expect(w.email.sent.filter((m) => m.to === 'a3@investally.test')).toHaveLength(0);
    await w.approveRequest.execute({ requestId: demand.request.id, access: approver.access, actor: approver.actor });
    expect(w.email.sent.filter((m) => m.to === 'a3@investally.test')).toHaveLength(1);

    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    expect(applied(await w.issuePasswordReset.execute({ userId: user.id, actor: asker.actor }))).toEqual({ emailSent: true });
  });

  it("la réactivation d'un compte métier reste immédiate", async () => {
    const w = buildIamWorld();
    const { asker } = await pair(w);
    const user = await w.createDefaultUser([RoleCode.Support], 'u@investally.test');
    applied(await w.setStatus.execute({ userId: user.id, enabled: false, actor: asker.actor }));
    expect(applied(await w.setStatus.execute({ userId: user.id, enabled: true, actor: asker.actor })).status).toBe('ACTIVE');
    expect(w.adminRequests.items.size).toBe(0);
  });
});

import { Plateforme, RoleCode } from '@investally/acces';
import { AuditAction } from '../src/modules/audit';
import { UserStatus } from '../src/modules/iam/domain/user';
import { EmergencyAlert } from '../src/modules/iam/domain/emergency-alert';
import { emergencyAlertEmail } from '../src/modules/iam/application/admin/emergency-access.use-cases';
import { parseRoles } from '../src/modules/iam/application/admin/invitations.use-cases';
import { actor } from './support/iam-fakes';
import { applied, buildIamWorld } from './support/iam-world';

type World = ReturnType<typeof buildIamWorld>;

/** Un administrateur, un superviseur, le compte de secours et un compte métier. */
async function cast(w: World) {
  const admin = await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin@investally.test');
  const supervisor = await w.createDefaultUser([RoleCode.Supervisor], 'superviseur@investally.test');
  const emergency = await w.createDefaultUser([RoleCode.EmergencyAdmin], 'secours@investally.test');
  const business = await w.createDefaultUser([RoleCode.Hr], 'rh@investally.test');
  return { admin, supervisor, emergency, business };
}

const loginAs = (w: World, email: string) =>
  w.login.execute({ email, password: w.PASSWORD, plateforme: Plateforme.Administration, actor: actor({ ipAddress: '203.0.113.9', device: 'Firefox' }) });

describe('Compte de secours : alerte à chaque connexion (D93, CPT4-5)', () => {
  it("une connexion du compte de secours crée une alerte, une ligne d'audit et un e-mail à chaque autre compte d'administration actif", async () => {
    const w = buildIamWorld();
    const { emergency } = await cast(w);
    const other = await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin2@investally.test');
    applied(await w.setStatus.execute({ userId: other.id, enabled: false, actor: actor() }));
    w.audit.length = 0;

    const session = await loginAs(w, 'secours@investally.test');

    const open = await w.listOpenAlerts.execute();
    expect(open.items).toHaveLength(1);
    expect(open.items[0]).toMatchObject({
      plateforme: Plateforme.Administration,
      ipAddress: '203.0.113.9',
      device: 'Firefox',
      user: { id: emergency.id, email: 'secours@investally.test' },
    });
    expect(w.audit.filter((a) => a.entityType === 'EmergencyAlert').map((a) => [a.action, a.newValue?.event, a.actor.userId])).toEqual([
      [AuditAction.Create, 'emergency_login', emergency.id],
      [AuditAction.Update, 'emergency_alert_notified', emergency.id],
    ]);
    expect(w.audit.find((a) => a.newValue?.event === 'emergency_login')?.newValue).toMatchObject({ sessionId: session.sessionId });
    // L'administrateur et le superviseur actifs ; ni le compte de secours, ni l'administrateur désactivé, ni le compte métier.
    expect(w.alertEmails.sent.map((m) => m.to).sort()).toEqual(['admin@investally.test', 'superviseur@investally.test']);
    expect(w.alertEmails.sent[0].subject).toBe('Alerte : connexion du compte de secours');
  });

  it("chaque connexion crée sa propre alerte ; aucune pour les autres comptes d'administration", async () => {
    const w = buildIamWorld();
    await cast(w);
    await loginAs(w, 'admin@investally.test');
    await loginAs(w, 'superviseur@investally.test');
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(0);
    await loginAs(w, 'secours@investally.test');
    await loginAs(w, 'secours@investally.test');
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(2);
  });

  it("un e-mail en échec ne bloque pas la connexion : le bilan l'audite et le bandeau reste", async () => {
    const w = buildIamWorld();
    await cast(w);
    w.alertEmails.failFor.add('admin@investally.test');
    await expect(loginAs(w, 'secours@investally.test')).resolves.toMatchObject({ sessionId: expect.any(String) });
    expect(w.audit.find((a) => a.newValue?.event === 'emergency_alert_notified')?.newValue).toEqual({
      event: 'emergency_alert_notified',
      recipients: 2,
      sent: 1,
      failed: 1,
    });
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(1);
  });

  it("un mot de passe faux sur le compte de secours ne crée pas d'alerte (rien n'est ouvert)", async () => {
    const w = buildIamWorld();
    await cast(w);
    await expect(
      w.login.execute({ email: 'secours@investally.test', password: 'mauvais mot de passe 42', plateforme: Plateforme.Administration, actor: actor() }),
    ).rejects.toThrow();
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(0);
  });

  it("un administrateur acquitte l'alerte (audité) ; le compte de secours ne peut pas acquitter la sienne ; une seule fois", async () => {
    const w = buildIamWorld();
    const { admin, emergency } = await cast(w);
    await loginAs(w, 'secours@investally.test');
    const [alert] = (await w.listOpenAlerts.execute()).items;

    await expect(w.acknowledgeAlert.execute({ alertId: alert.id, actor: actor({ userId: emergency.id }) as never })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(1);

    await w.acknowledgeAlert.execute({ alertId: alert.id, actor: actor({ userId: admin.id }) as never });
    expect((await w.listOpenAlerts.execute()).items).toHaveLength(0);
    expect(w.emergencyAlerts.items.get(alert.id)?.toProps()).toMatchObject({ acknowledgedBy: admin.id, acknowledgedAt: expect.any(Date) });
    expect(w.audit.at(-1)).toMatchObject({
      entityType: 'EmergencyAlert',
      entityId: alert.id,
      action: AuditAction.Update,
      newValue: { event: 'emergency_alert_acknowledged', emergencyUserId: emergency.id },
    });

    await expect(w.acknowledgeAlert.execute({ alertId: alert.id, actor: actor({ userId: admin.id }) as never })).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(
      w.acknowledgeAlert.execute({ alertId: '00000000-0000-7000-8000-0000000000aa', actor: actor({ userId: admin.id }) as never }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it("le domaine refuse l'auto-acquittement et le double acquittement", () => {
    const alert = EmergencyAlert.raise({
      id: 'a',
      userId: 'secours',
      sessionId: 's',
      plateforme: Plateforme.Administration,
      ipAddress: '1',
      device: 'd',
      occurredAt: new Date(0),
    });
    expect(() => alert.acknowledge('secours', new Date(1))).toThrow(/propre connexion/);
    alert.acknowledge('admin', new Date(1));
    expect(() => alert.acknowledge('admin2', new Date(2))).toThrow(/déjà acquittée/);
  });

  it("l'e-mail d'alerte dit quand, où et d'où, sans lien", () => {
    const mail = emergencyAlertEmail('Marie', {
      id: 'a',
      userId: 'u',
      plateforme: Plateforme.Administration,
      ipAddress: '203.0.113.9',
      device: 'Firefox',
      occurredAt: new Date('2026-12-10T08:30:00Z'),
    });
    expect(mail.text).toContain('2026-12-10 08:30');
    expect(mail.text).toContain('ADMINISTRATION');
    expect(mail.text).toContain('203.0.113.9');
    expect(mail.text).not.toMatch(/https?:\/\//);
  });
});

describe('Rôles du superviseur et du compte de secours (D93)', () => {
  it("le compte de secours ne s'attribue pas depuis l'Administration ; le superviseur, oui, seul", () => {
    expect(() => parseRoles([RoleCode.EmergencyAdmin])).toThrow(/créé sur le serveur/);
    expect(parseRoles([RoleCode.Supervisor])).toEqual([RoleCode.Supervisor]);
    expect(() => parseRoles([RoleCode.Supervisor, RoleCode.AccountsAdmin])).toThrow(/ne se cumule/);
    expect(() => parseRoles([RoleCode.Supervisor, RoleCode.Hr])).toThrow(/ne se cumule/);
  });

  it('le superviseur ne compte pas comme administrateur : le dernier administrateur reste protégé ; le compte de secours, lui, compte', async () => {
    const w = buildIamWorld();
    const admin = await w.createDefaultUser([RoleCode.AccountsAdmin], 'admin@investally.test');
    await w.createDefaultUser([RoleCode.Supervisor], 'superviseur@investally.test');
    await expect(w.setStatus.execute({ userId: admin.id, enabled: false, actor: actor() })).rejects.toMatchObject({ code: 'INVARIANT_VIOLATION' });

    await w.createDefaultUser([RoleCode.EmergencyAdmin], 'secours@investally.test');
    applied(await w.setStatus.execute({ userId: admin.id, enabled: false, actor: actor() }));
  });
});

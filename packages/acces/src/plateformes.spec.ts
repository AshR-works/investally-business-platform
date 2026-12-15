import { RoleCode, ROLES, ROLES_FINANCE, Scope, resolveGrants } from './roles';
import { ROLES_D_ADMINISTRATION } from './administration';
import {
  EMETTEUR_DES_JETONS,
  PLATEFORMES,
  Plateforme,
  audienceDe,
  droitsPourPlateforme,
  peutEntrer,
  permissionsSansPlateforme,
  plateformeDe,
  plateformeDeAudience,
} from './plateformes';

describe('plateformes (D88, LC-2)', () => {
  it('rattache chaque permission du catalogue à une plateforme ou la déclare transverse', () => {
    expect(permissionsSansPlateforme()).toEqual([]);
  });

  it('range les domaines : hr → RH, bd/training/docs/reporting → CRM, iam/audit → Administration ; iam.session est transverse', () => {
    expect(plateformeDe('hr.leave.read')).toBe(Plateforme.Rh);
    expect(plateformeDe('bd.company.read')).toBe(Plateforme.Crm);
    expect(plateformeDe('training.session.read')).toBe(Plateforme.Crm);
    expect(plateformeDe('iam.user.read')).toBe(Plateforme.Administration);
    expect(plateformeDe('audit.log.read')).toBe(Plateforme.Administration);
    expect(plateformeDe('iam.session.revoke')).toBeNull();
    expect(plateformeDe('inconnu.chose.read')).toBeUndefined();
  });

  it('ne transmet à une plateforme que ses propres droits et les droits transverses', () => {
    const droits = droitsPourPlateforme(resolveGrants(RoleCode.SuperAdmin), Plateforme.Rh);
    const codes = Object.keys(droits);
    expect(codes.length).toBeGreaterThan(0);
    expect(codes.every((code) => code.startsWith('hr.') || code.startsWith('iam.session.'))).toBe(true);
    expect(codes).not.toContain('iam.user.read');
    expect(codes).not.toContain('bd.company.read');
    // Les permissions transverses (ses propres sessions) suivent le compte sur chaque plateforme.
    for (const plateforme of PLATEFORMES) {
      expect(droitsPourPlateforme(resolveGrants(RoleCode.SuperAdmin), plateforme)).toMatchObject({
        'iam.session.read': expect.any(String),
        'iam.session.revoke': expect.any(String),
      });
    }
  });

  it('garde la portée la plus large quand une permission apparaît deux fois', () => {
    const droits = droitsPourPlateforme(
      [
        { permission: 'hr.leave.read', scope: Scope.Own },
        { permission: 'hr.leave.read', scope: Scope.All },
        { permission: 'hr.leave.read', scope: Scope.Team },
      ],
      Plateforme.Rh,
    );
    expect(droits).toEqual({ 'hr.leave.read': Scope.All });
  });

  it("n'ouvre une plateforme qu'à un compte qui y détient un droit propre (les droits transverses ne suffisent pas)", () => {
    expect(peutEntrer([{ permission: 'iam.session.read', scope: Scope.Own }], Plateforme.Rh)).toBe(false);
    expect(peutEntrer([{ permission: 'hr.leave.read', scope: Scope.Own }], Plateforme.Rh)).toBe(true);
    // Tout rôle métier entre dans la RH (chacun demande ses absences, plan du lot §5.1) ; ni les rôles d'administration (D93) ni les
    // fonctions Finance (D98), qui s'ajoutent au rôle métier de la personne, n'y entrent seuls.
    for (const role of ROLES)
      expect([role.code, peutEntrer(resolveGrants(role.code), Plateforme.Rh)]).toEqual([
        role.code,
        !ROLES_D_ADMINISTRATION.has(role.code) && !ROLES_FINANCE.has(role.code),
      ]);
    // Par les seuls droits ; `peutEntrerAvecRoles` réserve en outre l'Administration aux rôles d'administration (CPT4-6).
    expect(
      ROLES.filter((role) => peutEntrer(resolveGrants(role.code), Plateforme.Administration))
        .map((r) => r.code)
        .sort(),
    ).toEqual([RoleCode.AccountsAdmin, RoleCode.Direction, RoleCode.EmergencyAdmin, RoleCode.SuperAdmin, RoleCode.Supervisor].sort());
    // Finance (D100) : les huit rôles Finance, et les administrateurs des comptes pour créer les comptes du plan (D116). Aucune permission
    // Assets pour l'instant : personne n'y entre.
    const financeAussi = new Set<string>([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin]);
    for (const role of ROLES)
      expect([role.code, peutEntrer(resolveGrants(role.code), Plateforme.Finance)]).toEqual([
        role.code,
        ROLES_FINANCE.has(role.code) || financeAussi.has(role.code),
      ]);
    for (const role of ROLES) expect(peutEntrer(resolveGrants(role.code), Plateforme.Assets)).toBe(false);
  });

  it('associe une audience distincte à chaque plateforme, et refuse une audience inconnue', () => {
    const audiences = PLATEFORMES.map(audienceDe);
    expect(new Set(audiences).size).toBe(PLATEFORMES.length);
    for (const plateforme of PLATEFORMES) expect(plateformeDeAudience(audienceDe(plateforme))).toBe(plateforme);
    expect(plateformeDeAudience('investally-crm-api')).toBeNull();
    expect(EMETTEUR_DES_JETONS).toBe('investally-comptes');
  });
});

import { cumulInterdit, estRoleDAdministration, peutEntrerAvecRoles, ROLES_ADMINISTRATEURS } from './administration';
import { Plateforme, PLATEFORMES } from './plateformes';
import { ROLES, RoleCode, resolveGrants } from './roles';

const grantsOf = (roles: readonly RoleCode[]) => roles.flatMap((role) => resolveGrants(role));

const ADMINISTRATION = [RoleCode.AccountsAdmin, RoleCode.Supervisor, RoleCode.EmergencyAdmin];

describe('administration séparée (D93)', () => {
  it("range l'Administrateur des comptes, le superviseur et le compte de secours parmi les rôles d'administration, et aucun rôle métier", () => {
    for (const { code } of ROLES) expect([code, estRoleDAdministration(code)]).toEqual([code, ADMINISTRATION.includes(code)]);
    expect([...ROLES_ADMINISTRATEURS].sort()).toEqual([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin].sort());
  });

  it("interdit d'accompagner un rôle d'administration d'un autre rôle, métier ou d'administration (CPT4-1)", () => {
    for (const admin of ADMINISTRATION) {
      for (const { code } of ROLES.filter((r) => r.code !== admin)) expect([admin, code, cumulInterdit([admin, code])]).toEqual([admin, code, true]);
      expect(cumulInterdit([admin])).toBe(false);
      expect(cumulInterdit([admin, admin])).toBe(false);
    }
    expect(cumulInterdit([RoleCode.Direction, RoleCode.Hr])).toBe(false);
  });

  it("réserve la plateforme Administration aux comptes d'administration ; la Direction n'y entre plus (CPT4-6)", () => {
    for (const { code } of ROLES) {
      const entre = peutEntrerAvecRoles([code], grantsOf([code]), Plateforme.Administration);
      expect({ code, entre }).toEqual({ code, entre: ADMINISTRATION.includes(code) });
    }
  });

  it("n'ouvre aux comptes d'administration aucune plateforme métier, hors la Finance pour les administrateurs (création du plan, D116)", () => {
    for (const admin of ADMINISTRATION) {
      for (const plateforme of PLATEFORMES.filter((p) => p !== Plateforme.Administration)) {
        const attendu = plateforme === Plateforme.Finance && ROLES_ADMINISTRATEURS.has(admin);
        expect([admin, plateforme, peutEntrerAvecRoles([admin], grantsOf([admin]), plateforme)]).toEqual([admin, plateforme, attendu]);
      }
    }
  });

  it("laisse inchangée l'entrée des plateformes métier (droit propre exigé, LC-2)", () => {
    expect(peutEntrerAvecRoles([RoleCode.Hr], grantsOf([RoleCode.Hr]), Plateforme.Rh)).toBe(true);
    expect(peutEntrerAvecRoles([RoleCode.Tax], grantsOf([RoleCode.Tax]), Plateforme.Crm)).toBe(false);
  });
});

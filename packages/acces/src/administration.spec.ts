import { cumulInterdit, estRoleDAdministration, peutEntrerAvecRoles } from './administration';
import { Plateforme, PLATEFORMES } from './plateformes';
import { ROLES, RoleCode, resolveGrants } from './roles';

const grantsOf = (roles: readonly RoleCode[]) => roles.flatMap((role) => resolveGrants(role));

describe('administration séparée (D93)', () => {
  it("range l'Administrateur des comptes parmi les rôles d'administration, et aucun rôle métier", () => {
    expect(estRoleDAdministration(RoleCode.AccountsAdmin)).toBe(true);
    for (const role of ROLES.map((r) => r.code).filter((code) => code !== RoleCode.AccountsAdmin)) {
      expect(estRoleDAdministration(role)).toBe(false);
    }
  });

  it("interdit de cumuler un rôle d'administration avec un rôle métier, quel qu'il soit (CPT4-1)", () => {
    for (const role of ROLES.map((r) => r.code).filter((code) => !estRoleDAdministration(code))) {
      expect(cumulInterdit([RoleCode.AccountsAdmin, role])).toBe(true);
      expect(cumulInterdit([role])).toBe(false);
    }
    expect(cumulInterdit([RoleCode.AccountsAdmin])).toBe(false);
    expect(cumulInterdit([RoleCode.Direction, RoleCode.Hr])).toBe(false);
  });

  it("réserve la plateforme Administration aux comptes d'administration ; la Direction n'y entre plus (CPT4-6)", () => {
    for (const { code } of ROLES) {
      const entre = peutEntrerAvecRoles([code], grantsOf([code]), Plateforme.Administration);
      expect({ code, entre }).toEqual({ code, entre: code === RoleCode.AccountsAdmin });
    }
  });

  it("n'ouvre à l'Administrateur des comptes aucune plateforme métier", () => {
    for (const plateforme of PLATEFORMES.filter((p) => p !== Plateforme.Administration)) {
      expect(peutEntrerAvecRoles([RoleCode.AccountsAdmin], grantsOf([RoleCode.AccountsAdmin]), plateforme)).toBe(false);
    }
  });

  it("laisse inchangée l'entrée des plateformes métier (droit propre exigé, LC-2)", () => {
    expect(peutEntrerAvecRoles([RoleCode.Hr], grantsOf([RoleCode.Hr]), Plateforme.Rh)).toBe(true);
    expect(peutEntrerAvecRoles([RoleCode.Tax], grantsOf([RoleCode.Tax]), Plateforme.Crm)).toBe(false);
  });
});

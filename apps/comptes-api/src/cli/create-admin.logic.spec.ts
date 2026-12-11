import { RoleCode } from '@investally/acces';
import { parseAdminArgs } from './create-admin.logic';

describe('parseAdminArgs', () => {
  it('lit --email et --name (formes séparée et avec =)', () => {
    expect(parseAdminArgs(['--email', 'a@b.test', '--name', 'Marie Kamga'])).toEqual({ email: 'a@b.test', name: 'Marie Kamga', role: RoleCode.AccountsAdmin });
    expect(parseAdminArgs(['--email=a@b.test', '--name=Marie Kamga'])).toEqual({ email: 'a@b.test', name: 'Marie Kamga', role: RoleCode.AccountsAdmin });
  });

  it('lit --role : administrateur (par défaut), superviseur ou secours ; rien d’autre (D93)', () => {
    const base = ['--email', 'a@b.test', '--name', 'M'];
    expect(parseAdminArgs([...base, '--role', 'superviseur']).role).toBe(RoleCode.Supervisor);
    expect(parseAdminArgs([...base, '--role=secours']).role).toBe(RoleCode.EmergencyAdmin);
    expect(parseAdminArgs([...base, '--role', 'administrateur']).role).toBe(RoleCode.AccountsAdmin);
    expect(() => parseAdminArgs([...base, '--role', 'SUPER_ADMIN'])).toThrow(/--role doit valoir/);
    expect(() => parseAdminArgs([...base, '--role', 'direction'])).toThrow(/--role doit valoir/);
  });

  it("REFUSE le mot de passe en argument (historique du shell, liste des processus)", () => {
    expect(() => parseAdminArgs(['--email', 'a@b.test', '--name', 'M', '--password', 'secret'])).toThrow(/jamais le mot de passe/);
    expect(() => parseAdminArgs(['--email', 'a@b.test', '--name', 'M', '--password=secret'])).toThrow(/jamais le mot de passe/);
  });

  it('exige les deux options et refuse les options inconnues', () => {
    expect(() => parseAdminArgs(['--name', 'M'])).toThrow('--email est obligatoire');
    expect(() => parseAdminArgs(['--email', 'a@b.test'])).toThrow('--name est obligatoire');
    expect(() => parseAdminArgs(['--email', 'a@b.test', '--name', 'M', '--team', 'x'])).toThrow(/Option inconnue/);
  });

  it('refuse une valeur manquante ou qui ressemble à une option', () => {
    expect(() => parseAdminArgs(['--email', '--name', 'M'])).toThrow(/Valeur manquante/);
    expect(() => parseAdminArgs(['--email', 'a@b.test', '--name'])).toThrow(/Valeur manquante/);
  });
});

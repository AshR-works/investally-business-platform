import { checkPasswordPolicy } from '../modules/iam/domain/password-policy';
import { Plateforme, ROLES_FINANCE, RoleCode } from '@investally/acces';
import {
  assertNotProduction,
  DEMO_USERS,
  demoAccountInfo,
  generateDemoPassword,
  parseApplicationUrls,
  PLATEFORME_NON_LANCEE,
  plateformesDe,
  rolesManquants,
  withDemoInfo,
} from './demo-users.logic';

describe('comptes de démonstration', () => {
  it("couvre tous les rôles sauf SuperAdmin (réservé à l'ancienne API, D93)", () => {
    const covered = new Set(DEMO_USERS.flatMap((u) => [u.role, ...(u.extraRoles ?? [])]));
    for (const role of Object.values(RoleCode)) {
      expect(covered.has(role)).toBe(role !== RoleCode.SuperAdmin);
    }
  });

  it('utilise des adresses uniques du domaine réservé .test', () => {
    const emails = DEMO_USERS.map((u) => u.email);
    expect(new Set(emails).size).toBe(emails.length);
    for (const email of emails) expect(email.endsWith('.test')).toBe(true);
  });

  it('crée chaque responsable avant son équipe', () => {
    DEMO_USERS.forEach((user, index) => {
      if (!user.managerEmail) return;
      expect(DEMO_USERS.findIndex((u) => u.email === user.managerEmail)).toBeGreaterThanOrEqual(0);
      expect(DEMO_USERS.findIndex((u) => u.email === user.managerEmail)).toBeLessThan(index);
    });
  });

  it('génère des mots de passe différents et conformes à la politique', () => {
    const a = generateDemoPassword();
    const b = generateDemoPassword();
    expect(a).not.toBe(b);
    for (const user of DEMO_USERS) {
      expect(checkPasswordPolicy(generateDemoPassword(), { email: user.email, displayName: user.name })).toEqual([]);
    }
  });

  it('est interdit en production', () => {
    expect(() => assertNotProduction({ NODE_ENV: 'production' })).toThrow('interdits en production');
    expect(() => assertNotProduction({ NODE_ENV: 'development' })).not.toThrow();
    expect(() => assertNotProduction({})).not.toThrow();
  });
});

describe('champ « info » du fichier des comptes de démonstration', () => {
  const urls = parseApplicationUrls('RH=http://127.0.0.1:3002,ADMINISTRATION=http://127.0.0.1:3003');
  const byEmail = (prefix: string) => DEMO_USERS.find((u) => u.email.startsWith(`${prefix}@`))!;

  it('chaque compte décrit exactement les plateformes où le catalogue des droits le laisse entrer', () => {
    for (const user of DEMO_USERS) {
      expect([user.email, Object.keys(user.acces).sort()]).toEqual([user.email, plateformesDe(user).sort()]);
      expect(plateformesDe(user).length).toBeGreaterThan(0);
    }
  });

  it("les comptes d'administration n'ont que l'Administration, plus la Finance pour créer les comptes du plan (D116) ; les comptes métier ne l'ont jamais", () => {
    expect(plateformesDe(byEmail('superviseur'))).toEqual([Plateforme.Administration]);
    for (const prefix of ['admin2', 'secours'])
      expect([...plateformesDe(byEmail(prefix))].sort()).toEqual([Plateforme.Administration, Plateforme.Finance].sort());
    // Comptes de fonctions Finance seules (D100) : ils n'entrent que dans la Finance.
    const financeSeule = (u: (typeof DEMO_USERS)[number]) => [u.role, ...(u.extraRoles ?? [])].every((r) => ROLES_FINANCE.has(r));
    for (const user of DEMO_USERS.filter(financeSeule)) expect([user.email, plateformesDe(user)]).toEqual([user.email, [Plateforme.Finance]]);
    for (const user of DEMO_USERS.filter((u) => !financeSeule(u) && !['admin2', 'superviseur', 'secours'].some((p) => u.email.startsWith(`${p}@`)))) {
      expect([user.email, plateformesDe(user).includes(Plateforme.Administration), plateformesDe(user).includes(Plateforme.Rh)]).toEqual([
        user.email,
        false,
        true,
      ]);
    }
  });

  it("donne l'adresse des applications lancées par la pile, et signale les autres", () => {
    expect(demoAccountInfo(byEmail('admin2'), urls)).toEqual([
      { application: 'Finance', adresse: PLATEFORME_NON_LANCEE, type_acces: expect.stringContaining('Création des comptes du plan') },
      { application: 'Administration', adresse: 'http://127.0.0.1:3003', type_acces: expect.stringContaining('Administrateur des comptes') },
    ]);
    const direction = demoAccountInfo(byEmail('direction'), urls);
    expect(direction.map((i) => [i.application, i.adresse])).toEqual([
      ['RH', 'http://127.0.0.1:3002'],
      ['CRM', PLATEFORME_NON_LANCEE],
    ]);
    expect(demoAccountInfo(byEmail('rh'), new Map())[0].adresse).toBe(PLATEFORME_NON_LANCEE);
  });

  it('recalcule « info » en tête sans toucher au mot de passe ; une ligne inconnue reste intacte', () => {
    const before = [
      { email: byEmail('rh').email, role: 'HR', password: 'secret-1' },
      {
        info: [{ application: 'ancienne', adresse: 'x', type_acces: 'périmé' }],
        email: byEmail('superviseur').email,
        role: 'SUPERVISOR',
        password: 'secret-2',
      },
      { email: 'autre@exemple.test', role: 'HR', password: 'secret-3' },
    ];
    const after = withDemoInfo(before, urls);
    expect(Object.keys(after[0])).toEqual(['info', 'email', 'role', 'password']);
    expect(after.map((e) => e.password)).toEqual(['secret-1', 'secret-2', 'secret-3']);
    expect(after[1].info).toEqual(demoAccountInfo(byEmail('superviseur'), urls));
    expect(after[2]).toBe(before[2]);
    expect(JSON.stringify(withDemoInfo(after, urls))).toBe(JSON.stringify(after));
  });

  it("refuse une liste d'adresses mal formée", () => {
    expect(parseApplicationUrls(undefined).size).toBe(0);
    expect(parseApplicationUrls(' rh=http://a , ').get(Plateforme.Rh)).toBe('http://a');
    expect(() => parseApplicationUrls('PAIE=http://a')).toThrow('plateforme inconnue');
    expect(() => parseApplicationUrls('RH=ftp://a')).toThrow('adresse invalide');
    expect(() => parseApplicationUrls('RH=http://a,RH=http://b')).toThrow('deux fois');
    expect(() => parseApplicationUrls('http://a')).toThrow('plateforme inconnue');
  });
});

describe("rôles manquants d'un compte de démonstration déjà présent", () => {
  const finance = DEMO_USERS.find((demo) => demo.email.startsWith('finance@'))!;

  it("donne les rôles attendus qu'un compte créé avant la Finance n'a pas (cas de la pile du 11 décembre)", () => {
    expect(finance.extraRoles?.length).toBeGreaterThan(0);
    expect(rolesManquants(finance, [finance.role])).toEqual([...finance.extraRoles!]);
  });

  it('ne donne rien quand le compte a déjà tous ses rôles, et ne retire jamais un rôle ajouté à la main', () => {
    const attendus = [finance.role, ...(finance.extraRoles ?? [])];
    expect(rolesManquants(finance, attendus)).toEqual([]);
    expect(rolesManquants(finance, [...attendus, RoleCode.Direction])).toEqual([]);
  });

  it("donne tous les rôles attendus à un compte qui n'en a aucun", () => {
    expect(rolesManquants(finance, [])).toEqual([finance.role, ...(finance.extraRoles ?? [])]);
  });
});

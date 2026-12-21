import { PERMISSIONS, PERMISSION_CODES } from './permission-catalog';
import { ROLES_D_ADMINISTRATION } from './administration';
import { ROLES, ROLES_FINANCE, ROLE_GRANTS, RoleCode, Scope, resolveGrants, unknownPatterns } from './roles';
import { Plateforme, peutEntrer } from './plateformes';

const codesOf = (role: RoleCode) => resolveGrants(role).map((g) => g.permission);

/**
 * Rôles des comptes métier : l'Administrateur des comptes n'a, à dessein, aucun droit RH (D93, IW-6) ; les fonctions Finance
 * (D98) s'ajoutent au rôle métier de la personne et n'ouvrent que la Finance.
 */
const ROLES_METIER = Object.values(RoleCode).filter((r) => !ROLES_D_ADMINISTRATION.has(r) && !ROLES_FINANCE.has(r));

describe('Catalogue de permissions', () => {
  it('a des codes uniques au format module.ressource.action', () => {
    const codes = PERMISSIONS.map((p) => p.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(/^[a-z]+\.[a-z_]+\.[a-z_]+$/);
  });

  it("n'offre aucune permission d'écriture ou de suppression sur le journal d'audit (append-only)", () => {
    const auditActions = PERMISSIONS.filter((p) => p.module === 'audit').map((p) => p.action);
    expect(auditActions.sort()).toEqual(['export', 'read']);
  });
});

describe('Matrice rôles → permissions', () => {
  it('ne contient aucune faute de frappe (tout motif correspond au catalogue)', () => {
    expect(unknownPatterns()).toEqual([]);
  });

  it('définit exactement un jeu de droits par rôle déclaré', () => {
    expect(Object.keys(ROLE_GRANTS).sort()).toEqual(ROLES.map((r) => r.code).sort());
  });

  it("n'a aucune permission orpheline : chaque permission est accordée à au moins un rôle", () => {
    const granted = new Set(Object.values(RoleCode).flatMap(codesOf));
    const orphans = [...PERMISSION_CODES].filter((code) => !granted.has(code));
    expect(orphans).toEqual([]);
  });

  it('donne au SuperAdmin toutes les permissions du catalogue hors Finance, en portée Tous (décision produit : accès complet au CRM)', () => {
    const granted = resolveGrants(RoleCode.SuperAdmin);
    expect(granted.map((g) => g.permission).sort()).toEqual([...PERMISSION_CODES].filter((code) => !code.startsWith('finance.')).sort());
    expect(granted.every((g) => g.scope === Scope.All)).toBe(true);
  });

  it("réserve la gestion des comptes et des rôles au SuperAdmin (ancienne API), à l'Administrateur des comptes et au compte de secours (D93)", () => {
    const adminOnly = [
      'iam.user.create',
      'iam.user.update',
      'iam.user.disable',
      'iam.user.assign_role',
      'iam.user.reset_mfa',
      'iam.user.reset_password',
      'iam.role.manage',
      'iam.export.read',
    ];
    const administrateurs: string[] = [RoleCode.SuperAdmin, RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin];
    for (const role of Object.values(RoleCode).filter((r) => !administrateurs.includes(r))) {
      expect(codesOf(role).filter((c) => adminOnly.includes(c))).toEqual([]);
    }
    for (const code of adminOnly) {
      expect(codesOf(RoleCode.SuperAdmin)).toContain(code);
      expect(codesOf(RoleCode.AccountsAdmin)).toContain(code);
      expect(codesOf(RoleCode.EmergencyAdmin)).toContain(code);
    }
  });

  it('donne au compte de secours exactement les droits de l’Administrateur des comptes (D93, CPT4-5)', () => {
    expect(resolveGrants(RoleCode.EmergencyAdmin)).toEqual(resolveGrants(RoleCode.AccountsAdmin));
  });

  it('limite le superviseur à la lecture des sessions de tous et du journal, sans aucune écriture ni export (D93, CPT4-4)', () => {
    expect(
      resolveGrants(RoleCode.Supervisor)
        .map((g) => `${g.permission}:${g.scope}`)
        .sort(),
    ).toEqual(['audit.log.read:ALL', 'iam.session.read:ALL', 'iam.session.revoke:OWN']);
  });

  it("ne donne à l'Administrateur des comptes, hors iam et audit, que la création des comptes du plan Finance et les habilitations sur les sociétés (D93, IW-6, revu par D116 et D124)", () => {
    const metier = codesOf(RoleCode.AccountsAdmin).filter((c) => !/^(iam|audit)\./.test(c));
    expect(metier.sort()).toEqual(['finance.accounts.create', 'finance.accounts.read', 'finance.companies.manage', 'finance.workspace.read']);
  });

  it('réserve les habilitations sur les sociétés du groupe aux administrateurs des comptes (D124, ADR-0025)', () => {
    expect(
      ROLES.map((r) => r.code)
        .filter((code) => codesOf(code).includes('finance.companies.manage'))
        .sort(),
    ).toEqual([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin].sort());
  });

  it("réserve la création d'un compte du plan aux administrateurs des comptes et au RAF (D116, revu par D128)", () => {
    expect(
      ROLES.map((r) => r.code)
        .filter((code) => codesOf(code).includes('finance.accounts.create'))
        .sort(),
    ).toEqual([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin, RoleCode.FinManager].sort());
  });

  it('limite la Direction à la lecture, au téléchargement et à l’export sur le métier', () => {
    const allowedActions = new Set(['read', 'export', 'download']);
    const direction = resolveGrants(RoleCode.Direction).filter((g) => /^(bd|training|docs)\./.test(g.permission));
    const writes = direction.filter((g) => !allowedActions.has(g.permission.split('.')[2]));
    expect(writes).toEqual([]);
  });

  it('ne donne au chargé de compte aucune portée ALL sur le pipeline commercial', () => {
    const wide = resolveGrants(RoleCode.AccountManager).filter((g) => g.permission.startsWith('bd.') && g.scope === Scope.All);
    expect(wide).toEqual([]);
  });

  it("n'accorde aucun export massif au chargé de compte, au support ni au formateur", () => {
    for (const role of [RoleCode.AccountManager, RoleCode.Support, RoleCode.Trainer]) {
      expect(codesOf(role).filter((c) => c.endsWith('.export'))).toEqual([]);
    }
  });

  it('ne donne aucun droit commercial ni Investudy aux rôles RH et Fiscalité ; seule la RH gère le personnel (D57)', () => {
    for (const role of [RoleCode.Hr, RoleCode.Tax]) {
      expect(codesOf(role).filter((c) => !c.startsWith('iam.session.') && !c.startsWith('hr.'))).toEqual([]);
    }
    expect(
      codesOf(RoleCode.Tax).filter(
        (c) =>
          c.startsWith('hr.') && !c.startsWith('hr.leave.') && !c.startsWith('hr.contract.') && !c.startsWith('hr.journey.') && !c.startsWith('hr.presence.'),
      ),
    ).toEqual(['hr.directory.read', 'hr.employee.read']);
    expect(
      codesOf(RoleCode.Hr).filter(
        (c) =>
          c.startsWith('hr.') && !c.startsWith('hr.leave.') && !c.startsWith('hr.contract.') && !c.startsWith('hr.journey.') && !c.startsWith('hr.presence.'),
      ),
    ).toEqual(['hr.directory.read', 'hr.employee.archive', 'hr.employee.create', 'hr.employee.read', 'hr.employee.update']);
  });

  it('RH légère (D57) : l’annuaire est lisible de tous en portée Tous ; la fiche suit la portée ; seuls la RH et le Super administrateur écrivent', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    for (const role of ROLES_METIER) expect([role, scope(role, 'hr.directory.read')]).toEqual([role, Scope.All]);
    expect(scope(RoleCode.Hr, 'hr.employee.read')).toBe(Scope.All);
    expect(scope(RoleCode.Direction, 'hr.employee.read')).toBe(Scope.All);
    expect(scope(RoleCode.SuperAdmin, 'hr.employee.read')).toBe(Scope.All);
    expect(scope(RoleCode.HeadOfSales, 'hr.employee.read')).toBe(Scope.Team);
    expect(scope(RoleCode.AccountManager, 'hr.employee.read')).toBe(Scope.Own);
    for (const role of ROLES_METIER.filter((r) => r !== RoleCode.Hr && r !== RoleCode.SuperAdmin)) {
      expect(codesOf(role).filter((c) => ['hr.employee.create', 'hr.employee.update', 'hr.employee.archive'].includes(c))).toEqual([]);
    }
    // Aucune permission de salaire, de paie ou de donnée sensible n'existe dans le catalogue.
    expect(
      codesOf(RoleCode.SuperAdmin)
        .filter(
          (c) =>
            c.startsWith('hr.') && !c.startsWith('hr.leave.') && !c.startsWith('hr.contract.') && !c.startsWith('hr.journey.') && !c.startsWith('hr.presence.'),
        )
        .sort(),
    ).toEqual(['hr.directory.read', 'hr.employee.archive', 'hr.employee.create', 'hr.employee.read', 'hr.employee.update']);
  });

  it('absences et congés (D64, D84) : chacun demande et lit les siennes ; seul le manager d’équipe valide celles de son équipe directe ; la RH et le Super administrateur gèrent ; la Direction lit tout', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    for (const role of ROLES_METIER) {
      expect([role, scope(role, 'hr.leave.create') !== undefined]).toEqual([role, true]);
      expect([role, scope(role, 'hr.leave.read') !== undefined]).toEqual([role, true]);
    }
    for (const role of ROLES_METIER.filter((r) => r !== RoleCode.Hr && r !== RoleCode.SuperAdmin)) {
      expect([role, scope(role, 'hr.leave.create')]).toEqual([role, Scope.Own]);
      // MGR-2 : la validation des absences d'autrui passe par le rôle « Manager d'équipe » (portée Équipe = organigramme RH), aucun autre rôle ne l'a.
      expect([role, scope(role, 'hr.leave.approve')]).toEqual([role, role === RoleCode.TeamManager ? Scope.Team : undefined]);
      expect([role, scope(role, 'hr.leave.manage')]).toEqual([role, undefined]);
      expect([role, scope(role, 'hr.leave.read')]).toEqual([role, role === RoleCode.Direction ? Scope.All : Scope.Own]);
    }
    for (const role of [RoleCode.Hr, RoleCode.SuperAdmin]) {
      for (const action of ['read', 'create', 'approve', 'manage'])
        expect([role, action, scope(role, `hr.leave.${action}`)]).toEqual([role, action, Scope.All]);
    }
  });

  it('contrats du personnel (D67) : la RH et le Super administrateur gèrent, la Direction lit tout, chacun lit le sien, personne d’autre ne gère', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    for (const role of ROLES_METIER.filter((r) => r !== RoleCode.Hr && r !== RoleCode.SuperAdmin)) {
      expect([role, scope(role, 'hr.contract.manage')]).toEqual([role, undefined]);
      expect([role, scope(role, 'hr.contract.read')]).toEqual([role, role === RoleCode.Direction ? Scope.All : Scope.Own]);
    }
    for (const role of [RoleCode.Hr, RoleCode.SuperAdmin]) {
      for (const action of ['read', 'manage']) expect([role, action, scope(role, `hr.contract.${action}`)]).toEqual([role, action, Scope.All]);
    }
    // Aucune permission de salaire ni de paie dans le catalogue.
    for (const role of Object.values(RoleCode)) expect(codesOf(role).filter((c) => /salary|salaire|payroll|paie/.test(c))).toEqual([]);
  });

  it('présences déclaratives (D69, D84) : chacun déclare pour soi et lit sa ligne ; le manager d’équipe déclare et lit pour son équipe ; la RH et le Super administrateur déclarent pour tous ; la RH et la Direction lisent tout', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    for (const role of ROLES_METIER.filter((r) => r !== RoleCode.Hr && r !== RoleCode.SuperAdmin && r !== RoleCode.TeamManager)) {
      expect([role, 'declare', scope(role, 'hr.presence.declare')]).toEqual([role, 'declare', Scope.Own]);
      expect([role, 'read', scope(role, 'hr.presence.read')]).toEqual([role, 'read', role === RoleCode.Direction ? Scope.All : Scope.Own]);
    }
    for (const action of ['read', 'declare']) expect([action, scope(RoleCode.TeamManager, `hr.presence.${action}`)]).toEqual([action, Scope.Team]);
    for (const role of [RoleCode.Hr, RoleCode.SuperAdmin]) {
      for (const action of ['read', 'declare']) expect([role, action, scope(role, `hr.presence.${action}`)]).toEqual([role, action, Scope.All]);
    }
  });

  it('parcours d’intégration et de départ (D67) : la RH et le Super administrateur gèrent, la Direction lit tout, chacun lit les siens, personne d’autre ne gère', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    for (const role of ROLES_METIER.filter((r) => r !== RoleCode.Hr && r !== RoleCode.SuperAdmin)) {
      expect([role, scope(role, 'hr.journey.manage')]).toEqual([role, undefined]);
      expect([role, scope(role, 'hr.journey.read')]).toEqual([role, role === RoleCode.Direction ? Scope.All : Scope.Own]);
    }
    for (const role of [RoleCode.Hr, RoleCode.SuperAdmin]) {
      for (const action of ['read', 'manage']) expect([role, action, scope(role, `hr.journey.${action}`)]).toEqual([role, action, Scope.All]);
    }
  });

  it("n'accorde jamais iam.session.revoke ou read en portée ALL à un rôle autre que les administrateurs (le superviseur lit seulement)", () => {
    const administrateurs: string[] = [RoleCode.SuperAdmin, RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin];
    for (const role of Object.values(RoleCode).filter((r) => !administrateurs.includes(r))) {
      const wide = resolveGrants(role).filter((g) => g.permission.startsWith('iam.session.') && g.scope === Scope.All);
      expect(wide.map((g) => g.permission)).toEqual(role === RoleCode.Supervisor ? ['iam.session.read'] : []);
    }
  });

  it('exige le MFA pour tous les rôles (décision produit)', () => {
    expect(ROLES.filter((r) => !r.mfaRequired).map((r) => r.code)).toEqual([]);
  });

  it('retient la portée la plus large quand un motif et un code exact se recoupent', () => {
    const hos = resolveGrants(RoleCode.HeadOfSales).find((g) => g.permission === 'bd.opportunity.read');
    expect(hos?.scope).toBe(Scope.All);
  });

  it('certifications (S5.3c) : le Responsable commercial lit en portée Équipe (filtrée par entreprise), le formateur en portée Propre', () => {
    const scope = (role: RoleCode, permission: string) => resolveGrants(role).find((g) => g.permission === permission)?.scope;
    expect(scope(RoleCode.HeadOfSales, 'training.certification.read')).toBe(Scope.Team);
    expect(scope(RoleCode.Trainer, 'training.certification.read')).toBe(Scope.Own);
    expect(scope(RoleCode.Direction, 'training.certification.read')).toBe(Scope.All);
    expect(codesOf(RoleCode.AccountManager).filter((c) => c.startsWith('training.certification.'))).toEqual([]);
  });

  it('ne donne jamais au formateur le droit de saisir ou lire les présences (S1/ADR-0016 : externe, sans compte)', () => {
    expect(codesOf(RoleCode.Trainer).filter((c) => c.startsWith('training.attendance.'))).toEqual([]);
  });

  it("ne donne jamais au formateur le droit de saisir ou lire les évaluations (S1/ADR-0016 : même hypothèse jamais retenue qu'un compte formateur, S5.3b)", () => {
    expect(codesOf(RoleCode.Trainer).filter((c) => c.startsWith('training.evaluation.'))).toEqual([]);
  });

  it("le catalogue distingue gérer les seuils d'éligibilité des autres actions sur les évaluations (S5.3b, D31)", () => {
    expect(PERMISSION_CODES.has('training.evaluation.manage')).toBe(true);
    expect(PERMISSION_CODES.has('training.evaluation.read')).toBe(true);
    expect(PERMISSION_CODES.has('training.evaluation.record')).toBe(true);
  });

  it('le catalogue distingue clôturer et rouvrir une session (S5.3a, S7) ; seul le Responsable Investudy et le Super administrateur les détiennent', () => {
    expect(PERMISSION_CODES.has('training.session.close')).toBe(true);
    expect(PERMISSION_CODES.has('training.session.reopen')).toBe(true);
    for (const role of [RoleCode.TrainingManager, RoleCode.SuperAdmin]) {
      expect(codesOf(role)).toContain('training.session.reopen');
    }
    for (const role of Object.values(RoleCode).filter((r) => r !== RoleCode.TrainingManager && r !== RoleCode.SuperAdmin)) {
      expect(codesOf(role)).not.toContain('training.session.reopen');
    }
  });
});

describe('Rôles de la plateforme Finance (D98, D100)', () => {
  it('compte huit rôles FIN_*, tous avec second facteur', () => {
    expect([...ROLES_FINANCE].sort()).toEqual(
      Object.values(RoleCode)
        .filter((r) => r.startsWith('FIN_'))
        .sort(),
    );
    expect(ROLES_FINANCE.size).toBe(8);
    for (const role of ROLES.filter((r) => ROLES_FINANCE.has(r.code))) expect([role.code, role.mfaRequired]).toEqual([role.code, true]);
  });

  it("n'ouvre que la plateforme Finance : ni RH, ni CRM, ni Administration", () => {
    for (const role of ROLES_FINANCE) {
      const grants = resolveGrants(role);
      expect([role, peutEntrer(grants, Plateforme.Finance)]).toEqual([role, true]);
      for (const autre of [Plateforme.Rh, Plateforme.Crm, Plateforme.Administration, Plateforme.Assets]) {
        expect([role, autre, peutEntrer(grants, autre)]).toEqual([role, autre, false]);
      }
    }
  });

  it("réserve le droit Finance aux huit rôles Finance et aux administrateurs des comptes pour le plan (le rôle FINANCE du CRM et le Super administrateur n'entrent pas dans la Finance)", () => {
    const titulaires = ROLES.filter((r) => codesOf(r.code).some((code) => code.startsWith('finance.'))).map((r) => r.code);
    expect(titulaires.sort()).toEqual([...ROLES_FINANCE, RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin].sort());
  });

  it("contrôle d'intégrité (D103) : lecture pour le comptable, le responsable comptable et le contrôleur ; lancement pour les deux derniers", () => {
    const titulaires = (code: string) =>
      ROLES.filter((r) => codesOf(r.code).includes(code))
        .map((r) => r.code)
        .sort();
    expect(titulaires('finance.integrity.read')).toEqual([RoleCode.FinAccountant, RoleCode.FinController, RoleCode.FinManager].sort());
    expect(titulaires('finance.integrity.run')).toEqual([RoleCode.FinController, RoleCode.FinManager].sort());
    // R1b-1 (D109) : les huit rôles Finance consultent le plan de comptes ; les administrateurs des comptes aussi, pour le compléter (D116).
    expect(titulaires('finance.accounts.read')).toEqual([...ROLES_FINANCE, RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin].sort());
    // R1e-1 (D118, D119) : les huit rôles consultent les codes de taxe, pas les administrateurs des comptes.
    expect(titulaires('finance.taxes.read')).toEqual([...ROLES_FINANCE].sort());
    expect(titulaires('finance.taxes.manage')).toEqual([RoleCode.FinManager]);
    // D130 : modèles d'écritures tenus par le RAF et le comptable.
    expect(titulaires('finance.templates.manage')).toEqual([RoleCode.FinAccountant, RoleCode.FinManager].sort());
    // R1b-2 : les huit rôles consultent les exercices ; seul le responsable financier ouvre le suivant.
    expect(titulaires('finance.fiscalyear.read')).toEqual([...ROLES_FINANCE].sort());
    expect(titulaires('finance.fiscalyear.open')).toEqual([RoleCode.FinManager]);
    expect(titulaires('finance.journal.read')).toEqual([...ROLES_FINANCE].sort());
    expect(titulaires('finance.entry.read')).toEqual([...ROLES_FINANCE].sort());
    expect(titulaires('finance.entry.create')).toEqual([RoleCode.FinAccountant, RoleCode.FinClerk, RoleCode.FinManager].sort());
    expect(titulaires('finance.entry.validate')).toEqual([RoleCode.FinAccountant, RoleCode.FinManager].sort());
    // R1d : éditions consultées par les huit rôles, exportées par le comptable, le responsable financier et le contrôleur.
    expect(titulaires('finance.report.read')).toEqual([...ROLES_FINANCE].sort());
    expect(titulaires('finance.report.export')).toEqual([RoleCode.FinAccountant, RoleCode.FinController, RoleCode.FinManager].sort());
    for (const role of [RoleCode.FinController, RoleCode.FinManager, RoleCode.FinAccountant]) {
      for (const g of resolveGrants(role).filter((x) => x.permission.startsWith('finance.integrity.'))) expect([role, g.scope]).toEqual([role, Scope.All]);
    }
  });
});

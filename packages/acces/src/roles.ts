import { PERMISSION_CODES, PERMISSIONS } from './permission-catalog';

/** Portée d'une permission : sur quels objets elle s'applique. */
export enum Scope {
  /** Objets dont l'acteur est propriétaire / affecté / participant. */
  Own = 'OWN',
  /** Objets de l'acteur et de ses subordonnés directs. */
  Team = 'TEAM',
  /** Tous les objets. */
  All = 'ALL',
}

export enum RoleCode {
  SuperAdmin = 'SUPER_ADMIN',
  Direction = 'DIRECTION',
  HeadOfSales = 'HEAD_OF_SALES',
  AccountManager = 'ACCOUNT_MANAGER',
  /** Responsable Investudy — ajouté (absent du prompt maître), confirmé le 2026-10-20 : gère programmes, sessions, salles. */
  TrainingManager = 'TRAINING_MANAGER',
  Trainer = 'TRAINER',
  Support = 'SUPPORT',
  Finance = 'FINANCE',
  Hr = 'HR',
  Tax = 'TAX',
  /** Manager d'équipe (D84, option C) : valide les absences et trace les présences de ses collaborateurs directs dans l'organigramme RH. */
  TeamManager = 'TEAM_MANAGER',
  /**
   * Administrateur des comptes (D93, CPT4-1) : compte d'administration SANS accès métier, attribuable seul. Remplace le
   * Super administrateur dans le service des comptes ; le Super administrateur reste pour l'ancienne API (CRM, LC-6).
   */
  AccountsAdmin = 'ACCOUNTS_ADMIN',
  /** Superviseur (D93, CPT4-4) : lecture seule des sessions, connexions, refus, état des services et journal des comptes. */
  Supervisor = 'SUPERVISOR',
  /**
   * Compte de secours (D93, CPT4-5, IW-7) : mêmes droits que l'administrateur des comptes ; chaque connexion déclenche une
   * alerte (bandeau, audit, e-mail). Créé seulement en ligne de commande, conservé sous enveloppe scellée.
   */
  EmergencyAdmin = 'EMERGENCY_ADMIN',
  // Plateforme Finance (D98, FR0-2 = B) : huit rôles par fonction, cumulables entre eux ; ils n'ouvrent que la Finance. Le rôle
  // `FINANCE` ci-dessus reste celui du CRM actuel jusqu'à la séparation du CRM.
  /** Consultation : états, suivi budgétaire et tableaux de bord, en lecture. */
  FinViewer = 'FIN_VIEWER',
  /** Demandeur : ses propres demandes d'achat et leurs réceptions. */
  FinRequester = 'FIN_REQUESTER',
  /** Approbateur : approuve ou refuse les demandes, dans ses seuils et pour son service. */
  FinApprover = 'FIN_APPROVER',
  /** Saisie : brouillons de pièces et de factures, justificatifs. */
  FinClerk = 'FIN_CLERK',
  /** Comptable : validation, contrepassation, lettrage, rapprochement, préparation des paiements, éditions. */
  FinAccountant = 'FIN_ACCOUNTANT',
  /** Responsable administratif et financier (RAF, D128) : le comptable, plus paramétrage (comptes, taxes, exercices), budgets, clôture, verrouillage, contrôle de la chaîne. */
  FinManager = 'FIN_MANAGER',
  /** Signataire : signe les paiements selon les seuils. */
  FinSignatory = 'FIN_SIGNATORY',
  /** Contrôle : lit tout, y compris le journal d'audit, exporte ; n'écrit jamais. */
  FinController = 'FIN_CONTROLLER',
}

/**
 * Un rôle métier : code, libellé, description et exigence de MFA (obligatoire pour tous depuis la décision du
 * 2026-10-20).
 */
export interface RoleDefinition {
  code: RoleCode;
  label: string;
  description: string;
  /** MFA exigé (SECURITY.md §2.3). Décision produit 2026-10-20 : obligatoire pour tous les rôles. */
  mfaRequired: boolean;
}

export const ROLES: readonly RoleDefinition[] = [
  {
    code: RoleCode.SuperAdmin,
    label: 'Super administrateur',
    description:
      'Accès complet au CRM : administration, métier, audit et tableaux de bord. Compte à haut risque : MFA obligatoire, toutes les actions auditées, ne peut pas modifier ses propres rôles.',
    mfaRequired: true,
  },
  { code: RoleCode.Direction, label: 'Direction', description: 'Supervision en lecture de tout le CRM, tableaux de bord stratégiques.', mfaRequired: true },
  { code: RoleCode.HeadOfSales, label: 'Responsable commercial', description: "Pilote l'équipe commerciale et le pipeline global.", mfaRequired: true },
  {
    code: RoleCode.AccountManager,
    label: 'Chargé de compte',
    description: 'Mène ses propres entreprises, offres, relances, rendez-vous et inscriptions.',
    mfaRequired: true,
  },
  {
    code: RoleCode.TrainingManager,
    label: 'Responsable Investudy',
    description: 'Gère programmes, sessions, salles, formateurs, apprenants, certifications.',
    mfaRequired: true,
  },
  { code: RoleCode.Trainer, label: 'Formateur', description: 'Anime ses sessions : présences, évaluations.', mfaRequired: true },
  { code: RoleCode.Support, label: 'Support', description: 'Consultation pour assister les utilisateurs et les clients.', mfaRequired: true },
  { code: RoleCode.Finance, label: 'Finance', description: "Accès CRM limité à la préparation de facturation (l'ERP couvrira le reste).", mfaRequired: true },
  {
    code: RoleCode.Hr,
    label: 'RH',
    description: "Gère l'annuaire du personnel (identité professionnelle) ; la paie et les données sensibles relèvent de l'ERP.",
    mfaRequired: true,
  },
  {
    code: RoleCode.TeamManager,
    label: "Manager d'équipe",
    description:
      "Accorde ou refuse les absences demandées par ses collaborateurs directs (organigramme RH) et trace leurs présences. S'ajoute au rôle métier de la personne.",
    mfaRequired: true,
  },
  {
    code: RoleCode.AccountsAdmin,
    label: 'Administrateur des comptes',
    description:
      "Administre les comptes, les rôles et les sessions dans l'application Administration, sans aucun accès métier. Rôle exclusif : il ne se cumule avec aucun autre. Tout changement des droits d'un administrateur attend l'accord d'un second administrateur.",
    mfaRequired: true,
  },
  {
    code: RoleCode.Supervisor,
    label: 'Superviseur',
    description:
      "Consulte, sans rien modifier, les sessions ouvertes, les connexions, les refus d'accès, l'état des services et le journal des comptes. Aucun accès métier. Rôle exclusif.",
    mfaRequired: true,
  },
  {
    code: RoleCode.EmergencyAdmin,
    label: 'Compte de secours',
    description:
      "Mêmes droits que l'administrateur des comptes, pour reprendre la main si plus aucun administrateur n'est disponible. Chaque connexion alerte tous les administrateurs et superviseurs. Rôle exclusif.",
    mfaRequired: true,
  },
  { code: RoleCode.Tax, label: 'Fiscalité', description: "Aucun accès métier CRM (l'ERP couvrira le périmètre fiscal).", mfaRequired: true },
  {
    code: RoleCode.FinViewer,
    label: 'Finance — Consultation',
    description: 'Lit les états, le suivi budgétaire et les tableaux de bord de la plateforme Finance, sans rien modifier.',
    mfaRequired: true,
  },
  {
    code: RoleCode.FinRequester,
    label: 'Finance — Demandeur',
    description: "Crée et suit ses propres demandes d'achat ; réceptionne ce qu'il a demandé.",
    mfaRequired: true,
  },
  {
    code: RoleCode.FinApprover,
    label: 'Finance — Approbateur',
    description: "Approuve ou refuse les demandes d'achat, dans ses seuils et pour son service ; jamais sa propre demande.",
    mfaRequired: true,
  },
  {
    code: RoleCode.FinClerk,
    label: 'Finance — Saisie',
    description: 'Saisit des brouillons de pièces et de factures et joint les justificatifs ; ne valide pas.',
    mfaRequired: true,
  },
  {
    code: RoleCode.FinAccountant,
    label: 'Finance — Comptable',
    description:
      "Valide et contrepasse les pièces, lettre, rapproche, prépare les paiements et produit les éditions ; jamais une pièce qu'il a lui-même saisie, sauf contrôle compensatoire.",
    mfaRequired: true,
  },
  {
    code: RoleCode.FinManager,
    label: 'Finance — Responsable administratif et financier (RAF)',
    description:
      'Tout ce que fait le comptable, plus le paramétrage (comptes du plan, codes de taxe, exercices), les budgets, la clôture des périodes, le verrouillage et le contrôle de la chaîne des pièces. Ne valide jamais sa propre pièce (D111, D128).',
    mfaRequired: true,
  },
  {
    code: RoleCode.FinSignatory,
    label: 'Finance — Signataire',
    description: 'Signe les paiements selon les seuils ; ne signe jamais deux fois le même paiement.',
    mfaRequired: true,
  },
  {
    code: RoleCode.FinController,
    label: 'Finance — Contrôle',
    description: "Lit tout, y compris le journal d'audit de la Finance, et exporte ; n'écrit jamais (contrôle interne, auditeur, expert-comptable).",
    mfaRequired: true,
  },
];

/**
 * Rôles de la plateforme Finance (D98) : des fonctions qui s'AJOUTENT au rôle métier d'une personne (le comptable est aussi
 * un employé qui demande ses congés dans la RH) ; seuls, ils n'ouvrent que la Finance.
 */
export const ROLES_FINANCE: ReadonlySet<RoleCode> = new Set([
  RoleCode.FinViewer,
  RoleCode.FinRequester,
  RoleCode.FinApprover,
  RoleCode.FinClerk,
  RoleCode.FinAccountant,
  RoleCode.FinManager,
  RoleCode.FinSignatory,
  RoleCode.FinController,
]);

/** Droit accordé à un rôle : permission exacte ou motif (`bd.*`) et portée (Propre, Équipe, Tous). */
export interface Grant {
  /** Code exact (`bd.company.read`) ou motif (`bd.company.*`, `bd.*`). */
  permission: string;
  scope: Scope;
}

/** Raccourci d'écriture d'un droit dans la matrice rôles → permissions. */
const g = (permission: string, scope: Scope): Grant => ({ permission, scope });

const { Own, Team, All } = Scope;

/** Création des comptes du plan par l'administrateur des comptes (D116) : entrer dans la Finance, lire le plan, créer un compte. */
const CREATION_DU_PLAN: readonly Grant[] = [g('finance.workspace.read', All), g('finance.accounts.read', All), g('finance.accounts.create', All)];

/** Habilitations sur les sociétés du groupe par l'administrateur des comptes (D124, ADR-0025), comme la création de compte (D116). */
const GESTION_DES_SOCIETES: readonly Grant[] = [g('finance.companies.manage', All)];

/** Matrice rôles → permissions. Les motifs sont résolus contre le catalogue. */
export const ROLE_GRANTS: Record<RoleCode, readonly Grant[]> = {
  [RoleCode.SuperAdmin]: [
    // Décision produit (2026-10-20) : accès complet. Garde-fous compensatoires : MFA, audit, pas d'auto-attribution de rôle.
    g('iam.*', All),
    g('audit.*', All),
    g('docs.*', All),
    g('bd.*', All),
    g('hr.*', All),
    g('training.*', All),
    g('reporting.*', All),
  ],
  [RoleCode.Direction]: [
    g('hr.employee.read', All),
    g('hr.directory.read', All),
    g('hr.leave.read', All),
    g('hr.contract.read', All),
    g('hr.journey.read', All),
    g('hr.presence.read', All),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('bd.company.read', All),
    g('bd.company.export', All),
    g('bd.contact.read', All),
    g('bd.offer.read', All),
    g('bd.receipt.read', All),
    g('bd.followup.read', All),
    g('bd.appointment.read', All),
    g('bd.visit.read', All),
    g('bd.opportunity.read', All),
    g('bd.opportunity.export', All),
    g('bd.approval.read', All),
    g('bd.ambassador.read', All),
    g('bd.facilitator.read', All),
    g('bd.commission.read', All),
    g('training.program.read', All),
    g('training.training.read', All),
    g('training.session.read', All),
    g('training.learner.read', All),
    g('training.enrollment.read', All),
    g('training.attendance.read', All),
    g('training.evaluation.read', All),
    g('training.certification.read', All),
    g('docs.document.read', All),
    g('docs.document.download', All),
    g('docs.document.export', All),
    g('audit.log.read', All),
    g('reporting.dashboard.direction', All),
    g('reporting.dashboard.head_of_sales', All),
    g('reporting.dashboard.training', All),
    g('reporting.kpi.read', All),
    g('reporting.report.read', All),
    g('reporting.report.export', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.HeadOfSales]: [
    g('hr.employee.read', Team),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('bd.company.read', Team),
    g('bd.company.create', Team),
    g('bd.company.update', Team),
    g('bd.company.archive', Team),
    g('bd.company.reassign', Team),
    g('bd.company.export', Team),
    g('bd.contact.*', Team),
    g('bd.offer.*', Team),
    g('bd.receipt.*', Team),
    g('bd.followup.*', Team),
    g('bd.appointment.*', Team),
    g('bd.visit.*', Team),
    g('bd.opportunity.read', All),
    g('bd.opportunity.create', Team),
    g('bd.opportunity.update', Team),
    g('bd.opportunity.advance', Team),
    g('bd.opportunity.close_lost', Team),
    g('bd.opportunity.close_won', Team),
    g('bd.opportunity.override', Team),
    g('bd.opportunity.export', Team),
    g('bd.approval.read', Team),
    g('bd.approval.create', Team),
    g('bd.approval.cancel', Team),
    g('bd.ambassador.read', All),
    g('bd.ambassador.create', Team),
    g('bd.ambassador.update', Team),
    g('bd.facilitator.read', Team),
    g('bd.facilitator.create', Team),
    g('bd.commission.read', Team),
    g('bd.commission.manage', Team),
    g('bd.commission.pay', Team),
    g('training.program.read', All),
    g('training.session.read', All),
    g('training.enrollment.read', Team),
    g('training.learner.read', Team),
    g('training.certification.read', Team),
    g('docs.document.read', Team),
    g('docs.document.create', Team),
    g('docs.document.download', Team),
    g('docs.document.delete', Team),
    g('reporting.dashboard.head_of_sales', All),
    g('reporting.dashboard.account_manager', Team),
    g('reporting.kpi.read', All),
    g('reporting.report.read', All),
    g('reporting.report.export', Team),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.AccountManager]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('bd.company.read', Own),
    g('bd.company.create', Own),
    g('bd.company.update', Own),
    g('bd.contact.read', Own),
    g('bd.contact.create', Own),
    g('bd.contact.update', Own),
    g('bd.offer.read', Own),
    g('bd.offer.create', Own),
    g('bd.offer.update', Own),
    g('bd.offer.withdraw', Own),
    g('bd.receipt.read', Own),
    g('bd.receipt.create', Own),
    g('bd.receipt.update', Own),
    g('bd.followup.read', Own),
    g('bd.followup.create', Own),
    g('bd.followup.update', Own),
    g('bd.followup.complete', Own),
    g('bd.appointment.read', Own),
    g('bd.appointment.create', Own),
    g('bd.appointment.update', Own),
    g('bd.appointment.cancel', Own),
    g('bd.visit.read', Own),
    g('bd.visit.create', Own),
    g('bd.visit.update', Own),
    g('bd.opportunity.read', Own),
    g('bd.opportunity.create', Own),
    g('bd.opportunity.update', Own),
    g('bd.opportunity.advance', Own),
    g('bd.opportunity.close_lost', Own),
    g('bd.approval.read', Own),
    g('bd.approval.create', Own),
    g('bd.ambassador.read', Own),
    g('bd.ambassador.create', Own),
    g('bd.facilitator.read', Own),
    g('bd.facilitator.create', Own),
    g('bd.commission.read', Own),
    g('bd.commission.pay', Own),
    g('training.program.read', All),
    g('training.session.read', All),
    g('training.learner.read', Own),
    g('training.learner.create', Own),
    g('training.learner.update', Own),
    g('training.enrollment.read', Own),
    g('training.enrollment.create', Own),
    g('docs.document.read', Own),
    g('docs.document.create', Own),
    g('docs.document.update', Own),
    g('docs.document.download', Own),
    g('reporting.dashboard.account_manager', Own),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.TrainingManager]: [
    g('hr.employee.read', Team),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('training.*', All),
    g('bd.company.read', All),
    g('bd.contact.read', All),
    g('bd.opportunity.read', All),
    g('bd.ambassador.read', All),
    g('docs.document.read', All),
    g('docs.document.create', All),
    g('docs.document.update', All),
    g('docs.document.download', All),
    g('docs.document.delete', All),
    g('docs.document.export', All),
    g('reporting.dashboard.training', All),
    g('reporting.kpi.read', All),
    g('reporting.report.read', All),
    g('reporting.report.export', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.Trainer]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('training.program.read', All),
    g('training.room.read', All),
    g('training.session.read', Own),
    g('training.learner.read', Own),
    // Présences et évaluations : jamais saisies ni lues par le formateur (externe, sans compte, S1/ADR-0016) ; retiré ici (S5.3a pour les
    // présences, S5.3b pour les évaluations — même hypothèse jamais retenue d'un compte formateur).
    g('training.certification.read', Own),
    g('docs.document.read', Own),
    g('docs.document.download', Own),
    g('reporting.dashboard.training', Own),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.Support]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('bd.company.read', All),
    g('bd.contact.read', All),
    g('training.session.read', All),
    g('training.learner.read', All),
    g('training.enrollment.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.Finance]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('bd.company.read', All),
    g('bd.approval.read', All),
    g('bd.approval.honor', All),
    g('bd.facilitator.read', All),
    g('bd.commission.read', All),
    g('bd.commission.release', All),
    g('training.enrollment.read', All),
    g('training.session.read', All),
    g('reporting.kpi.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.Hr]: [
    g('hr.employee.read', All),
    g('hr.employee.create', All),
    g('hr.employee.update', All),
    g('hr.employee.archive', All),
    g('hr.directory.read', All),
    g('hr.leave.read', All),
    g('hr.leave.create', All),
    g('hr.leave.approve', All),
    g('hr.leave.manage', All),
    g('hr.contract.read', All),
    g('hr.contract.manage', All),
    g('hr.journey.read', All),
    g('hr.journey.manage', All),
    g('hr.presence.read', All),
    g('hr.presence.declare', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // Manager d'équipe (D84) : en portée Équipe, le module RH lit l'ORGANIGRAMME RH (collaborateurs directs, MGR-4), pas la hiérarchie des comptes (D58).
  // Seul ce rôle ouvre la validation des absences d'autrui (MGR-2) ; la RH garde la portée Tous.
  [RoleCode.TeamManager]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.leave.create', Own),
    g('hr.leave.approve', Team),
    g('hr.presence.read', Team),
    g('hr.presence.declare', Team),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // D93 (CPT4-1) : l'administration des comptes et son journal, rien d'autre (IW-6 : compte d'administration sans accès métier).
  // D116 : seul accès métier de l'administrateur des comptes, la création des comptes du plan dans la Finance (entrée, lecture du plan,
  // création) ; ni écritures, ni éditions, ni dossier. Revient sur D93 (IW-6) pour ce seul point ; le rôle reste exclusif.
  [RoleCode.AccountsAdmin]: [g('iam.*', All), g('audit.*', All), ...CREATION_DU_PLAN, ...GESTION_DES_SOCIETES],
  // D93 (CPT4-4) : lecture seule. Sessions et connexions de tous (iam.session.read en portée Tous), journal et refus
  // (audit.log.read) ; ses propres sessions seulement pour la révocation. Ni export, ni écriture.
  [RoleCode.Supervisor]: [g('iam.session.read', All), g('iam.session.revoke', Own), g('audit.log.read', All)],
  // D93 (CPT4-5) : les droits de l'administrateur des comptes, rien de plus ; l'alerte à chaque connexion est dans le service des comptes.
  [RoleCode.EmergencyAdmin]: [g('iam.*', All), g('audit.*', All), ...CREATION_DU_PLAN, ...GESTION_DES_SOCIETES],
  [RoleCode.Tax]: [
    g('hr.employee.read', Own),
    g('hr.directory.read', All),
    g('hr.leave.read', Own),
    g('hr.contract.read', Own),
    g('hr.journey.read', Own),
    g('hr.presence.read', Own),
    g('hr.presence.declare', Own),
    g('hr.leave.create', Own),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // Finance (D98, D100) : droit d'entrée, puis les droits de chaque module, rôle par rôle. R1b-1 (D109, valeur par défaut à confirmer) :
  // les huit rôles consultent le plan de comptes, qui n'a rien de confidentiel.
  // R1e-1 (D118, valeur par défaut à confirmer, D119) : les huit rôles consultent les codes de taxe ; pas les administrateurs des comptes.
  [RoleCode.FinViewer]: [
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.FinRequester]: [
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.FinApprover]: [
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // R1c-1 (D111, valeur par défaut à confirmer) : l'agent de saisie et le comptable saisissent les brouillons.
  [RoleCode.FinClerk]: [
    g('finance.entry.create', All),
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // D103 (valeurs par défaut à confirmer) : le comptable lit la trace des contrôles d'intégrité ; le responsable comptable et le
  // contrôleur la lisent et lancent un contrôle.
  [RoleCode.FinAccountant]: [
    // D130 (décidé) : le comptable et le RAF tiennent les modèles d'écritures de la société.
    g('finance.templates.manage', All),
    g('finance.report.export', All),
    g('finance.entry.create', All),
    g('finance.entry.validate', All),
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('finance.integrity.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  // R1b-2 (valeur par défaut à confirmer) : seul le responsable financier ouvre l'exercice suivant.
  // R1c-2 (D111, valeur par défaut à confirmer) : le comptable et le responsable financier valident, jamais leur propre pièce.
  // R1d (valeur par défaut à confirmer) : les huit rôles consultent les éditions ; comptable, responsable financier et contrôleur les exportent.
  [RoleCode.FinManager]: [
    // R1e-3 (D118 option C, D121, valeur par défaut à confirmer, à soumettre au RCCI) : seul le responsable financier tient les codes de
    // taxe et règle la tolérance (D122).
    g('finance.taxes.manage', All),
    // D130 (décidé) : le RAF et le comptable tiennent les modèles d'écritures de la société.
    g('finance.templates.manage', All),
    // D128 (décidé) : le RAF saisit, contrepasse et corrige les pièces (sans jamais valider la sienne, D111) et crée les comptes du plan
    // (revient sur D116 ; l'administrateur des comptes le garde aussi).
    g('finance.entry.create', All),
    g('finance.accounts.create', All),
    g('finance.report.export', All),
    g('finance.entry.validate', All),
    g('finance.fiscalyear.open', All),
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('finance.integrity.read', All),
    g('finance.integrity.run', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.FinSignatory]: [
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
  [RoleCode.FinController]: [
    g('finance.report.export', All),
    g('finance.workspace.read', All),
    g('finance.accounts.read', All),
    g('finance.taxes.read', All),
    g('finance.fiscalyear.read', All),
    g('finance.journal.read', All),
    g('finance.entry.read', All),
    g('finance.report.read', All),
    g('finance.integrity.read', All),
    g('finance.integrity.run', All),
    g('iam.session.read', Own),
    g('iam.session.revoke', Own),
  ],
};

/** Droit élargi : un motif est remplacé par les permissions exactes du catalogue. */
export interface ResolvedGrant {
  permission: string;
  scope: Scope;
}

const SCOPE_RANK: Record<Scope, number> = { [Scope.Own]: 1, [Scope.Team]: 2, [Scope.All]: 3 };

/**
 * Élargit un motif (`iam.*`) en codes de permission du catalogue ; un code exact reste tel quel, un motif inconnu ne
 * donne rien.
 */
function expand(pattern: string): string[] {
  if (PERMISSION_CODES.has(pattern)) return [pattern];
  if (!pattern.endsWith('.*')) return [];
  const prefix = pattern.slice(0, -1); // garde le point final
  return PERMISSIONS.filter((p) => p.code.startsWith(prefix)).map((p) => p.code);
}

/** Développe les motifs en codes exacts ; en cas de doublon, la portée la plus large l'emporte. */
export function resolveGrants(role: RoleCode): ResolvedGrant[] {
  const byPermission = new Map<string, Scope>();
  for (const grant of ROLE_GRANTS[role]) {
    for (const code of expand(grant.permission)) {
      const current = byPermission.get(code);
      if (!current || SCOPE_RANK[grant.scope] > SCOPE_RANK[current]) {
        byPermission.set(code, grant.scope);
      }
    }
  }
  return [...byPermission].map(([permission, scope]) => ({ permission, scope })).sort((a, b) => a.permission.localeCompare(b.permission));
}

/** Motifs de la matrice qui ne correspondent à aucune permission du catalogue (faute de frappe). */
export function unknownPatterns(): string[] {
  const unknown: string[] = [];
  for (const [role, grants] of Object.entries(ROLE_GRANTS)) {
    for (const grant of grants) {
      if (expand(grant.permission).length === 0) unknown.push(`${role}: ${grant.permission}`);
    }
  }
  return unknown;
}

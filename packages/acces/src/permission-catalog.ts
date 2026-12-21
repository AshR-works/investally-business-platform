/**
 * Catalogue des permissions des plateformes (CRM, RH, Finance, Administration). Code = `module.ressource.action` (minuscules, snake_case).
 * Source de vérité : le seed et la documentation (docs/RBAC.md) en sont dérivés.
 * Aucune permission d'écriture ou de suppression n'existe sur le journal d'audit (append-only).
 */
export interface ResourceDefinition {
  module: string;
  resource: string;
  label: string;
  actions: readonly string[];
}

const CRUD = ['read', 'create', 'update'] as const;

export const RESOURCES: readonly ResourceDefinition[] = [
  // Identity & Access
  { module: 'iam', resource: 'user', label: 'Utilisateurs', actions: ['read', 'create', 'update', 'disable', 'assign_role', 'reset_mfa', 'reset_password'] },
  { module: 'iam', resource: 'role', label: 'Rôles et permissions', actions: ['read', 'manage'] },
  { module: 'iam', resource: 'session', label: 'Sessions', actions: ['read', 'revoke'] },
  { module: 'iam', resource: 'export', label: 'Exports d\u2019administration', actions: ['read'] },
  // Audit
  { module: 'audit', resource: 'log', label: "Journal d'audit", actions: ['read', 'export'] },
  // Documents
  { module: 'docs', resource: 'document', label: 'Documents', actions: ['read', 'create', 'update', 'delete', 'download', 'export'] },
  // Business Development
  { module: 'bd', resource: 'company', label: 'Entreprises', actions: [...CRUD, 'archive', 'reassign', 'export'] },
  { module: 'bd', resource: 'contact', label: 'Contacts', actions: [...CRUD, 'delete'] },
  { module: 'bd', resource: 'offer', label: 'Offres', actions: [...CRUD, 'withdraw'] },
  { module: 'bd', resource: 'receipt', label: 'Décharges', actions: [...CRUD] },
  { module: 'bd', resource: 'followup', label: 'Relances', actions: [...CRUD, 'complete'] },
  { module: 'bd', resource: 'appointment', label: 'Rendez-vous', actions: [...CRUD, 'cancel'] },
  { module: 'bd', resource: 'visit', label: 'Visites Investally', actions: [...CRUD] },
  { module: 'bd', resource: 'opportunity', label: 'Opportunités', actions: [...CRUD, 'advance', 'close_lost', 'close_won', 'override', 'export'] },
  { module: 'bd', resource: 'approval', label: 'Agréments', actions: ['read', 'create', 'cancel', 'honor'] },
  { module: 'bd', resource: 'ambassador', label: 'Ambassadeurs', actions: [...CRUD] },
  { module: 'bd', resource: 'facilitator', label: 'Facilitateurs', actions: ['read', 'create'] },
  { module: 'bd', resource: 'commission', label: 'Commissions des facilitateurs', actions: ['read', 'manage', 'release', 'pay'] },
  // Training / Investudy
  { module: 'training', resource: 'program', label: 'Programmes', actions: [...CRUD, 'archive'] },
  { module: 'training', resource: 'training', label: 'Formations', actions: [...CRUD] },
  { module: 'training', resource: 'session', label: 'Sessions', actions: [...CRUD, 'cancel', 'close', 'reopen'] },
  { module: 'training', resource: 'room', label: 'Salles', actions: ['read', 'manage'] },
  { module: 'training', resource: 'trainer', label: 'Formateurs', actions: ['read', 'manage'] },
  { module: 'training', resource: 'learner', label: 'Apprenants', actions: [...CRUD, 'delete'] },
  { module: 'training', resource: 'enrollment', label: 'Inscriptions', actions: [...CRUD, 'cancel'] },
  { module: 'training', resource: 'attendance', label: 'Présences', actions: ['read', 'record'] },
  // 'manage' (S5.3b) : seuils d'éligibilité à un certificat ou une attestation (D31, S5) ; paramétrables, jamais codés en dur.
  { module: 'training', resource: 'evaluation', label: 'Évaluations', actions: ['read', 'record', 'manage'] },
  { module: 'training', resource: 'certification', label: 'Certifications et attestations', actions: ['read', 'issue', 'revoke'] },
  // Ressources humaines (RH légère, ADR-0009) : identité professionnelle seulement
  { module: 'hr', resource: 'employee', label: 'Personnel', actions: ['read', 'create', 'update', 'archive'] },
  { module: 'hr', resource: 'directory', label: 'Annuaire du personnel', actions: ['read'] },
  { module: 'hr', resource: 'leave', label: 'Absences et congés', actions: ['read', 'create', 'approve', 'manage'] },
  { module: 'hr', resource: 'contract', label: 'Contrats du personnel', actions: ['read', 'manage'] },
  { module: 'hr', resource: 'journey', label: 'Parcours d’intégration et de départ', actions: ['read', 'manage'] },
  { module: 'hr', resource: 'presence', label: 'Présences déclaratives du personnel', actions: ['read', 'declare'] },
  // Finance (D98, D100) : un seul droit d'entrée tant que les modules comptables n'existent pas ; les droits fins arrivent avec
  // chaque module (R1a-2 et suivants), les actions incompatibles avec les réponses du RCCI (FR0-3).
  { module: 'finance', resource: 'workspace', label: 'Plateforme Finance', actions: ['read'] },
  // Contrôle d'intégrité de la chaîne des écritures validées (FIN-CPT-14, D221, D103) : lancer un contrôle, lire leur trace.
  { module: 'finance', resource: 'integrity', label: 'Contrôle d\u2019intégrité des écritures', actions: ['read', 'run'] },
  // Plan de comptes (R1b-1, D109) : consultation ; l'import passe par une commande du serveur, sans droit web.
  { module: 'finance', resource: 'accounts', label: 'Plan de comptes', actions: ['read', 'create'] },
  // Exercices et périodes (R1b-2) : consulter, ouvrir l'exercice suivant. Les clôtures attendent les réponses du RAF (D108).
  // R1e-1 (D118, D119) : codes de taxe et leurs taux datés, en lecture.
  // R1e-3 (D118 option C, D121) : tenue à l'écran par le responsable financier (créer un code, ajouter une version datée, désactiver
  // ou réactiver, régler la tolérance de la taxe, D122).
  { module: 'finance', resource: 'taxes', label: 'Codes de taxe', actions: ['read', 'manage'] },
  // D130 : modèles d'écritures de la société, tenus par le RAF et le comptable ; lus par ceux qui saisissent (`finance.entry.create`).
  { module: 'finance', resource: 'templates', label: 'Modèles d\u2019écritures', actions: ['manage'] },
  // G-a (D124, ADR-0025) : habilitations des personnes sur les sociétés du groupe, tenues par l'administrateur des comptes.
  { module: 'finance', resource: 'companies', label: 'Sociétés du groupe et habilitations', actions: ['manage'] },
  { module: 'finance', resource: 'fiscalyear', label: 'Exercices comptables', actions: ['read', 'open'] },
  // Journaux et écritures (R1c-1, D111) : consulter ; saisir, modifier et supprimer un brouillon. La validation arrive avec R1c-2 ;
  // les journaux sont créés par une commande du serveur, sans droit web.
  { module: 'finance', resource: 'journal', label: 'Journaux comptables', actions: ['read'] },
  { module: 'finance', resource: 'entry', label: 'Écritures comptables', actions: ['read', 'create', 'validate'] },
  // R1d (FIN-EDI) : balance, grand livre, journal ; l'export CSV est tracé.
  { module: 'finance', resource: 'report', label: 'Éditions comptables', actions: ['read', 'export'] },
  // Reporting
  {
    module: 'reporting',
    resource: 'dashboard',
    label: 'Tableaux de bord',
    actions: ['account_manager', 'head_of_sales', 'training', 'direction', 'security', 'admin'],
  },
  { module: 'reporting', resource: 'kpi', label: 'Indicateurs', actions: ['read'] },
  { module: 'reporting', resource: 'report', label: 'Rapports', actions: ['read', 'export'] },
];

/** Une permission du catalogue : code `module.ressource.action`, module, ressource, action et description. */
export interface PermissionDefinition {
  code: string;
  module: string;
  resource: string;
  action: string;
  description: string;
}

export const PERMISSIONS: readonly PermissionDefinition[] = RESOURCES.flatMap((r) =>
  r.actions.map((action) => ({
    code: `${r.module}.${r.resource}.${action}`,
    module: r.module,
    resource: r.resource,
    action,
    description: `${r.label} : ${action}`,
  })),
);

export const PERMISSION_CODES: ReadonlySet<string> = new Set(PERMISSIONS.map((p) => p.code));

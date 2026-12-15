/**
 * Jeu d'écritures de démonstration de la Finance (piles locales seulement). Données **entièrement fictives** : clients A à D, montants
 * ronds, aucun nom de personne ni de société réelle. Trois mois d'activité d'un cabinet de conseil (capital, loyer, honoraires, salaires,
 * télécoms, amortissement), quelques brouillons, une pièce contrepassée et, si le plan contient les comptes de société de bourse (D114),
 * des opérations sur les fonds des clients, du courtage et la redevance COSUMAF. TVA à 19,25 %.
 */

/** Une ligne : compte, débit, crédit (francs entiers). */
export type LigneDemo = readonly [compte: string, debit: number, credit: number];

export interface OperationDemo {
  /** Mois relatif : 0 = deux mois avant le mois courant, 2 = le mois courant (jamais après aujourd'hui). */
  mois: 0 | 1 | 2;
  jour: number;
  journal: 'AC' | 'VE' | 'BQ1' | 'CA' | 'OD';
  libelle: string;
  reference?: string;
  lignes: readonly LigneDemo[];
  /** Laissée en brouillon (à valider par un comptable). */
  brouillon?: boolean;
  /** Validée puis contrepassée par le comptable ; la contrepassation est validée par le responsable financier. */
  contrepasser?: boolean;
  /** Opération propre à une société de bourse : jouée seulement si le plan en contient les comptes. */
  societeDeBourse?: boolean;
}

const salaires = (mois: 0 | 1): OperationDemo[] => [
  {
    mois,
    jour: 28,
    journal: 'OD',
    libelle: 'Salaires et charges sociales du mois',
    lignes: [
      ['661000', 3_200_000, 0],
      ['664000', 520_000, 0],
      ['421000', 0, 3_200_000],
      ['431000', 0, 520_000],
    ],
  },
  {
    mois,
    jour: 30,
    journal: 'BQ1',
    libelle: 'Virement des salaires du mois',
    lignes: [
      ['421000', 3_200_000, 0],
      ['521000', 0, 3_200_000],
    ],
  },
];

export const OPERATIONS_DEMO: readonly OperationDemo[] = [
  // Premier mois : constitution et premières opérations
  {
    mois: 0,
    jour: 2,
    journal: 'BQ1',
    libelle: 'Apport en capital à la constitution',
    lignes: [
      ['521000', 30_000_000, 0],
      ['101000', 0, 30_000_000],
    ],
  },
  {
    mois: 0,
    jour: 3,
    journal: 'BQ1',
    libelle: 'Retrait d’espèces pour la caisse',
    lignes: [
      ['571000', 500_000, 0],
      ['521000', 0, 500_000],
    ],
  },
  {
    mois: 0,
    jour: 5,
    journal: 'AC',
    libelle: 'Loyer du mois — bailleur des bureaux',
    reference: 'LOY-01',
    lignes: [
      ['622000', 800_000, 0],
      ['445200', 154_000, 0],
      ['401000', 0, 954_000],
    ],
  },
  {
    mois: 0,
    jour: 10,
    journal: 'BQ1',
    libelle: 'Règlement du loyer au bailleur',
    lignes: [
      ['401000', 954_000, 0],
      ['521000', 0, 954_000],
    ],
  },
  {
    mois: 0,
    jour: 12,
    journal: 'VE',
    libelle: 'Honoraires de conseil — client A',
    reference: 'FA-001',
    lignes: [
      ['411000', 2_385_000, 0],
      ['706000', 0, 2_000_000],
      ['443100', 0, 385_000],
    ],
  },
  {
    mois: 0,
    jour: 15,
    journal: 'AC',
    libelle: 'Achat d’un ordinateur portable',
    reference: 'INF-01',
    lignes: [
      ['244000', 650_000, 0],
      ['445100', 125_125, 0],
      ['401000', 0, 775_125],
    ],
  },
  {
    mois: 0,
    jour: 18,
    journal: 'CA',
    libelle: 'Taxi pour un rendez-vous client',
    lignes: [
      ['614000', 15_000, 0],
      ['571000', 0, 15_000],
    ],
  },
  {
    mois: 0,
    jour: 20,
    journal: 'OD',
    libelle: 'Dépôt de fonds d’un client sur le compte cantonné',
    lignes: [
      ['512200', 5_000_000, 0],
      ['472100', 0, 5_000_000],
    ],
    societeDeBourse: true,
  },
  ...salaires(0),
  // Deuxième mois
  {
    mois: 1,
    jour: 4,
    journal: 'BQ1',
    libelle: 'Encaissement des honoraires du client A',
    lignes: [
      ['521000', 2_385_000, 0],
      ['411000', 0, 2_385_000],
    ],
  },
  {
    mois: 1,
    jour: 6,
    journal: 'AC',
    libelle: 'Facture de téléphone et d’internet',
    reference: 'TEL-01',
    lignes: [
      ['628000', 120_000, 0],
      ['445200', 23_100, 0],
      ['401000', 0, 143_100],
    ],
  },
  {
    mois: 1,
    jour: 8,
    journal: 'BQ1',
    libelle: 'Frais de tenue de compte',
    lignes: [
      ['631000', 25_000, 0],
      ['521000', 0, 25_000],
    ],
  },
  {
    mois: 1,
    jour: 8,
    journal: 'BQ1',
    libelle: 'Frais de tenue de compte (saisis deux fois)',
    lignes: [
      ['631000', 25_000, 0],
      ['521000', 0, 25_000],
    ],
    contrepasser: true,
  },
  {
    mois: 1,
    jour: 14,
    journal: 'VE',
    libelle: 'Honoraires d’accompagnement — client B',
    reference: 'FA-002',
    lignes: [
      ['411000', 4_770_000, 0],
      ['706000', 0, 4_000_000],
      ['443100', 0, 770_000],
    ],
  },
  {
    mois: 1,
    jour: 16,
    journal: 'VE',
    libelle: 'Courtage sur un ordre d’achat d’actions — client D',
    reference: 'CRT-001',
    lignes: [
      ['411100', 238_500, 0],
      ['706100', 0, 200_000],
      ['443100', 0, 38_500],
    ],
    societeDeBourse: true,
  },
  {
    mois: 1,
    jour: 20,
    journal: 'CA',
    libelle: 'Fournitures de bureau payées en espèces',
    lignes: [
      ['605000', 42_000, 0],
      ['571000', 0, 42_000],
    ],
  },
  {
    mois: 1,
    jour: 25,
    journal: 'OD',
    libelle: 'Redevance annuelle de la COSUMAF',
    lignes: [
      ['647100', 1_000_000, 0],
      ['447100', 0, 1_000_000],
    ],
    societeDeBourse: true,
  },
  ...salaires(1),
  {
    mois: 1,
    jour: 30,
    journal: 'OD',
    libelle: 'Dotation aux amortissements du mois',
    lignes: [
      ['682000', 18_000, 0],
      ['284000', 0, 18_000],
    ],
  },
  // Mois courant : quelques pièces validées, puis des brouillons à valider
  {
    mois: 2,
    jour: 3,
    journal: 'BQ1',
    libelle: 'Paiement de la facture de téléphone',
    lignes: [
      ['401000', 143_100, 0],
      ['521000', 0, 143_100],
    ],
  },
  {
    mois: 2,
    jour: 5,
    journal: 'BQ1',
    libelle: 'Encaissement partiel du client B',
    lignes: [
      ['521000', 2_000_000, 0],
      ['411000', 0, 2_000_000],
    ],
  },
  {
    mois: 2,
    jour: 7,
    journal: 'OD',
    libelle: 'Restitution de fonds à un client',
    lignes: [
      ['472100', 1_500_000, 0],
      ['512200', 0, 1_500_000],
    ],
    societeDeBourse: true,
  },
  {
    mois: 2,
    jour: 9,
    journal: 'AC',
    libelle: 'Assurance multirisque des bureaux',
    reference: 'ASS-01',
    lignes: [
      ['625000', 300_000, 0],
      ['401000', 0, 300_000],
    ],
    brouillon: true,
  },
  {
    mois: 2,
    jour: 10,
    journal: 'BQ1',
    libelle: 'Abonnement à une revue financière (montants à corriger)',
    lignes: [
      ['626000', 60_000, 0],
      ['521000', 0, 50_000],
    ],
    brouillon: true,
  },
  {
    mois: 2,
    jour: 11,
    journal: 'VE',
    libelle: 'Honoraires de conseil — client C',
    reference: 'FA-003',
    lignes: [
      ['411000', 1_192_500, 0],
      ['706000', 0, 1_000_000],
      ['443100', 0, 192_500],
    ],
    brouillon: true,
  },
];

export interface PieceDemoPlanifiee {
  operation: OperationDemo;
  datePiece: string;
}

export interface PlanPiecesDemo {
  pieces: PieceDemoPlanifiee[];
  /** Comptes absents du plan pour les opérations courantes : rien n'est créé. */
  comptesManquants: string[];
  /** Les opérations de société de bourse sont écartées, faute de leurs comptes. */
  societeDeBourseEcartee: boolean;
}

const deuxChiffres = (n: number): string => String(n).padStart(2, '0');

/** Date d'une opération : son mois relatif au mois d'aujourd'hui, dans la même année, jamais après aujourd'hui. */
export function dateDemo(op: Pick<OperationDemo, 'mois' | 'jour'>, aujourdhui: string): string {
  const [annee, moisCourant, jourCourant] = aujourdhui.split('-').map(Number) as [number, number, number];
  const mois = Math.max(1, moisCourant - 2 + op.mois);
  const dernierJour = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  let jour = Math.min(op.jour, dernierJour);
  if (mois === moisCourant) jour = Math.min(jour, jourCourant);
  return `${annee}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
}

/** Pièces à créer, dans l'ordre des dates (les numéros suivent l'ordre de validation). */
export function planifierPiecesDemo(comptes: ReadonlySet<string>, aujourdhui: string, operations: readonly OperationDemo[] = OPERATIONS_DEMO): PlanPiecesDemo {
  const besoins = (ops: readonly OperationDemo[]) => [...new Set(ops.flatMap((o) => o.lignes.map(([c]) => c)))].filter((c) => !comptes.has(c)).sort();
  const courantes = operations.filter((o) => !o.societeDeBourse);
  const comptesManquants = besoins(courantes);
  if (comptesManquants.length) return { pieces: [], comptesManquants, societeDeBourseEcartee: false };
  const societeDeBourseEcartee = besoins(operations.filter((o) => o.societeDeBourse)).length > 0;
  const retenues = societeDeBourseEcartee ? courantes : [...operations];
  const pieces = retenues
    .map((operation, rang) => ({ operation, datePiece: dateDemo(operation, aujourdhui), rang }))
    .sort((a, b) => a.datePiece.localeCompare(b.datePiece) || a.rang - b.rang)
    .map(({ operation, datePiece }) => ({ operation, datePiece }));
  return { pieces, comptesManquants: [], societeDeBourseEcartee };
}

export interface BilanPiecesDemo {
  dejaPresentes: number;
  validees: number;
  brouillons: number;
  contrepassees: number;
  comptesManquants: string[];
  societeDeBourseEcartee: boolean;
}

export function lignesDuBilanPieces(b: BilanPiecesDemo): string[] {
  if (b.dejaPresentes) return [`Écritures de démonstration : le dossier a déjà ${b.dejaPresentes} pièce(s), rien n’est ajouté.`];
  if (b.comptesManquants.length)
    return [`⚠ Écritures de démonstration non créées : comptes absents du plan (${b.comptesManquants.join(', ')}). Importez d’abord le plan.`];
  const l = [
    `Écritures de démonstration : ${b.validees} pièce(s) validée(s), ${b.brouillons} brouillon(s), ${b.contrepassees} contrepassation(s) (données fictives).`,
  ];
  if (b.societeDeBourseEcartee) l.push('ℹ Opérations de société de bourse écartées : le plan ne contient pas leurs comptes (plan enrichi, D114).');
  return l;
}

/**
 * Paramétrage de démonstration des journaux (R1c-1, D111) : comptes ajoutés au plan reçu et journaux du dossier. Valeurs par défaut
 * à confirmer par le RAF ; le journal de mobile money (MM) attend les opérateurs (pièce P5), celui des à-nouveaux (AN) la clôture (V2).
 */

/** Comptes que D111 ajoute au plan reçu (absents de celui-ci). Un compte déjà présent n'est jamais modifié. */
export const COMPTES_D111 = [
  { numero: '571000', libelle: 'Caisse' },
  { numero: '552000', libelle: 'Monnaie électronique — mobile money' },
  { numero: '443300', libelle: 'État — TVA facturée sur travaux' },
  { numero: '445400', libelle: 'État — TVA récupérable sur services extérieurs' },
  { numero: '447200', libelle: 'État — Impôt sur le revenu retenu à la source (AIR)' },
  { numero: '447800', libelle: 'État — Autres impôts retenus à la source' },
] as const;

export interface JournalDemo {
  code: string;
  libelle: string;
  type: 'ACHATS' | 'VENTES' | 'BANQUE' | 'CAISSE' | 'OD';
  contrepartie: string | null;
}

/** Journaux de D111. BQ1 : un journal par compte bancaire, ici le seul compte du plan (521000). */
export const JOURNAUX_D111: readonly JournalDemo[] = [
  { code: 'AC', libelle: 'Achats', type: 'ACHATS', contrepartie: null },
  { code: 'VE', libelle: 'Ventes', type: 'VENTES', contrepartie: null },
  { code: 'BQ1', libelle: 'Banque — compte principal', type: 'BANQUE', contrepartie: '521000' },
  { code: 'CA', libelle: 'Caisse', type: 'CAISSE', contrepartie: '571000' },
  { code: 'OD', libelle: 'Opérations diverses', type: 'OD', contrepartie: null },
];

export interface BilanJournaux {
  comptesCrees: string[];
  journauxCrees: string[];
  journauxPresents: string[];
  /** Journaux non créés faute de leur compte de contrepartie (plan absent). */
  journauxSansContrepartie: string[];
}

/** Ce qu'il reste à créer, d'après les comptes et journaux déjà présents dans le dossier. Pur et idempotent. */
export function planifierJournaux(comptesPresents: ReadonlySet<string>, journauxPresents: ReadonlySet<string>) {
  const comptes = COMPTES_D111.filter((c) => !comptesPresents.has(c.numero));
  const disponibles = new Set([...comptesPresents, ...comptes.map((c) => c.numero)]);
  const journaux = JOURNAUX_D111.filter((j) => !journauxPresents.has(j.code));
  return {
    comptes,
    journaux: journaux.filter((j) => !j.contrepartie || disponibles.has(j.contrepartie)),
    sansContrepartie: journaux.filter((j) => j.contrepartie && !disponibles.has(j.contrepartie)).map((j) => j.code),
  };
}

export function lignesDuBilanJournaux(b: BilanJournaux): string[] {
  const l = [
    `Journaux de démonstration (D111) : ${b.journauxCrees.length ? `créés ${b.journauxCrees.join(', ')}` : 'aucun à créer'}` +
      `${b.journauxPresents.length ? ` ; déjà présents ${b.journauxPresents.join(', ')}` : ''}` +
      `${b.comptesCrees.length ? ` ; comptes ajoutés ${b.comptesCrees.join(', ')}` : ''}.`,
  ];
  if (b.journauxSansContrepartie.length)
    l.push(`⚠ Non créés, faute de leur compte de contrepartie dans le plan : ${b.journauxSansContrepartie.join(', ')} (importez d'abord le plan).`);
  return l;
}

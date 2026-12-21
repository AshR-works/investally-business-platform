import { solde } from '../domain/editions';
import type { Balance, CompteGrandLivre, Journal, Montants } from '../domain/editions';

/**
 * Tableau neutre d'une édition (R1d-2, D112) : une seule source pour le CSV, le PDF et le classeur Excel, qui ne peuvent donc pas
 * diverger. `cumul` marque les colonnes reportées de page en page dans le PDF (format D111) ; seules les lignes `cumulee` y comptent.
 */
export type Cellule = string | number | null;

export interface Colonne {
  libelle: string;
  /** Montant : aligné à droite, nombre typé dans Excel. */
  montant?: boolean;
  /** Additionné dans le report de page du PDF. */
  cumul?: boolean;
  /** Date `AAAA-MM-JJ` : affichée JJ/MM/AAAA, date typée dans Excel. */
  date?: boolean;
  /** Largeur relative (PDF et Excel). */
  largeur: number;
}

export type GenreLigne = 'detail' | 'report' | 'total' | 'titre';

export interface LigneTableau {
  genre: GenreLigne;
  cellules: Cellule[];
  /** Ligne comptée dans le report de page (mouvements de la période). */
  cumulee?: boolean;
}

export interface Tableau {
  colonnes: Colonne[];
  lignes: LigneTableau[];
}

const ligne = (genre: GenreLigne, cellules: Cellule[], cumulee = false): LigneTableau => ({ genre, cellules, ...(cumulee ? { cumulee } : {}) });

export function tableauBalance(b: Balance): Tableau {
  const t = b.totaux;
  const m = (libelle: string): Colonne => ({ libelle, montant: true, cumul: true, largeur: 11 });
  return {
    colonnes: [
      { libelle: 'Compte', largeur: 8 },
      { libelle: 'Intitulé', largeur: 26 },
      m('Antérieur débit'),
      m('Antérieur crédit'),
      m('Période débit'),
      m('Période crédit'),
      m('Solde débiteur'),
      m('Solde créditeur'),
    ],
    lignes: [
      // Un sous-total (R1g, D133) s'imprime comme un total et ne compte pas dans le report de page ; un regroupement, comme un compte.
      ...b.lignes.map((l) =>
        ligne(
          l.genre === 'sous-total' ? 'total' : 'detail',
          [l.numero, l.libelle, l.anterieur.debit, l.anterieur.credit, l.periode.debit, l.periode.credit, l.soldeDebiteur, l.soldeCrediteur],
          l.genre !== 'sous-total',
        ),
      ),
      ligne('total', ['', 'Total général', t.anterieur.debit, t.anterieur.credit, t.periode.debit, t.periode.credit, t.soldesDebiteurs, t.soldesCrediteurs]),
      ligne('total', ['', 'Solde net (débiteur si positif)', null, null, null, null, t.soldeNet, null]),
    ],
  };
}

/** Total d'une racine du grand livre (R1g, D133), en dernière ligne. */
export interface RacineGrandLivre {
  racine: string;
  intitule: string | null;
  totalPeriode: Montants;
  soldeFinal: { debiteur: number; crediteur: number };
}

export function tableauGrandLivre(comptes: readonly CompteGrandLivre[], du: string, racine?: RacineGrandLivre): Tableau {
  const m = (libelle: string, cumul: boolean): Colonne => ({ libelle, montant: true, cumul, largeur: 10 });
  const t: Tableau = {
    colonnes: [
      { libelle: 'Compte', largeur: 7 },
      { libelle: 'Intitulé du compte', largeur: 14 },
      { libelle: 'Date', date: true, largeur: 8 },
      { libelle: 'Journal', largeur: 5 },
      { libelle: 'Pièce', largeur: 12 },
      { libelle: 'Libellé', largeur: 20 },
      m('Débit', true),
      m('Crédit', true),
      m('Solde débiteur', false),
      m('Solde créditeur', false),
    ],
    lignes: comptes.flatMap((c) => {
      const report = solde(c.report);
      return [
        ligne('report', [
          c.numero,
          c.libelle,
          du,
          '',
          '',
          'Report des mouvements antérieurs',
          c.report.debit,
          c.report.credit,
          report.debiteur,
          report.crediteur,
        ]),
        ...c.lignes.map((l) =>
          ligne(
            'detail',
            [c.numero, c.libelle, l.datePiece, l.journal, l.numeroPiece, l.libelle, l.debit, l.credit, Math.max(l.solde, 0), Math.max(-l.solde, 0)],
            true,
          ),
        ),
        ligne('total', [
          c.numero,
          c.libelle,
          '',
          '',
          '',
          'Total de la période',
          c.totalPeriode.debit,
          c.totalPeriode.credit,
          c.soldeFinal.debiteur,
          c.soldeFinal.crediteur,
        ]),
      ];
    }),
  };
  if (racine)
    t.lignes.push(
      ligne('total', [
        racine.racine,
        racine.intitule ?? '',
        '',
        '',
        '',
        `Total de la racine ${racine.racine}`,
        racine.totalPeriode.debit,
        racine.totalPeriode.credit,
        racine.soldeFinal.debiteur,
        racine.soldeFinal.crediteur,
      ]),
    );
  return t;
}

export function tableauJournal(j: Journal): Tableau {
  const m = (libelle: string): Colonne => ({ libelle, montant: true, cumul: true, largeur: 11 });
  return {
    colonnes: [
      { libelle: 'Journal', largeur: 5 },
      { libelle: 'Pièce', largeur: 12 },
      { libelle: 'Date', date: true, largeur: 8 },
      { libelle: 'Libellé de la pièce', largeur: 17 },
      { libelle: 'Compte', largeur: 7 },
      { libelle: 'Intitulé du compte', largeur: 14 },
      { libelle: 'Libellé de la ligne', largeur: 15 },
      m('Débit'),
      m('Crédit'),
    ],
    lignes: [
      ...j.pieces.flatMap((p) =>
        p.lignes.map((l) =>
          ligne('detail', [p.journal, p.numero, p.datePiece, p.libelle, l.compteNumero, l.compteLibelle, l.libelle ?? '', l.debit, l.credit], true),
        ),
      ),
      ligne('total', ['', '', '', 'Total général', '', '', '', j.total.debit, j.total.credit]),
    ],
  };
}

/** Montant lisible hors navigateur : espaces insécables entre milliers, virgule décimale seulement si nécessaire ; vide pour zéro si demandé. */
export function montantTexte(n: number | null, videSiZero = false): string {
  if (n === null || (videSiZero && n === 0)) return '';
  const [entier, decimales] = Math.abs(n).toFixed(2).split('.');
  const groupe = entier.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${n < 0 ? '-' : ''}${groupe}${decimales === '00' ? '' : `,${decimales}`}`;
}

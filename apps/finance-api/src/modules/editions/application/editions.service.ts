import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, toCsv } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { balance, controlerPeriode, grandLivre, journal, solde } from '../domain/editions';
import type { Balance, CompteGrandLivre, Journal, Montants } from '../domain/editions';
import { EDITIONS, EditionsRepository, PeriodeEdition } from './ports';

/** Au-delà, l'édition demande une période ou une plage de comptes plus étroite (pas de pagination en R1d). */
export const LIGNES_MAX = 20_000;

export interface FiltreEdition extends PeriodeEdition {
  classe?: string;
  journalId?: string;
  compteDe?: string;
  compteA?: string;
}

export type NomEdition = 'balance' | 'grand-livre' | 'journal';

export interface FichierCsv {
  nom: string;
  contenu: string;
}

/**
 * Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre et journal d'une période d'un exercice, sur les
 * pièces validées. L'export CSV est tracé dans le journal d'audit (qui, quelle édition, quelle période).
 */
@Injectable()
export class EditionsService {
  constructor(
    @Inject(EDITIONS) private readonly repo: EditionsRepository,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  private async periode(dossierId: string, f: FiltreEdition): Promise<void> {
    if (!(await this.repo.dossierExiste(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    const exercice = await this.repo.exercice(dossierId, f.exerciceId);
    if (!exercice) throw new DomainError('NOT_FOUND', 'Exercice introuvable');
    const erreurs = controlerPeriode(exercice, f.du, f.au);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
  }

  private plafond(n: number): void {
    if (n > LIGNES_MAX)
      throw new DomainError('VALIDATION', `Plus de ${LIGNES_MAX.toLocaleString('fr-FR')} lignes : restreignez la période, le journal ou les comptes.`);
  }

  async balance(dossierId: string, f: FiltreEdition): Promise<Balance> {
    await this.periode(dossierId, f);
    return balance(await this.repo.soldesParCompte(dossierId, f, f.classe));
  }

  async grandLivre(dossierId: string, f: FiltreEdition): Promise<{ comptes: CompteGrandLivre[]; totalPeriode: Montants }> {
    await this.periode(dossierId, f);
    const mouvements = await this.repo.mouvements(dossierId, f, { de: f.compteDe, a: f.compteA }, LIGNES_MAX);
    this.plafond(mouvements.length);
    return grandLivre(mouvements, f.du);
  }

  async journal(dossierId: string, f: FiltreEdition): Promise<Journal> {
    await this.periode(dossierId, f);
    const pieces = await this.repo.pieces(dossierId, f, f.journalId, LIGNES_MAX);
    this.plafond(pieces.reduce((n, p) => n + p.lignes.length, 0));
    return journal(pieces);
  }

  /** L'édition en CSV pour tableur français, et une ligne d'audit « export ». */
  async exporter(dossierId: string, edition: NomEdition, f: FiltreEdition, acteur: ActorContext): Promise<FichierCsv> {
    let contenu: string;
    let lignes: number;
    if (edition === 'balance') {
      const b = await this.balance(dossierId, f);
      contenu = csvBalance(b);
      lignes = b.lignes.length;
    } else if (edition === 'grand-livre') {
      const g = await this.grandLivre(dossierId, f);
      contenu = csvGrandLivre(g.comptes, f.du);
      lignes = g.comptes.reduce((n, c) => n + c.lignes.length, 0);
    } else {
      const j = await this.journal(dossierId, f);
      contenu = csvJournal(j);
      lignes = j.pieces.length;
    }
    await this.audit.record({
      actor: acteur,
      module: 'finance',
      entityType: 'Edition',
      entityId: dossierId,
      action: AuditAction.Export,
      newValue: { edition, format: 'CSV', exerciceId: f.exerciceId, du: f.du, au: f.au, ...filtres(f), lignes },
    });
    return { nom: `finance-${edition}-${f.du}-au-${f.au}.csv`, contenu };
  }
}

const filtres = (f: FiltreEdition) =>
  Object.fromEntries(Object.entries({ classe: f.classe, journalId: f.journalId, compteDe: f.compteDe, compteA: f.compteA }).filter(([, v]) => v));

export function csvBalance(b: Balance): string {
  const t = b.totaux;
  return toCsv(
    ['Compte', 'Intitulé', 'Antérieur débit', 'Antérieur crédit', 'Période débit', 'Période crédit', 'Solde débiteur', 'Solde créditeur'],
    [
      ...b.lignes.map((l) => [
        l.numero,
        l.libelle,
        l.anterieur.debit,
        l.anterieur.credit,
        l.periode.debit,
        l.periode.credit,
        l.soldeDebiteur,
        l.soldeCrediteur,
      ]),
      ['', 'Total général', t.anterieur.debit, t.anterieur.credit, t.periode.debit, t.periode.credit, t.soldesDebiteurs, t.soldesCrediteurs],
      ['', 'Solde net (débiteur si positif)', null, null, null, null, t.soldeNet, null],
    ],
  );
}

export function csvGrandLivre(comptes: readonly CompteGrandLivre[], du: string): string {
  const lignes = comptes.flatMap((c) => {
    const report = solde(c.report);
    return [
      [c.numero, c.libelle, du, '', '', 'Report des mouvements antérieurs', c.report.debit, c.report.credit, report.debiteur, report.crediteur],
      ...c.lignes.map((l) => [
        c.numero,
        c.libelle,
        l.datePiece,
        l.journal,
        l.numeroPiece,
        l.libelle,
        l.debit,
        l.credit,
        Math.max(l.solde, 0),
        Math.max(-l.solde, 0),
      ]),
      [c.numero, c.libelle, '', '', '', 'Total de la période', c.totalPeriode.debit, c.totalPeriode.credit, c.soldeFinal.debiteur, c.soldeFinal.crediteur],
    ];
  });
  return toCsv(['Compte', 'Intitulé du compte', 'Date', 'Journal', 'Pièce', 'Libellé', 'Débit', 'Crédit', 'Solde débiteur', 'Solde créditeur'], lignes);
}

export function csvJournal(j: Journal): string {
  const lignes = j.pieces.flatMap((p) =>
    p.lignes.map((l) => [p.journal, p.numero, p.datePiece, p.libelle, l.compteNumero, l.compteLibelle, l.libelle ?? '', l.debit, l.credit]),
  );
  lignes.push(['', '', '', 'Total général', '', '', '', j.total.debit, j.total.credit]);
  return toCsv(['Journal', 'Pièce', 'Date', 'Libellé de la pièce', 'Compte', 'Intitulé du compte', 'Libellé de la ligne', 'Débit', 'Crédit'], lignes);
}

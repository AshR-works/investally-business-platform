import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, toCsv } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { balance, controlerPeriode, grandLivre, journal } from '../domain/editions';
import type { Balance, CompteGrandLivre, Journal, Montants } from '../domain/editions';
import {
  DocumentEdition,
  DossierEdition,
  EDITIONS,
  EditionsRepository,
  GENERATEUR_DOCUMENT,
  GenerateurDocument,
  HORLOGE_EDITIONS,
  PeriodeEdition,
} from './ports';
import { Tableau, tableauBalance, tableauGrandLivre, tableauJournal } from './tableaux';

/** Au-delà, l'édition demande une période ou une plage de comptes plus étroite (pas de pagination en R1d). */
export const LIGNES_MAX = 20_000;

export interface FiltreEdition extends PeriodeEdition {
  classe?: string;
  journalId?: string;
  compteDe?: string;
  compteA?: string;
}

export type NomEdition = 'balance' | 'grand-livre' | 'journal';

export type FormatExport = 'csv' | 'pdf' | 'xlsx';
export const FORMATS_EXPORT: readonly FormatExport[] = ['csv', 'pdf', 'xlsx'];

export const TYPES_MIME: Record<FormatExport, string> = {
  csv: 'text/csv; charset=utf-8',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const TITRES: Record<NomEdition, string> = { balance: 'Balance générale', 'grand-livre': 'Grand livre', journal: 'Journal' };

export interface FichierEdition {
  nom: string;
  type: string;
  contenu: string | Buffer;
}

/**
 * Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre et journal d'une période d'un exercice, sur les
 * pièces validées. Exports CSV, PDF et Excel (R1d-2, D112) tirés du même tableau, chacun tracé dans le journal d'audit.
 */
@Injectable()
export class EditionsService {
  constructor(
    @Inject(EDITIONS) private readonly repo: EditionsRepository,
    @Inject(GENERATEUR_DOCUMENT) private readonly generateur: GenerateurDocument,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
    @Inject(HORLOGE_EDITIONS) private readonly maintenant: () => Date,
  ) {}

  private async periode(dossierId: string, f: FiltreEdition): Promise<DossierEdition> {
    const dossier = await this.repo.dossier(dossierId);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    const exercice = await this.repo.exercice(dossierId, f.exerciceId);
    if (!exercice) throw new DomainError('NOT_FOUND', 'Exercice introuvable');
    const erreurs = controlerPeriode(exercice, f.du, f.au);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
    return dossier;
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

  /** L'édition au format demandé (CSV pour tableur français, PDF avec report de page, classeur Excel), et une ligne d'audit « export ». */
  async exporter(dossierId: string, edition: NomEdition, format: FormatExport, f: FiltreEdition, acteur: ActorContext): Promise<FichierEdition> {
    const dossier = await this.periode(dossierId, f);
    let tableau: Tableau;
    let lignes: number;
    const precisions: string[] = [];
    if (edition === 'balance') {
      const b = await this.balance(dossierId, f);
      tableau = tableauBalance(b);
      lignes = b.lignes.length;
      if (f.classe) precisions.push(`Classe ${f.classe}`);
    } else if (edition === 'grand-livre') {
      const g = await this.grandLivre(dossierId, f);
      tableau = tableauGrandLivre(g.comptes, f.du);
      lignes = g.comptes.reduce((n, c) => n + c.lignes.length, 0);
      if (f.compteDe || f.compteA) precisions.push(`Comptes ${f.compteDe ?? 'du début'} à ${f.compteA ?? 'la fin'}`);
    } else {
      const j = await this.journal(dossierId, f);
      tableau = tableauJournal(j);
      lignes = j.pieces.length;
      if (f.journalId) precisions.push(`Journal ${j.parJournal.map((x) => x.journal).join(', ') || 'sans pièce'}`);
    }
    const document: DocumentEdition = {
      entete: { titre: TITRES[edition], dossier: dossier.raisonSociale, devise: dossier.devise, du: f.du, au: f.au, precisions, editeLe: this.maintenant() },
      tableau,
    };
    const contenu = format === 'csv' ? csv(tableau) : format === 'pdf' ? await this.generateur.pdf(document) : await this.generateur.excel(document);
    await this.audit.record({
      actor: acteur,
      module: 'finance',
      entityType: 'Edition',
      entityId: dossierId,
      action: AuditAction.Export,
      newValue: { edition, format: format.toUpperCase(), exerciceId: f.exerciceId, du: f.du, au: f.au, ...filtres(f), lignes },
    });
    return { nom: `finance-${edition}-${f.du}-au-${f.au}.${format}`, type: TYPES_MIME[format], contenu };
  }
}

const filtres = (f: FiltreEdition) =>
  Object.fromEntries(Object.entries({ classe: f.classe, journalId: f.journalId, compteDe: f.compteDe, compteA: f.compteA }).filter(([, v]) => v));

const csv = (t: Tableau): string =>
  toCsv(
    t.colonnes.map((c) => c.libelle),
    t.lignes.map((l) => l.cellules),
  );

export const csvBalance = (b: Balance): string => csv(tableauBalance(b));
export const csvGrandLivre = (comptes: readonly CompteGrandLivre[], du: string): string => csv(tableauGrandLivre(comptes, du));
export const csvJournal = (j: Journal): string => csv(tableauJournal(j));

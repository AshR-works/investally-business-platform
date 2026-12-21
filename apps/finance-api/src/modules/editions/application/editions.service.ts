import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, toCsv } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { balance, controlerPeriode, grandLivre, journal, presenterBalance, racinesBalance, totalRacine } from '../domain/editions';
import type { Balance, CompteGrandLivre, Journal, Montants, NiveauBalance } from '../domain/editions';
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
import { composerTableauDeBord, debutDuMois } from '../domain/tableau-de-bord';
import type { TableauDeBord } from '../domain/tableau-de-bord';

/** Au-delà, l'édition demande une période ou une plage de comptes plus étroite (pas de pagination en R1d). */
export const LIGNES_MAX = 20_000;

export interface FiltreEdition extends PeriodeEdition {
  classe?: string;
  journalId?: string;
  compteDe?: string;
  compteA?: string;
  /** Balance : niveau de détail (R1g, D133) ; « comptes » par défaut. */
  niveau?: NiveauBalance;
  /** Balance regroupée : longueur des racines, 2 par défaut. */
  longueurRacine?: number;
  /** Balance : comptes actifs du plan sans mouvement, à zéro (R1g, D133). */
  sansMouvement?: boolean;
  /** Grand livre : tous les comptes dont le numéro commence par ces chiffres, avec leur total (R1g, D133). */
  racine?: string;
}

/** Total de la racine demandée au grand livre (R1g, D133), avec l'intitulé du compte du plan de ce numéro s'il existe. */
export interface TotalRacine {
  racine: string;
  intitule: string | null;
  report: Montants;
  totalPeriode: Montants;
  soldeFinal: { debiteur: number; crediteur: number };
}

/** Tableau de bord d'une société à une date (R1h, D134) : pièces validées seulement ; brouillons de l'exercice annoncés à part. */
export interface TableauDeBordDate extends TableauDeBord {
  devise: string;
  /** Premier jour du mois de la date (ou début de l'exercice), puis la date. */
  du: string;
  au: string;
  brouillons: number;
}

/** Ce que précise la balance sur sa mise en forme (R1g, D133). */
export interface FormeBalance {
  niveau: NiveauBalance;
  longueurRacine?: number;
  sansMouvement: boolean;
}

const LIBELLES_NIVEAU: Record<NiveauBalance, string> = { comptes: 'Comptes', 'sous-totaux': 'Comptes avec sous-totaux', regroupee: 'Regroupée' };

export type NomEdition = 'balance' | 'grand-livre' | 'journal';

export type FormatExport = 'csv' | 'pdf' | 'xlsx';
export const FORMATS_EXPORT: readonly FormatExport[] = ['csv', 'pdf', 'xlsx'];

export const TYPES_MIME: Record<FormatExport, string> = {
  csv: 'text/csv; charset=utf-8',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const TITRES: Record<NomEdition, string> = { balance: 'Balance générale', 'grand-livre': 'Grand livre', journal: 'Journal' };

/**
 * Portée d'une édition (RAF-2, D128) : provisoire ou non, et le nombre de brouillons de la période, compris dans l'édition provisoire,
 * laissés de côté sinon (pour le signaler).
 */
export interface Portee {
  provisoire: boolean;
  brouillons: number;
}

export interface FichierEdition {
  nom: string;
  type: string;
  contenu: string | Buffer;
}

/**
 * Éditions comptables (R1d, FIN-EDI-01 et 03) : balance générale, grand livre et journal d'une période d'un exercice, sur les
 * pièces validées ; édition provisoire avec les brouillons sur demande (RAF-2, D128), marquée comme telle jusque dans les exports.
 * Exports CSV, PDF et Excel (R1d-2, D112) tirés du même tableau, chacun tracé dans le journal d'audit.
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

  /** Brouillons de la période de l'édition : depuis le début de l'exercice pour la balance et le grand livre (ils ont un report), depuis `du` pour le journal. */
  private async portee(dossierId: string, f: FiltreEdition, depuisDu: boolean, journalId?: string): Promise<Portee> {
    return { provisoire: !!f.provisoire, brouillons: await this.repo.brouillons(dossierId, f.exerciceId, depuisDu ? f.du : null, f.au, journalId) };
  }

  /**
   * Tableau de bord (R1h, D134) : trésorerie, produits, charges et résultat du mois et cumulés, TVA du mois, points d'attention ;
   * sur les pièces validées de l'exercice jusqu'à `au`, jamais provisoire.
   */
  async tableauDeBord(dossierId: string, exerciceId: string, au: string): Promise<TableauDeBordDate> {
    const dossier = await this.repo.dossier(dossierId);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    const exercice = await this.repo.exercice(dossierId, exerciceId);
    if (!exercice) throw new DomainError('NOT_FOUND', 'Exercice introuvable');
    const du = debutDuMois(au, exercice.debut);
    const erreurs = controlerPeriode(exercice, du, au);
    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));
    const periode = { exerciceId, du, au };
    const [comptes, brouillons] = await Promise.all([this.repo.soldesParCompte(dossierId, periode), this.repo.brouillons(dossierId, exerciceId, null, au)]);
    return { ...composerTableauDeBord(comptes), devise: dossier.devise, du, au, brouillons };
  }

  async balance(dossierId: string, f: FiltreEdition): Promise<Balance & Portee & FormeBalance> {
    await this.periode(dossierId, f);
    const niveau = f.niveau ?? 'comptes';
    const longueur = niveau === 'regroupee' ? (f.longueurRacine ?? 2) : undefined;
    if (f.longueurRacine !== undefined && niveau !== 'regroupee')
      throw new DomainError('VALIDATION', 'La longueur de racine ne vaut que pour une balance regroupée.');
    const sansMouvement = !!f.sansMouvement;
    const brute = balance(await this.repo.soldesParCompte(dossierId, f, f.classe, sansMouvement), { sansMouvement });
    this.plafond(brute.lignes.length);
    const intitules = await this.repo.intitulesRacines(dossierId, racinesBalance(brute.lignes, niveau, longueur));
    return {
      ...presenterBalance(brute, niveau, longueur, intitules),
      niveau,
      ...(longueur ? { longueurRacine: longueur } : {}),
      sansMouvement,
      ...(await this.portee(dossierId, f, false)),
    };
  }

  async grandLivre(dossierId: string, f: FiltreEdition): Promise<{ comptes: CompteGrandLivre[]; totalPeriode: Montants; racine?: TotalRacine } & Portee> {
    await this.periode(dossierId, f);
    if (f.racine && (f.compteDe || f.compteA)) throw new DomainError('VALIDATION', 'Choisissez une racine ou une plage de comptes, pas les deux.');
    const plage = f.racine ? { de: f.racine, a: f.racine } : { de: f.compteDe, a: f.compteA };
    const mouvements = await this.repo.mouvements(dossierId, f, plage, LIGNES_MAX);
    this.plafond(mouvements.length);
    const g = grandLivre(mouvements, f.du);
    const racine = f.racine
      ? { racine: f.racine, intitule: (await this.repo.intitulesRacines(dossierId, [f.racine]))[f.racine] ?? null, ...totalRacine(g.comptes) }
      : undefined;
    return { ...g, ...(racine ? { racine } : {}), ...(await this.portee(dossierId, f, false)) };
  }

  async journal(dossierId: string, f: FiltreEdition): Promise<Journal & Portee> {
    await this.periode(dossierId, f);
    const pieces = await this.repo.pieces(dossierId, f, f.journalId, LIGNES_MAX);
    this.plafond(pieces.reduce((n, p) => n + p.lignes.length, 0));
    return { ...journal(pieces), ...(await this.portee(dossierId, f, true, f.journalId)) };
  }

  /** L'édition au format demandé (CSV pour tableur français, PDF avec report de page, classeur Excel), et une ligne d'audit « export ». */
  async exporter(dossierId: string, edition: NomEdition, format: FormatExport, f: FiltreEdition, acteur: ActorContext): Promise<FichierEdition> {
    const dossier = await this.periode(dossierId, f);
    let tableau: Tableau;
    let lignes: number;
    let portee: Portee;
    const precisions: string[] = [];
    if (edition === 'balance') {
      const b = await this.balance(dossierId, f);
      tableau = tableauBalance(b);
      lignes = b.lignes.length;
      portee = b;
      if (f.classe) precisions.push(`Classe ${f.classe}`);
      if (b.niveau !== 'comptes')
        precisions.push(b.niveau === 'regroupee' ? `Regroupée par racine de ${b.longueurRacine} chiffres` : LIBELLES_NIVEAU[b.niveau]);
      if (b.sansMouvement) precisions.push('Comptes sans mouvement compris');
    } else if (edition === 'grand-livre') {
      const g = await this.grandLivre(dossierId, f);
      tableau = tableauGrandLivre(g.comptes, f.du, g.racine);
      lignes = g.comptes.reduce((n, c) => n + c.lignes.length, 0);
      portee = g;
      if (g.racine) precisions.push(`Racine ${g.racine.racine}${g.racine.intitule ? ` (${g.racine.intitule})` : ''}`);
      if (f.compteDe || f.compteA) precisions.push(`Comptes ${f.compteDe ?? 'du début'} à ${f.compteA ?? 'la fin'}`);
    } else {
      const j = await this.journal(dossierId, f);
      tableau = tableauJournal(j);
      lignes = j.pieces.length;
      portee = j;
      if (f.journalId) precisions.push(`Journal ${j.parJournal.map((x) => x.journal).join(', ') || 'sans pièce'}`);
    }
    const document: DocumentEdition = {
      entete: {
        titre: portee.provisoire ? `${TITRES[edition]} provisoire` : TITRES[edition],
        dossier: dossier.raisonSociale,
        devise: dossier.devise,
        du: f.du,
        au: f.au,
        precisions,
        editeLe: this.maintenant(),
        ...(portee.provisoire ? { provisoire: { brouillons: portee.brouillons } } : {}),
      },
      tableau,
    };
    const contenu = format === 'csv' ? csv(tableau) : format === 'pdf' ? await this.generateur.pdf(document) : await this.generateur.excel(document);
    await this.audit.record({
      actor: acteur,
      module: 'finance',
      entityType: 'Edition',
      entityId: dossierId,
      action: AuditAction.Export,
      newValue: {
        edition,
        format: format.toUpperCase(),
        exerciceId: f.exerciceId,
        du: f.du,
        au: f.au,
        ...filtres(f),
        lignes,
        ...(portee.provisoire ? { provisoire: true, brouillons: portee.brouillons } : {}),
      },
    });
    return { nom: nomFichier(edition, f, format, portee.provisoire), type: TYPES_MIME[format], contenu };
  }
}

/** Nom du fichier exporté ; une édition provisoire porte « provisoire » dans son nom (D128). */
export const nomFichier = (edition: NomEdition, f: PeriodeEdition, format: FormatExport, provisoire: boolean): string =>
  `finance-${edition}${provisoire ? '-provisoire' : ''}-${f.du}-au-${f.au}.${format}`;

const filtres = (f: FiltreEdition) =>
  Object.fromEntries(
    Object.entries({
      classe: f.classe,
      journalId: f.journalId,
      compteDe: f.compteDe,
      compteA: f.compteA,
      racine: f.racine,
      niveau: f.niveau && f.niveau !== 'comptes' ? f.niveau : undefined,
      longueurRacine: f.longueurRacine,
      sansMouvement: f.sansMouvement || undefined,
    }).filter(([, v]) => v),
  );

const csv = (t: Tableau): string =>
  toCsv(
    t.colonnes.map((c) => c.libelle),
    t.lignes.map((l) => l.cellules),
  );

export const csvBalance = (b: Balance): string => csv(tableauBalance(b));
export const csvGrandLivre = (comptes: readonly CompteGrandLivre[], du: string): string => csv(tableauGrandLivre(comptes, du));
export const csvJournal = (j: Journal): string => csv(tableauJournal(j));

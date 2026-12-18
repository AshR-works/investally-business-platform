import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { differenceTaxes } from '../domain/difference-taxes';
import { ecrireTaux } from '../domain/taux';
import { lireDate, lireTaxesCsv, versionEnVigueur } from '../domain/taxes-csv';
import { CodeTaxeVue, DossierTaxes, TAXES, TaxesRepository } from './ports';

/** Résultat d'un import : ce qui a changé, ou pourquoi rien n'a changé. */
export interface BilanImportTaxes {
  dossierId: string;
  codesCrees: number;
  codesModifies: number;
  versionsCreees: number;
  versionsModifiees: number;
  inchanges: number;
  /** Codes du dossier absents du fichier, laissés tels quels. */
  absents: string[];
  erreurs: string[];
}

export interface ImportTaxes {
  dossierId: string;
  texte: string;
  /** Nom et empreinte SHA-256 du fichier, gardés dans l'audit (jamais son contenu). */
  source: { nom: string; empreinte: string };
}

const taux = (t: number | null) => (t === null ? null : ecrireTaux(t));

/** Date du jour du serveur, AAAA-MM-JJ, sans passer par le fuseau UTC. */
function aujourdhui(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/**
 * Codes de taxe d'un dossier (R1e-1, D118 option B). Consultation par la route, import par la commande `importer-taxes` à partir
 * d'un classeur validé par le RAF. L'import est tout ou rien : la moindre erreur de lecture ou un refus ne change rien. Il crée et
 * met à jour, ne supprime jamais. Une ligne d'audit par import, dans la même transaction, sans le contenu du fichier.
 */
@Injectable()
export class TaxesService {
  constructor(
    @Inject(TAXES) private readonly taxes: TaxesRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(AUDIT_RECORDER) private readonly audit: AuditRecorder,
  ) {}

  dossiers(): Promise<DossierTaxes[]> {
    return this.taxes.dossiers();
  }

  /** Codes d'un dossier, avec le taux en vigueur à la date (AAAA-MM-JJ, aujourd'hui par défaut). Dossier inconnu : 404. */
  async codes(dossierId: string, date?: string): Promise<CodeTaxeVue[]> {
    const jour = date === undefined ? aujourdhui() : lireDate(date);
    if (!jour || (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date))) throw new DomainError('VALIDATION', 'Date invalide : AAAA-MM-JJ attendu');
    if (!(await this.taxes.dossier(dossierId))) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return (await this.taxes.lister(dossierId)).map((code) => {
      const enVigueur = versionEnVigueur(code.versions, jour);
      return {
        ...code,
        tauxEnVigueur: enVigueur ? ecrireTaux(enVigueur.taux) : null,
        versions: code.versions.map((v) => ({
          ...v,
          taux: ecrireTaux(v.taux),
          tauxPrincipal: taux(v.tauxPrincipal),
          tauxAdditionnel: taux(v.tauxAdditionnel),
        })),
      };
    });
  }

  async importer(commande: ImportTaxes, acteur: ActorContext): Promise<BilanImportTaxes> {
    const dossier = await this.taxes.dossier(commande.dossierId);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    const vide = { dossierId: dossier.id, codesCrees: 0, codesModifies: 0, versionsCreees: 0, versionsModifiees: 0, inchanges: 0, absents: [] as string[] };
    const lecture = lireTaxesCsv(commande.texte, dossier.longueurComptes);
    if (lecture.erreurs.length) return { ...vide, erreurs: lecture.erreurs };
    return this.uow.run(async () => {
      const difference = differenceTaxes(await this.taxes.codesExistants(dossier.id), lecture.codes, await this.taxes.comptes(dossier.id));
      if (difference.refus.length) return { ...vide, erreurs: difference.refus };
      // Les modifications d'abord : une fin de validité avancée libère la place d'une nouvelle version.
      for (const m of difference.aModifier) await this.taxes.modifierCode(dossier.id, m.id, m.donnees);
      for (const v of difference.versionsAModifier) await this.taxes.modifierVersion(v.id, v.version);
      for (const v of difference.versionsACreer) await this.taxes.creerVersion(v.codeTaxeId, v.version);
      for (const c of difference.aCreer) {
        const id = await this.taxes.creerCode(dossier.id, c.donnees);
        for (const v of c.versions) await this.taxes.creerVersion(id, v);
      }
      const bilan: BilanImportTaxes = {
        dossierId: dossier.id,
        codesCrees: difference.aCreer.length,
        codesModifies: difference.aModifier.length,
        versionsCreees: difference.versionsACreer.length + difference.aCreer.reduce((n, c) => n + c.versions.length, 0),
        versionsModifiees: difference.versionsAModifier.length,
        inchanges: difference.inchanges,
        absents: difference.absents,
        erreurs: [],
      };
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'CodesTaxe',
        entityId: dossier.id,
        action: AuditAction.Update,
        newValue: {
          fichier: commande.source.nom,
          empreinte: commande.source.empreinte,
          codesCrees: bilan.codesCrees,
          codesModifies: bilan.codesModifies,
          versionsCreees: bilan.versionsCreees,
          versionsModifiees: bilan.versionsModifiees,
          inchanges: bilan.inchanges,
          absents: bilan.absents.length,
        },
      });
      return bilan;
    });
  }
}

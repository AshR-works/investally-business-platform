import { Inject, Injectable } from '@nestjs/common';
import { ActorContext, DomainError, UNIT_OF_WORK, UnitOfWork } from '@investally/noyau';
import { AUDIT_RECORDER, AuditAction, AuditRecorder } from '../../audit';
import { differenceTaxes } from '../domain/difference-taxes';
import { ecrireTaux } from '../domain/taux';
import { lireDate, lireTaxesCsv, versionEnVigueur } from '../domain/taxes-csv';
import { controlerEtat, controlerNouveauCode, controlerTolerance, controlerNouvelleVersion, type SaisieCode, type SaisieTaux } from '../domain/tenue-taxes';
import type { VersionLue } from '../domain/taxes-csv';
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

  // ---------------------------------------------------------------- tenue à l'écran par le responsable financier (R1e-3, D121)

  private async dossierConnu(dossierId: string): Promise<DossierTaxes> {
    const dossier = await this.taxes.dossier(dossierId);
    if (!dossier) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return dossier;
  }

  private async codeRendu(dossierId: string, id: string): Promise<CodeTaxeVue> {
    const code = (await this.codes(dossierId)).find((c) => c.id === id);
    if (!code) throw new DomainError('NOT_FOUND', 'Code de taxe introuvable');
    return code;
  }

  /** Nouveau code avec son premier taux daté. Refus du domaine : 400 ; dossier inconnu : 404. Audit `CodeTaxe` CREATE. */
  async creerCode(dossierId: string, saisie: SaisieCode, acteur: ActorContext): Promise<CodeTaxeVue> {
    const id = await this.uow.run(async () => {
      const dossier = await this.dossierConnu(dossierId);
      const ouverts = await this.taxes.comptesOuverts(dossier.id);
      const r = controlerNouveauCode(saisie, await this.taxes.codesExistants(dossier.id), ouverts);
      if (!r.ok) throw new DomainError('VALIDATION', r.erreurs.join(' '));
      const c = r.code;
      const id = await this.taxes.creerCode(dossier.id, {
        code: c.code,
        libelle: c.libelle,
        sens: c.sens,
        compteTaxeId: ouverts.get(c.compteTaxe)!,
        compteMiroirId: c.compteMiroir ? ouverts.get(c.compteMiroir)! : null,
        compteAttenteId: c.compteAttente ? ouverts.get(c.compteAttente)! : null,
        exigibilite: c.exigibilite,
        prixTtc: c.prixTtc,
        rubrique: c.rubrique,
        actif: true,
      });
      await this.taxes.creerVersion(id, r.version);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'CodeTaxe',
        entityId: id,
        action: AuditAction.Create,
        newValue: { dossierId: dossier.id, ...c, version: versionAuditee(r.version) },
      });
      return id;
    });
    return this.codeRendu(dossierId, id);
  }

  /** Nouveau taux daté après le dernier ; le précédent est clos la veille si besoin. Audit `CodeTaxe` UPDATE. */
  async ajouterVersion(dossierId: string, codeId: string, saisie: SaisieTaux, acteur: ActorContext): Promise<CodeTaxeVue> {
    await this.uow.run(async () => {
      const dossier = await this.dossierConnu(dossierId);
      const code = (await this.taxes.codesExistants(dossier.id)).find((c) => c.id === codeId);
      if (!code) throw new DomainError('NOT_FOUND', 'Code de taxe introuvable');
      const r = controlerNouvelleVersion(code, saisie);
      if (!r.ok) throw new DomainError('VALIDATION', r.erreurs.join(' '));
      if (r.cloture) await this.taxes.modifierVersion(r.cloture.id, r.cloture.version);
      await this.taxes.creerVersion(code.id, r.version);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'CodeTaxe',
        entityId: code.id,
        action: AuditAction.Update,
        newValue: {
          code: code.code,
          nouvelleVersion: versionAuditee(r.version),
          ...(r.cloture ? { versionClose: { valableDu: r.cloture.version.valableDu, valableAu: r.cloture.version.valableAu } } : {}),
        },
      });
    });
    return this.codeRendu(dossierId, codeId);
  }

  /** Désactive ou réactive un code ; 409 s'il est déjà dans cet état. Audit `CodeTaxe` UPDATE, avant et après. */
  async changerEtat(dossierId: string, codeId: string, actif: boolean, acteur: ActorContext): Promise<CodeTaxeVue> {
    await this.uow.run(async () => {
      const dossier = await this.dossierConnu(dossierId);
      const code = (await this.taxes.codesExistants(dossier.id)).find((c) => c.id === codeId);
      if (!code) throw new DomainError('NOT_FOUND', 'Code de taxe introuvable');
      const refus = controlerEtat(code, actif);
      if (refus) throw new DomainError('CONFLICT', refus);
      if (!(await this.taxes.changerEtat(dossier.id, code.id, actif))) throw new DomainError('NOT_FOUND', 'Code de taxe introuvable');
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'CodeTaxe',
        entityId: code.id,
        action: AuditAction.Update,
        oldValue: { code: code.code, actif: code.actif },
        newValue: { code: code.code, actif },
      });
    });
    return this.codeRendu(dossierId, codeId);
  }

  /** Tolérance de la taxe du dossier (D122) ; dossier inconnu : 404. */
  async tolerance(dossierId: string): Promise<ToleranceTaxe> {
    const tolerance = await this.taxes.tolerance(dossierId);
    if (tolerance === null) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
    return { dossierId, tolerance };
  }

  /**
   * Règle la tolérance (D122 : 0 à 10 F, responsable financier, audit avant et après). Elle s'applique aux validations suivantes ; les
   * pièces validées ne changent pas. Valeur invalide : 400 ; valeur inchangée : 409.
   */
  async reglerTolerance(dossierId: string, tolerance: number, acteur: ActorContext): Promise<ToleranceTaxe> {
    return this.uow.run(async () => {
      const actuelle = await this.taxes.tolerance(dossierId);
      if (actuelle === null) throw new DomainError('NOT_FOUND', 'Dossier introuvable');
      const refus = controlerTolerance(actuelle, tolerance);
      if (refus) throw new DomainError(Number.isInteger(tolerance) && tolerance === actuelle ? 'CONFLICT' : 'VALIDATION', refus);
      await this.taxes.reglerTolerance(dossierId, tolerance);
      await this.audit.record({
        actor: acteur,
        module: 'finance',
        entityType: 'ToleranceTaxe',
        entityId: dossierId,
        action: AuditAction.Update,
        oldValue: { tolerance: actuelle },
        newValue: { tolerance },
      });
      return { dossierId, tolerance };
    });
  }
}

/** Tolérance de la taxe d'un dossier (D122). */
export interface ToleranceTaxe {
  dossierId: string;
  tolerance: number;
}

/** Version écrite dans l'audit : taux « 19,25 », dates AAAA-MM-JJ. */
const versionAuditee = (v: VersionLue) => ({
  taux: ecrireTaux(v.taux),
  tauxPrincipal: taux(v.tauxPrincipal),
  tauxAdditionnel: taux(v.tauxAdditionnel),
  valableDu: v.valableDu,
  valableAu: v.valableAu,
});

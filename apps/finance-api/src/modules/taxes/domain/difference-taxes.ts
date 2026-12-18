/**
 * Ce que l'import d'un classeur de taxes change dans un dossier (R1e-1, D118 option B). Fonction pure. Rien n'est jamais supprimé :
 * un code absent du fichier reste tel quel, une version enregistrée absente du fichier aussi, sauf si elle recouvre une version
 * du fichier (refus : une version ne se supprime pas). Une version est repérée par sa date de début.
 */
import type { CaracteristiquesCode, CodeLu, Exigibilite, Sens, VersionLue } from './taxes-csv';
import { chevauchent } from './taxes-csv';

/** Caractéristiques d'un code, comptes résolus en identifiants du plan du dossier. */
export interface DonneesCode {
  code: string;
  libelle: string;
  sens: Sens;
  compteTaxeId: string;
  compteMiroirId: string | null;
  compteAttenteId: string | null;
  exigibilite: Exigibilite | null;
  prixTtc: boolean;
  rubrique: string | null;
  actif: boolean;
}

export interface VersionExistante {
  id: string;
  taux: number;
  tauxPrincipal: number | null;
  tauxAdditionnel: number | null;
  valableDu: string;
  valableAu: string | null;
}

export interface CodeExistant extends DonneesCode {
  id: string;
  versions: VersionExistante[];
}

export interface DifferenceTaxes {
  aCreer: { donnees: DonneesCode; versions: VersionLue[] }[];
  aModifier: { id: string; donnees: DonneesCode }[];
  versionsACreer: { codeTaxeId: string; version: VersionLue }[];
  versionsAModifier: { id: string; version: VersionLue }[];
  /** Codes du fichier déjà en base à l'identique, versions comprises. */
  inchanges: number;
  /** Codes du dossier absents du fichier, laissés tels quels. */
  absents: string[];
  refus: string[];
}

const NOMS_COMPTES = { compteTaxe: 'compte de taxe', compteMiroir: 'compte miroir', compteAttente: 'compte d’attente' } as const;

const memeCode = (a: DonneesCode, b: DonneesCode): boolean =>
  a.libelle === b.libelle &&
  a.sens === b.sens &&
  a.compteTaxeId === b.compteTaxeId &&
  a.compteMiroirId === b.compteMiroirId &&
  a.compteAttenteId === b.compteAttenteId &&
  a.exigibilite === b.exigibilite &&
  a.prixTtc === b.prixTtc &&
  a.rubrique === b.rubrique &&
  a.actif === b.actif;

const memeVersion = (a: VersionExistante, b: VersionLue): boolean =>
  a.taux === b.taux && a.tauxPrincipal === b.tauxPrincipal && a.tauxAdditionnel === b.tauxAdditionnel && a.valableAu === b.valableAu;

/** `comptes` : numéro → identifiant, pour tous les comptes du plan du dossier. */
export function differenceTaxes(existants: readonly CodeExistant[], lus: readonly CodeLu[], comptes: ReadonlyMap<string, string>): DifferenceTaxes {
  const resultat: DifferenceTaxes = { aCreer: [], aModifier: [], versionsACreer: [], versionsAModifier: [], inchanges: 0, absents: [], refus: [] };
  const parCode = new Map(existants.map((c) => [c.code, c]));

  for (const lu of lus) {
    const resoudre = (champ: keyof typeof NOMS_COMPTES): string | null => {
      const numero: CaracteristiquesCode[typeof champ] = lu[champ];
      if (numero === null) return null;
      const id = comptes.get(numero);
      if (!id) resultat.refus.push(`Ligne ${lu.ligne} : le ${NOMS_COMPTES[champ]} ${numero} du code ${lu.code} n’existe pas dans le plan du dossier`);
      return id ?? null;
    };
    const compteTaxeId = resoudre('compteTaxe');
    const compteMiroirId = resoudre('compteMiroir');
    const compteAttenteId = resoudre('compteAttente');
    if (!compteTaxeId || (lu.compteMiroir && !compteMiroirId) || (lu.compteAttente && !compteAttenteId)) continue;
    const donnees: DonneesCode = {
      code: lu.code,
      libelle: lu.libelle,
      sens: lu.sens,
      compteTaxeId,
      compteMiroirId,
      compteAttenteId,
      exigibilite: lu.exigibilite,
      prixTtc: lu.prixTtc,
      rubrique: lu.rubrique,
      actif: lu.actif,
    };

    const existant = parCode.get(lu.code);
    if (!existant) {
      resultat.aCreer.push({ donnees, versions: lu.versions });
      continue;
    }
    let change = false;
    if (!memeCode(existant, donnees)) {
      resultat.aModifier.push({ id: existant.id, donnees });
      change = true;
    }
    const enBase = new Map(existant.versions.map((v) => [v.valableDu, v]));
    for (const version of lu.versions) {
      const connue = enBase.get(version.valableDu);
      if (!connue) {
        resultat.versionsACreer.push({ codeTaxeId: existant.id, version });
        change = true;
      } else if (!memeVersion(connue, version)) {
        resultat.versionsAModifier.push({ id: connue.id, version });
        change = true;
      }
    }
    const duFichier = new Set(lu.versions.map((v) => v.valableDu));
    for (const enregistree of existant.versions) {
      if (duFichier.has(enregistree.valableDu)) continue;
      const recouverte = lu.versions.find((v) => chevauchent(v, enregistree));
      if (recouverte)
        resultat.refus.push(
          `Ligne ${recouverte.ligne} : la version du code ${lu.code} recouvre la version enregistrée du ${enregistree.valableDu}, absente du fichier (une version ne se supprime pas : reprenez-la dans le fichier)`,
        );
    }
    if (!change) resultat.inchanges++;
  }

  const duFichier = new Set(lus.map((c) => c.code));
  resultat.absents = existants.filter((c) => !duFichier.has(c.code)).map((c) => c.code);
  return resultat;
}

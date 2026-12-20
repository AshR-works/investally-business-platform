/**
 * Tenue des codes de taxe à l'écran par le responsable financier (R1e-3, D118 option C, valeurs par défaut D121). Fonctions pures.
 * Trois actions seulement : créer un code avec son premier taux daté, ajouter un taux daté après le dernier, désactiver ou réactiver.
 * Rien ne se supprime ; un taux enregistré ne se corrige pas depuis l'écran (l'import le permet tant qu'aucune pièce validée ne
 * l'applique, D120 point 5).
 */
import type { CodeExistant } from './difference-taxes';
import { lireTaux, tauxCompose, ecrireTaux } from './taux';
import { type CaracteristiquesCode, CODE_TAXE, type Exigibilite, LIBELLE_MAX, lireDate, RUBRIQUE_MAX, type Sens, type VersionLue } from './taxes-csv';

export const SENS_TAXE: readonly Sens[] = ['VENTE', 'ACHAT', 'POUR_COMPTE', 'RETENUE'];
export const EXIGIBILITES: readonly Exigibilite[] = ['LIVRAISON', 'ENCAISSEMENT', 'DEDOUANEMENT'];

/** Taux saisi : soit le taux appliqué, soit le taux principal et les centimes additionnels (les deux), en texte « 19,25 ». */
export interface SaisieTaux {
  taux?: string | null;
  tauxPrincipal?: string | null;
  tauxAdditionnel?: string | null;
  valableDu: string;
  valableAu?: string | null;
}

/** Nouveau code : comptes donnés par leur numéro dans le plan du dossier. */
export interface SaisieCode extends SaisieTaux {
  code: string;
  libelle: string;
  sens: string;
  compteTaxe: string;
  compteMiroir?: string | null;
  compteAttente?: string | null;
  exigibilite?: string | null;
  prixTtc?: boolean;
  rubrique?: string | null;
}

export type Refus = { ok: false; erreurs: string[] };

const vide = (t: string | null | undefined): boolean => t === undefined || t === null || t.trim() === '';
const dateFrancaise = (date: string): string => date.split('-').reverse().join('/');

/** Lit le taux et les dates d'une saisie ; la version rendue porte la ligne 0 (aucun fichier). */
function lireVersion(saisie: SaisieTaux, erreurs: string[]): VersionLue | null {
  let taux: number | null = null;
  let tauxPrincipal: number | null = null;
  let tauxAdditionnel: number | null = null;
  if (!vide(saisie.tauxPrincipal) || !vide(saisie.tauxAdditionnel)) {
    tauxPrincipal = vide(saisie.tauxPrincipal) ? null : lireTaux(saisie.tauxPrincipal!);
    tauxAdditionnel = vide(saisie.tauxAdditionnel) ? null : lireTaux(saisie.tauxAdditionnel!);
    if (tauxPrincipal === null || tauxAdditionnel === null)
      erreurs.push('Taux principal et centimes additionnels : deux pourcentages de 0 à 100, quatre décimales au plus.');
    else {
      taux = tauxCompose(tauxPrincipal, tauxAdditionnel);
      if (taux > 1_000_000) {
        erreurs.push('Le taux appliqué dépasse 100 %.');
        taux = null;
      } else if (!vide(saisie.taux) && lireTaux(saisie.taux!) !== taux)
        erreurs.push(`Le taux appliqué vaut ${ecrireTaux(taux)} % avec ce taux principal et ces centimes additionnels.`);
    }
  } else if (vide(saisie.taux)) erreurs.push('Le taux est obligatoire.');
  else {
    taux = lireTaux(saisie.taux!);
    if (taux === null) erreurs.push('Le taux est un pourcentage de 0 à 100, quatre décimales au plus.');
  }
  const valableDu = lireDate(saisie.valableDu ?? '');
  if (!valableDu) erreurs.push('La date de début est une date réelle (JJ/MM/AAAA).');
  const valableAu = vide(saisie.valableAu) ? null : lireDate(saisie.valableAu!);
  if (!vide(saisie.valableAu) && !valableAu) erreurs.push('La date de fin est une date réelle (JJ/MM/AAAA).');
  if (valableDu && valableAu && valableAu < valableDu) erreurs.push('La date de fin précède la date de début.');
  if (taux === null || !valableDu || erreurs.length) return null;
  return { ligne: 0, taux, tauxPrincipal, tauxAdditionnel, valableDu, valableAu };
}

const NOMS = { compteTaxe: 'compte de taxe', compteMiroir: 'compte miroir', compteAttente: 'compte d’attente' } as const;

/**
 * Contrôle d'un nouveau code. `comptesOuverts` : numéro → identifiant des comptes actifs et non collectifs du dossier (D121 point 4).
 * Le code est mis en majuscules ; il est actif dès sa création.
 */
export function controlerNouveauCode(
  saisie: SaisieCode,
  existants: readonly { code: string }[],
  comptesOuverts: ReadonlyMap<string, string>,
): { ok: true; code: CaracteristiquesCode; version: VersionLue } | Refus {
  const erreurs: string[] = [];
  const code = (saisie.code ?? '').trim().toUpperCase();
  if (!CODE_TAXE.test(code)) erreurs.push('Le code compte de 1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ ».');
  else if (existants.some((e) => e.code === code)) erreurs.push(`Le code ${code} existe déjà dans ce dossier.`);
  const libelle = (saisie.libelle ?? '').trim();
  if (!libelle) erreurs.push('Le libellé est obligatoire.');
  else if (libelle.length > LIBELLE_MAX) erreurs.push(`Le libellé compte ${LIBELLE_MAX} caractères au plus.`);
  const sens = SENS_TAXE.find((s) => s === saisie.sens);
  if (!sens) erreurs.push('Sens attendu : VENTE, ACHAT, POUR_COMPTE ou RETENUE.');
  const exigibilite = vide(saisie.exigibilite) ? null : (EXIGIBILITES.find((e) => e === saisie.exigibilite) ?? undefined);
  if (exigibilite === undefined) erreurs.push('Exigibilité attendue : LIVRAISON, ENCAISSEMENT ou DEDOUANEMENT.');
  const rubrique = vide(saisie.rubrique) ? null : saisie.rubrique!.trim();
  if (rubrique && rubrique.length > RUBRIQUE_MAX) erreurs.push(`La rubrique de déclaration compte ${RUBRIQUE_MAX} caractères au plus.`);
  const compte = (champ: keyof typeof NOMS): string | null => {
    const numero = vide(saisie[champ]) ? null : saisie[champ]!.trim();
    if (numero && !comptesOuverts.has(numero))
      erreurs.push(`Le ${NOMS[champ]} ${numero} n’est pas un compte du plan ouvert à la saisie (actif, non collectif).`);
    return numero;
  };
  const compteTaxe = compte('compteTaxe');
  if (!compteTaxe) erreurs.push('Le compte de taxe est obligatoire.');
  const compteMiroir = compte('compteMiroir');
  const compteAttente = compte('compteAttente');
  if (sens === 'POUR_COMPTE' && !compteMiroir) erreurs.push('Une taxe « pour compte » a un compte miroir.');
  if (compteAttente && compteAttente === compteTaxe) erreurs.push('Le compte d’attente est distinct du compte de taxe.');
  const version = lireVersion(saisie, erreurs);
  if (erreurs.length || !version || !sens || !compteTaxe || exigibilite === undefined) return { ok: false, erreurs };
  return {
    ok: true,
    code: { code, libelle, sens, compteTaxe, compteMiroir, compteAttente, exigibilite, prixTtc: saisie.prixTtc === true, rubrique, actif: true },
    version,
  };
}

/** Veille d'une date AAAA-MM-JJ, en UTC (le 1er mars 2028 donne le 29 février). */
export function veille(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Nouveau taux daté d'un code : il commence après le début de la dernière version ; si la dernière n'a pas de fin, ou une fin qui
 * recouvre le nouveau début, elle est close la veille, mais jamais avant la dernière pièce validée qui l'applique (RG-TVA-06).
 */
export function controlerNouvelleVersion(
  code: CodeExistant,
  saisie: SaisieTaux,
): { ok: true; version: VersionLue; cloture: { id: string; version: VersionLue } | null } | Refus {
  const erreurs: string[] = [];
  const version = lireVersion(saisie, erreurs);
  if (!version) return { ok: false, erreurs };
  const derniere = [...code.versions].sort((a, b) => (a.valableDu < b.valableDu ? 1 : -1))[0];
  if (!derniere) return { ok: true, version, cloture: null };
  if (version.valableDu <= derniere.valableDu)
    return {
      ok: false,
      erreurs: [
        `La nouvelle version commence après la dernière version du code ${code.code} (du ${dateFrancaise(derniere.valableDu)}) : une version enregistrée ne se corrige pas depuis l’écran.`,
      ],
    };
  if (derniere.valableAu !== null && derniere.valableAu < version.valableDu) return { ok: true, version, cloture: null };
  const fin = veille(version.valableDu);
  if (derniere.derniereUtilisation && derniere.derniereUtilisation > fin)
    return {
      ok: false,
      erreurs: [
        `Une pièce validée du ${dateFrancaise(derniere.derniereUtilisation)} applique déjà le taux de ${ecrireTaux(derniere.taux)} % du code ${code.code} : la nouvelle version commence au plus tôt le lendemain.`,
      ],
    };
  return {
    ok: true,
    version,
    cloture: {
      id: derniere.id,
      version: {
        ligne: 0,
        taux: derniere.taux,
        tauxPrincipal: derniere.tauxPrincipal,
        tauxAdditionnel: derniere.tauxAdditionnel,
        valableDu: derniere.valableDu,
        valableAu: fin,
      },
    },
  };
}

/** Changement d'état d'un code : refus s'il est déjà dans l'état demandé. */
export const controlerEtat = (code: { code: string; actif: boolean }, actif: boolean): string | null =>
  code.actif === actif ? `Le code ${code.code} est déjà ${actif ? 'actif' : 'inactif'}.` : null;

/** Tolérance de la taxe (D122 points a et b) : un nombre entier de francs, de 0 à 10. */
export const TOLERANCE_MIN = 0;
export const TOLERANCE_MAX = 10;

/** Refus d'une nouvelle tolérance, ou null. */
export function controlerTolerance(actuelle: number, nouvelle: number): string | null {
  if (!Number.isInteger(nouvelle) || nouvelle < TOLERANCE_MIN || nouvelle > TOLERANCE_MAX)
    return `La tolérance est un nombre entier de francs, de ${TOLERANCE_MIN} à ${TOLERANCE_MAX}.`;
  return nouvelle === actuelle ? `La tolérance est déjà de ${nouvelle} F.` : null;
}

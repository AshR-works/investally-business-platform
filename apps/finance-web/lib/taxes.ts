import { api, ApiError } from '@investally/ui/lib/api';
import { dateCourte } from './exercices';

/** Droit de consultation des codes de taxe et de leurs taux (R1e-1, D118, D119). */
export const DROIT_TAXES = 'finance.taxes.read';

/**
 * Erreur de lecture des codes de taxe. Un refus (403) remplace toute la liste : sans lui, l'écran affichait sous le refus une liste vide
 * « le classeur du RAF n'a pas encore été importé », fausse pour un compte qui n'a simplement pas le droit (relevé du 2026-12-20).
 */
export const erreurTaxes = (error: unknown): { message: string; refus: boolean } =>
  error instanceof ApiError && error.status === 403
    ? { message: 'Votre compte n’a pas le droit de consulter les codes de taxe.', refus: true }
    : { message: 'Les codes de taxe ne peuvent pas être chargés. Réessayez dans un instant.', refus: false };

export type Sens = 'VENTE' | 'ACHAT' | 'POUR_COMPTE' | 'RETENUE';
export type Exigibilite = 'LIVRAISON' | 'ENCAISSEMENT' | 'DEDOUANEMENT';

export interface CompteResume {
  numero: string;
  libelle: string;
}

/** Version datée d'un code ; taux écrits pour un lecteur français (« 19,25 »). */
export interface VersionTaxe {
  id: string;
  taux: string;
  tauxPrincipal: string | null;
  tauxAdditionnel: string | null;
  valableDu: string;
  valableAu: string | null;
}

/** Un code tel que le rend `GET /dossiers/:id/taxes` (`CodeTaxeVue` de l'API Finance). */
export interface CodeTaxe {
  id: string;
  code: string;
  libelle: string;
  sens: Sens;
  compteTaxe: CompteResume;
  compteMiroir: CompteResume | null;
  compteAttente: CompteResume | null;
  exigibilite: Exigibilite | null;
  prixTtc: boolean;
  rubrique: string | null;
  actif: boolean;
  /** Taux de la version valable à la date demandée ; null si aucune. */
  tauxEnVigueur: string | null;
  versions: VersionTaxe[];
}

export const LIBELLES_SENS: Record<Sens, string> = { VENTE: 'Vente', ACHAT: 'Achat', POUR_COMPTE: 'Pour compte', RETENUE: 'Retenue' };

export const LIBELLES_EXIGIBILITE: Record<Exigibilite, string> = {
  LIVRAISON: 'À la livraison',
  ENCAISSEMENT: 'À l’encaissement',
  DEDOUANEMENT: 'Au dédouanement',
};

/** Filtre par sens : « Tous », puis les quatre sens. */
export const FILTRES_SENS: readonly { value: string; label: string }[] = [
  { value: '', label: 'Tous' },
  ...(['VENTE', 'ACHAT', 'POUR_COMPTE', 'RETENUE'] as const).map((s) => ({ value: s, label: LIBELLES_SENS[s] })),
];

/** Date du jour en heure locale, AAAA-MM-JJ (sans passer par UTC, qui changerait de jour le soir). */
export function aujourdhui(maintenant = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${maintenant.getFullYear()}-${deux(maintenant.getMonth() + 1)}-${deux(maintenant.getDate())}`;
}

/** Date AAAA-MM-JJ complète et réelle (le 30 février est refusé). */
export function dateValide(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [a, m, j] = date.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j;
}

/** Adresse des codes d'un dossier, avec la date du taux en vigueur (toujours envoyée). */
export const adresseTaxes = (dossierId: string, date: string): string => `/dossiers/${encodeURIComponent(dossierId)}/taxes?date=${encodeURIComponent(date)}`;

export const lireTaxes = (dossierId: string, date: string): Promise<CodeTaxe[]> => api<CodeTaxe[]>(adresseTaxes(dossierId, date));

/** « 19,25 % », ou « Aucun à cette date ». */
export const tauxAffiche = (taux: string | null): string => (taux === null ? 'Aucun à cette date' : `${taux} %`);

/** « du 01/01/2025 au 31/12/2025 », ou « depuis le 01/01/2026 » sans fin. */
export const periode = (v: Pick<VersionTaxe, 'valableDu' | 'valableAu'>): string =>
  v.valableAu ? `du ${dateCourte(v.valableDu)} au ${dateCourte(v.valableAu)}` : `depuis le ${dateCourte(v.valableDu)}`;

/** Version valable à une date AAAA-MM-JJ, bornes comprises (fin absente : sans fin). */
export function versionEnVigueur<T extends Pick<VersionTaxe, 'valableDu' | 'valableAu'>>(versions: readonly T[], date: string): T | undefined {
  return versions.find((v) => v.valableDu <= date && (v.valableAu === null || date <= v.valableAu));
}

/** « 17,5 % + 10 % de centimes additionnels », ou null pour un taux simple. */
export const decomposition = (v: VersionTaxe): string | null =>
  v.tauxPrincipal !== null && v.tauxAdditionnel !== null ? `${v.tauxPrincipal} % + ${v.tauxAdditionnel} % de centimes additionnels` : null;

const simplifier = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Filtre côté navigateur : sens exact, puis recherche sur le code, le libellé ou le numéro du compte de taxe (accents et majuscules ignorés). */
export function filtrerTaxes(codes: readonly CodeTaxe[], filtre: { sens: string; recherche: string }): CodeTaxe[] {
  const cherche = simplifier(filtre.recherche);
  return codes.filter(
    (c) =>
      (!filtre.sens || c.sens === filtre.sens) && (!cherche || [c.code, c.libelle, c.compteTaxe.numero].some((texte) => simplifier(texte).includes(cherche))),
  );
}

/** Taux maximal en dix-millièmes de point : 100 % = 1 000 000, 19,25 % = 192 500 (même échelle que l'API Finance). */
export const TAUX_MAX = 1_000_000;

/** « 19,25 » ou « 5.5 » → dix-millièmes de point ; `null` si illisible (signe, « % », plus de quatre décimales) ou au-delà de 100 %. */
export function tauxEnDixMilliemes(taux: string): number | null {
  const m = /^(\d{1,3})(?:[,.](\d{1,4}))?$/.exec(taux.trim());
  if (!m) return null;
  const valeur = Number(m[1]) * 10_000 + Number((m[2] ?? '').padEnd(4, '0'));
  return valeur > TAUX_MAX ? null : valeur;
}

/**
 * Taxe d'une base au taux donné, arrondie au franc à la moitié supérieure, calculée en entiers (BigInt) : le même calcul que l'API
 * (`montantTaxe` du module taxes), sans erreur de virgule flottante. `null` si le taux est illisible ou la base invalide.
 */
export function montantTaxe(base: number, taux: string): number | null {
  const t = tauxEnDixMilliemes(taux);
  if (t === null || !Number.isSafeInteger(base) || base < 0) return null;
  const n = BigInt(base) * BigInt(t);
  const d = BigInt(TAUX_MAX);
  return Number((2n * n + d) / (2n * d));
}

/** Codes qu'on peut appliquer à une pièce : actifs, avec un taux valable à sa date. */
export const codesSaisissables = (codes: readonly CodeTaxe[]): CodeTaxe[] => codes.filter((c) => c.actif && c.tauxEnVigueur !== null);

// ---------------------------------------------------------------- tenue par le responsable financier (R1e-3, D121) et tolérance (D122)

/** Droit de tenue des codes de taxe : créer un code, ajouter un taux daté, désactiver ou réactiver, régler la tolérance. */
export const DROIT_TENIR_TAXES = 'finance.taxes.manage';

/** Taux daté saisi à l'écran : un taux simple, ou un taux principal avec ses centimes additionnels. Dates AAAA-MM-JJ. */
export interface SaisieVersion {
  decompose: boolean;
  taux: string;
  tauxPrincipal: string;
  tauxAdditionnel: string;
  valableDu: string;
  valableAu: string;
}

/** Nouveau code saisi à l'écran ; comptes donnés par leur numéro. */
export interface SaisieNouveauCode {
  code: string;
  libelle: string;
  sens: Sens | '';
  compteTaxe: string;
  compteMiroir: string;
  compteAttente: string;
  exigibilite: Exigibilite | '';
  rubrique: string;
  prixTtc: boolean;
  version: SaisieVersion;
}

export const versionVide = (valableDu = aujourdhui()): SaisieVersion => ({
  decompose: false,
  taux: '',
  tauxPrincipal: '',
  tauxAdditionnel: '',
  valableDu,
  valableAu: '',
});

export const nouveauCodeVide = (): SaisieNouveauCode => ({
  code: '',
  libelle: '',
  sens: '',
  compteTaxe: '',
  compteMiroir: '',
  compteAttente: '',
  exigibilite: '',
  rubrique: '',
  prixTtc: false,
  version: versionVide(),
});

/** Corps d'un taux daté envoyé à l'API. */
export interface CorpsVersion {
  taux: string | null;
  tauxPrincipal: string | null;
  tauxAdditionnel: string | null;
  valableDu: string;
  valableAu: string | null;
}

/** Corps d'un nouveau code envoyé à l'API. */
export interface CorpsNouveauCode extends CorpsVersion {
  code: string;
  libelle: string;
  sens: Sens;
  compteTaxe: string;
  compteMiroir: string | null;
  compteAttente: string | null;
  exigibilite: Exigibilite | null;
  rubrique: string | null;
  prixTtc: boolean;
}

const ou = (texte: string): string | null => (texte.trim() === '' ? null : texte.trim());

/** Premiers contrôles d'un taux daté à l'écran ; l'API refait tous les contrôles (taux, dates, clôture, pièces validées). */
export function corpsVersion(s: SaisieVersion): { ok: true; corps: CorpsVersion } | { ok: false; erreurs: string[] } {
  const erreurs: string[] = [];
  if (s.decompose) {
    if (tauxEnDixMilliemes(s.tauxPrincipal.trim()) === null || tauxEnDixMilliemes(s.tauxAdditionnel.trim()) === null)
      erreurs.push('Taux principal et centimes additionnels : deux pourcentages de 0 à 100, quatre décimales au plus.');
  } else if (s.taux.trim() === '') erreurs.push('Le taux est obligatoire.');
  else if (tauxEnDixMilliemes(s.taux.trim()) === null) erreurs.push('Le taux est un pourcentage de 0 à 100, quatre décimales au plus.');
  if (!dateValide(s.valableDu)) erreurs.push('La date de début est obligatoire et réelle.');
  if (s.valableAu && !dateValide(s.valableAu)) erreurs.push('La date de fin est une date réelle.');
  if (dateValide(s.valableDu) && dateValide(s.valableAu) && s.valableAu < s.valableDu) erreurs.push('La date de fin précède la date de début.');
  if (erreurs.length) return { ok: false, erreurs };
  return {
    ok: true,
    corps: {
      taux: s.decompose ? null : s.taux.trim(),
      tauxPrincipal: s.decompose ? s.tauxPrincipal.trim() : null,
      tauxAdditionnel: s.decompose ? s.tauxAdditionnel.trim() : null,
      valableDu: s.valableDu,
      valableAu: ou(s.valableAu),
    },
  };
}

/** Premiers contrôles d'un nouveau code à l'écran : code en majuscules, champs vides envoyés à null. */
export function corpsNouveauCode(s: SaisieNouveauCode): { ok: true; corps: CorpsNouveauCode } | { ok: false; erreurs: string[] } {
  const erreurs: string[] = [];
  const code = s.code.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{0,11}$/.test(code)) erreurs.push('Le code compte de 1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ ».');
  if (!s.libelle.trim()) erreurs.push('Le libellé est obligatoire.');
  if (!s.sens) erreurs.push('Choisissez le sens de la taxe.');
  if (!s.compteTaxe) erreurs.push('Choisissez le compte de taxe.');
  if (s.sens === 'POUR_COMPTE' && !s.compteMiroir) erreurs.push('Une taxe « pour compte » a un compte miroir.');
  if (s.compteAttente && s.compteAttente === s.compteTaxe) erreurs.push('Le compte d’attente est distinct du compte de taxe.');
  const version = corpsVersion(s.version);
  if (!version.ok) erreurs.push(...version.erreurs);
  if (erreurs.length || !version.ok || !s.sens) return { ok: false, erreurs };
  return {
    ok: true,
    corps: {
      code,
      libelle: s.libelle.trim(),
      sens: s.sens,
      compteTaxe: s.compteTaxe,
      compteMiroir: ou(s.compteMiroir),
      compteAttente: ou(s.compteAttente),
      exigibilite: s.exigibilite || null,
      rubrique: ou(s.rubrique),
      prixTtc: s.prixTtc,
      ...version.corps,
    },
  };
}

const t = (dossierId: string) => `/dossiers/${encodeURIComponent(dossierId)}`;

export const creerCodeTaxe = (dossierId: string, corps: CorpsNouveauCode): Promise<CodeTaxe> =>
  api<CodeTaxe>(`${t(dossierId)}/taxes`, { method: 'POST', body: corps });

export const ajouterVersionTaxe = (dossierId: string, codeId: string, corps: CorpsVersion): Promise<CodeTaxe> =>
  api<CodeTaxe>(`${t(dossierId)}/taxes/${encodeURIComponent(codeId)}/versions`, { method: 'POST', body: corps });

export const changerEtatCode = (dossierId: string, codeId: string, actif: boolean): Promise<CodeTaxe> =>
  api<CodeTaxe>(`${t(dossierId)}/taxes/${encodeURIComponent(codeId)}/etat`, { method: 'PUT', body: { actif } });

/** Tolérance de la taxe d'un dossier, en francs (D122 : 1 F au départ, de 0 à 10 F). */
export interface ToleranceTaxe {
  dossierId: string;
  tolerance: number;
}

export const TOLERANCE_MAX = 10;

export const lireTolerance = (dossierId: string): Promise<ToleranceTaxe> => api<ToleranceTaxe>(`${t(dossierId)}/tolerance-taxe`);

export const reglerTolerance = (dossierId: string, tolerance: number): Promise<ToleranceTaxe> =>
  api<ToleranceTaxe>(`${t(dossierId)}/tolerance-taxe`, { method: 'PUT', body: { tolerance } });

/** Tolérance saisie : un entier de 0 à 10, ou null. */
export const lireToleranceSaisie = (texte: string): number | null => {
  if (!/^\d{1,2}$/.test(texte.trim())) return null;
  const n = Number(texte.trim());
  return n <= TOLERANCE_MAX ? n : null;
};

/** Message d'une erreur d'écriture : celui du serveur pour un refus métier (400, 404, 409), sinon un message générique. */
export const messageTenue = (error: unknown, defaut: string): string =>
  error instanceof ApiError && [400, 403, 404, 409].includes(error.status) && error.message ? error.message : defaut;

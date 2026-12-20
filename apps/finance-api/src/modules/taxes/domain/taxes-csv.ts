/**
 * Lecture du classeur des codes de taxe au format CSV (R1e-1, D118 option B), avant tout accès à la base. Fonctions pures : le
 * fichier est lu en entier et la moindre erreur refuse tout l'import.
 *
 * **Une ligne par version datée** : un code à deux taux successifs occupe deux lignes, aux caractéristiques identiques. Colonnes
 * reconnues par leur titre, quelle que soit leur place (accents, majuscules et apostrophes ignorés) :
 * - obligatoires : « Code » (ou « Code de taxe »), « Libellé » (ou « Désignation »), « Sens », « Compte de taxe », « Valable du »,
 *   et un taux : « Taux » (ou « Taux appliqué »), ou « Taux principal » avec « Centimes additionnels » (ou « Taux additionnel ») ;
 * - facultatives : « Compte miroir », « Compte d'attente », « Exigibilité », « Prix TTC », « Rubrique » (ou « Rubrique de
 *   déclaration »), « Valable au », « Actif ».
 * Les autres colonnes sont ignorées. Séparateur « ; » ou « , », détecté sur la ligne de titres.
 */
import { decouperCsv } from '@investally/noyau';
import { lireTaux, tauxCompose } from './taux';

export type Sens = 'VENTE' | 'ACHAT' | 'POUR_COMPTE' | 'RETENUE';
export type Exigibilite = 'LIVRAISON' | 'ENCAISSEMENT' | 'DEDOUANEMENT';

/** Une version datée telle que lue (taux en dix-millièmes de point, dates AAAA-MM-JJ). */
export interface VersionLue {
  /** Rang de la ligne dans le fichier (titres = ligne 1), pour les messages d'erreur. */
  ligne: number;
  taux: number;
  tauxPrincipal: number | null;
  tauxAdditionnel: number | null;
  valableDu: string;
  valableAu: string | null;
}

/** Caractéristiques d'un code, identiques sur toutes ses lignes ; les comptes sont des numéros du plan. */
export interface CaracteristiquesCode {
  code: string;
  libelle: string;
  sens: Sens;
  compteTaxe: string;
  compteMiroir: string | null;
  compteAttente: string | null;
  exigibilite: Exigibilite | null;
  prixTtc: boolean;
  rubrique: string | null;
  actif: boolean;
}

export interface CodeLu extends CaracteristiquesCode {
  /** Première ligne du code dans le fichier. */
  ligne: number;
  /** Triées par date de début. */
  versions: VersionLue[];
}

export interface LectureTaxes {
  codes: CodeLu[];
  erreurs: string[];
}

export const LIBELLE_MAX = 200;
export const RUBRIQUE_MAX = 30;
export const LIGNES_MAX = 2000;

const normaliser = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

type Champ =
  | 'code'
  | 'libelle'
  | 'sens'
  | 'compteTaxe'
  | 'valableDu'
  | 'taux'
  | 'tauxPrincipal'
  | 'tauxAdditionnel'
  | 'compteMiroir'
  | 'compteAttente'
  | 'exigibilite'
  | 'prixTtc'
  | 'rubrique'
  | 'valableAu'
  | 'actif';

const COLONNES: Record<string, Champ> = {
  code: 'code',
  'code de taxe': 'code',
  libelle: 'libelle',
  designation: 'libelle',
  sens: 'sens',
  'compte de taxe': 'compteTaxe',
  'valable du': 'valableDu',
  taux: 'taux',
  'taux applique': 'taux',
  'taux principal': 'tauxPrincipal',
  'centimes additionnels': 'tauxAdditionnel',
  'taux additionnel': 'tauxAdditionnel',
  'compte miroir': 'compteMiroir',
  'compte d attente': 'compteAttente',
  exigibilite: 'exigibilite',
  'prix ttc': 'prixTtc',
  rubrique: 'rubrique',
  'rubrique de declaration': 'rubrique',
  'valable au': 'valableAu',
  actif: 'actif',
};

const SENS: Record<string, Sens> = { vente: 'VENTE', achat: 'ACHAT', 'pour compte': 'POUR_COMPTE', retenue: 'RETENUE' };
const EXIGIBILITES: Record<string, Exigibilite> = { livraison: 'LIVRAISON', encaissement: 'ENCAISSEMENT', dedouanement: 'DEDOUANEMENT' };
export const CODE_TAXE = /^[A-Z0-9][A-Z0-9_-]{0,11}$/;

/** Date réelle « JJ/MM/AAAA » ou « AAAA-MM-JJ » → « AAAA-MM-JJ » ; null sinon (31/02 refusé). */
export function lireDate(texte: string): string | null {
  const t = texte.trim();
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t) ?? null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  const [annee, mois, jour] = m ? [m[3], m[2], m[1]] : iso ? [iso[1], iso[2], iso[3]] : [];
  if (!annee) return null;
  const date = new Date(Date.UTC(Number(annee), Number(mois) - 1, Number(jour)));
  const lue = `${annee}-${mois}-${jour}`;
  return date.toISOString().slice(0, 10) === lue ? lue : null;
}

interface Periode {
  valableDu: string;
  valableAu: string | null;
}

/** Deux périodes, bornes comprises (fin absente = sans fin), ont-elles au moins un jour en commun ? */
export const chevauchent = (a: Periode, b: Periode): boolean => a.valableDu <= (b.valableAu ?? '9999-12-31') && b.valableDu <= (a.valableAu ?? '9999-12-31');

/** Version valable à une date AAAA-MM-JJ, bornes comprises ; undefined si aucune. */
export function versionEnVigueur<T extends Periode>(versions: readonly T[], date: string): T | undefined {
  return versions.find((v) => v.valableDu <= date && (v.valableAu === null || date <= v.valableAu));
}

function oui(valeur: string, parDefaut: boolean): boolean | null {
  const v = normaliser(valeur);
  if (v === '') return parDefaut;
  if (v === 'oui' || v === 'o') return true;
  if (v === 'non' || v === 'n') return false;
  return null;
}

/** Lit le fichier ; chaque erreur cite son numéro de ligne. Les comptes sont contrôlés contre la longueur des numéros du dossier. */
export function lireTaxesCsv(texte: string, longueurComptes: number): LectureTaxes {
  const propre = texte.replace(/^\uFEFF/, '');
  const premiere = propre.split(/\r?\n/, 1)[0] ?? '';
  const separateur = premiere.split(';').length >= premiere.split(',').length ? ';' : ',';
  const [titres = [], ...corps] = decouperCsv(propre, separateur);
  const index = new Map<Champ, number>();
  titres.forEach((titre, i) => {
    const champ = COLONNES[normaliser(titre)];
    if (champ && !index.has(champ)) index.set(champ, i);
  });
  const obligatoires: [Champ, string][] = [
    ['code', '« Code »'],
    ['libelle', '« Libellé »'],
    ['sens', '« Sens »'],
    ['compteTaxe', '« Compte de taxe »'],
    ['valableDu', '« Valable du »'],
  ];
  const manquantes = obligatoires.filter(([champ]) => !index.has(champ)).map(([, nom]) => nom);
  if (!index.has('taux') && !(index.has('tauxPrincipal') && index.has('tauxAdditionnel')))
    manquantes.push('« Taux » (ou « Taux principal » et « Centimes additionnels »)');
  if (manquantes.length) return { codes: [], erreurs: [`Colonnes introuvables sur la première ligne : ${manquantes.join(', ')}`] };

  const erreurs: string[] = [];
  const lignes = corps.map((cellules, i) => ({ cellules, rang: i + 2 })).filter(({ cellules }) => cellules.some((c) => c.trim() !== ''));
  if (lignes.length > LIGNES_MAX) return { codes: [], erreurs: [`Plus de ${LIGNES_MAX} lignes : fichier refusé`] };

  const codes = new Map<string, CodeLu>();
  for (const { cellules, rang } of lignes) {
    const cell = (champ: Champ) => (index.has(champ) ? (cellules[index.get(champ)!] ?? '').trim() : '');
    const nbErreurs = erreurs.length;
    const err = (message: string) => erreurs.push(`Ligne ${rang} : ${message}`);

    const code = cell('code').toUpperCase();
    if (!CODE_TAXE.test(code)) err(`code « ${cell('code')} » invalide (1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ »)`);
    const libelle = cell('libelle');
    if (libelle === '') err('libellé vide');
    else if (libelle.length > LIBELLE_MAX) err(`libellé de plus de ${LIBELLE_MAX} caractères`);
    const sens = SENS[normaliser(cell('sens'))];
    if (!sens) err(`sens « ${cell('sens')} » inconnu (vente, achat, pour compte ou retenue)`);
    const exigibiliteLue = cell('exigibilite');
    const exigibilite = exigibiliteLue === '' ? null : (EXIGIBILITES[normaliser(exigibiliteLue)] ?? undefined);
    if (exigibilite === undefined) err(`exigibilité « ${exigibiliteLue} » inconnue (livraison, encaissement ou dédouanement)`);

    const compte = (champ: Champ, nom: string, obligatoire: boolean): string | null => {
      const numero = cell(champ);
      if (numero === '') {
        if (obligatoire) err(`${nom} manquant`);
        return null;
      }
      if (!/^[0-9]+$/.test(numero) || numero.length !== longueurComptes) err(`${nom} « ${numero} » invalide (${longueurComptes} chiffres)`);
      return numero;
    };
    const compteTaxe = compte('compteTaxe', 'compte de taxe', true) ?? '';
    const compteMiroir = compte('compteMiroir', 'compte miroir', false);
    const compteAttente = compte('compteAttente', 'compte d’attente', false);
    if (sens === 'POUR_COMPTE' && compteMiroir === null) err('une taxe « pour compte » demande un compte miroir');
    if (compteAttente !== null && compteAttente === compteTaxe) err('le compte d’attente doit être distinct du compte de taxe');

    const prixTtc = oui(cell('prixTtc'), false);
    if (prixTtc === null) err('« Prix TTC » doit valoir Oui ou Non');
    const actif = oui(cell('actif'), true);
    if (actif === null) err('« Actif » doit valoir Oui ou Non');
    const rubrique = cell('rubrique') || null;
    if (rubrique && rubrique.length > RUBRIQUE_MAX) err(`rubrique de plus de ${RUBRIQUE_MAX} caractères`);

    const valableDu = lireDate(cell('valableDu'));
    if (!valableDu) err(`date de début « ${cell('valableDu')} » invalide (JJ/MM/AAAA ou AAAA-MM-JJ)`);
    const valableAu = cell('valableAu') === '' ? null : lireDate(cell('valableAu'));
    if (cell('valableAu') !== '' && !valableAu) err(`date de fin « ${cell('valableAu')} » invalide (JJ/MM/AAAA ou AAAA-MM-JJ)`);
    if (valableDu && valableAu && valableAu < valableDu) err('la date de fin précède la date de début');

    let taux: number | null = null;
    let tauxPrincipal: number | null = null;
    let tauxAdditionnel: number | null = null;
    if (cell('tauxPrincipal') !== '' || cell('tauxAdditionnel') !== '') {
      tauxPrincipal = lireTaux(cell('tauxPrincipal'));
      tauxAdditionnel = lireTaux(cell('tauxAdditionnel'));
      if (tauxPrincipal === null || tauxAdditionnel === null)
        err('taux principal et centimes additionnels : deux pourcentages de 0 à 100, quatre décimales au plus');
      else {
        taux = tauxCompose(tauxPrincipal, tauxAdditionnel);
        if (cell('taux') !== '' && lireTaux(cell('taux')) !== taux)
          err(`le taux « ${cell('taux')} » ne correspond pas au taux principal et aux centimes additionnels`);
      }
    } else {
      taux = lireTaux(cell('taux'));
      if (taux === null) err(`taux « ${cell('taux')} » invalide (pourcentage de 0 à 100, quatre décimales au plus)`);
    }

    if (erreurs.length > nbErreurs || !sens || exigibilite === undefined || taux === null || !valableDu) continue;
    const caracteristiques: CaracteristiquesCode = {
      code,
      libelle,
      sens,
      compteTaxe,
      compteMiroir,
      compteAttente,
      exigibilite,
      prixTtc: prixTtc ?? false,
      rubrique,
      actif: actif ?? true,
    };
    const version: VersionLue = { ligne: rang, taux, tauxPrincipal, tauxAdditionnel, valableDu, valableAu };
    const deja = codes.get(code);
    if (!deja) {
      codes.set(code, { ...caracteristiques, ligne: rang, versions: [version] });
      continue;
    }
    const { ligne: premiereLigne, versions, ...enregistrees } = deja;
    if (JSON.stringify(enregistrees) !== JSON.stringify(caracteristiques)) {
      err(
        `les caractéristiques du code ${code} diffèrent de celles de la ligne ${premiereLigne} (seuls le taux et les dates changent d’une version à l’autre)`,
      );
      continue;
    }
    const recouverte = versions.find((v) => chevauchent(v, version));
    if (recouverte) err(`la version du code ${code} recouvre celle de la ligne ${recouverte.ligne} (deux versions ne sont jamais valables le même jour)`);
    else versions.push(version);
  }

  const lus = [...codes.values()].map((c) => ({ ...c, versions: [...c.versions].sort((a, b) => a.valableDu.localeCompare(b.valableDu)) }));
  if (lus.length === 0 && erreurs.length === 0) erreurs.push('Aucun code de taxe dans le fichier');
  return { codes: erreurs.length ? [] : lus, erreurs };
}

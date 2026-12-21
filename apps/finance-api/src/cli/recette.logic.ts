/**
 * Pile de recette de la Finance (D132) : logique pure des commandes d'installation, de chargement des écritures du RAF et de
 * comparaison de la balance. Aucun accès à la base ici : les commandes s'en chargent.
 */

const valeur = (args: readonly string[], nom: string): string | null => args.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const dateValide = (d: string): boolean => DATE.test(d) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);

export interface ArgumentsInstallation {
  raisonSociale: string;
  exercice: number;
}

/** `--raison-sociale=<nom> --exercice=<AAAA>` : la société de tête et son premier exercice (civil, D101). */
export function lireArgumentsInstallation(args: readonly string[]): ArgumentsInstallation {
  const raisonSociale = (valeur(args, 'raison-sociale') ?? '').trim().replace(/\s+/g, ' ');
  if (raisonSociale.length < 2 || raisonSociale.length > 200) throw new Error('--raison-sociale=<nom de la société, 2 à 200 caractères> est obligatoire');
  const annee = valeur(args, 'exercice') ?? '';
  if (!/^\d{4}$/.test(annee) || Number(annee) < 2000 || Number(annee) > 2100) throw new Error('--exercice=<année du premier exercice, AAAA> est obligatoire');
  return { raisonSociale, exercice: Number(annee) };
}

/** `--dossier=<id>` obligatoire. */
export function lireDossier(args: readonly string[]): string {
  const dossier = valeur(args, 'dossier');
  if (!dossier || !UUID.test(dossier)) throw new Error('--dossier=<identifiant de la société> est obligatoire');
  return dossier;
}

export interface ArgumentsChargement {
  fichier: string;
  dossier: string;
  auteur: string;
}

/** `--fichier=<écritures CSV> --dossier=<id> --auteur=<identifiant du compte>` : les écritures deviennent des brouillons de l'auteur. */
export function lireArgumentsChargement(args: readonly string[]): ArgumentsChargement {
  const fichier = valeur(args, 'fichier');
  if (!fichier) throw new Error('--fichier=<écritures au format CSV> est obligatoire');
  const auteur = valeur(args, 'auteur');
  if (!auteur || !UUID.test(auteur)) throw new Error('--auteur=<identifiant du compte qui porte les brouillons> est obligatoire');
  return { fichier, dossier: lireDossier(args), auteur };
}

export type ModeComparaison = 'mouvements' | 'soldes';

export interface ArgumentsComparaison {
  dossier: string;
  attendu: string;
  au: string;
  brouillons: boolean;
  mode: ModeComparaison;
  sortie: string | null;
}

/**
 * `--dossier=<id> --attendu=<balance CSV> --au=<AAAA-MM-JJ> [--brouillons] [--mode=mouvements|soldes] [--sortie=<rapport CSV>]`.
 * Mouvements : total des débits et des crédits de chaque compte, du début de l'exercice à la date. Soldes : solde débiteur ou créditeur.
 */
export function lireArgumentsComparaison(args: readonly string[]): ArgumentsComparaison {
  const attendu = valeur(args, 'attendu');
  if (!attendu) throw new Error('--attendu=<balance attendue au format CSV> est obligatoire');
  const au = valeur(args, 'au') ?? '';
  if (!dateValide(au)) throw new Error('--au=<date de fin de la balance, AAAA-MM-JJ> est obligatoire');
  const mode = valeur(args, 'mode') ?? 'mouvements';
  if (mode !== 'mouvements' && mode !== 'soldes') throw new Error('--mode=mouvements ou --mode=soldes');
  return { dossier: lireDossier(args), attendu, au, brouillons: args.includes('--brouillons'), mode, sortie: valeur(args, 'sortie') };
}

export interface LigneAttendue {
  compte: string;
  debit: number;
  credit: number;
}

/**
 * Balance attendue du RAF : `compte;debit;credit` (séparateur « ; », francs entiers, colonnes vides = 0). En mode soldes, un compte a
 * un solde débiteur ou créditeur, pas les deux. Les erreurs portent le numéro de ligne du fichier (en-tête = ligne 1).
 */
export function lireBalanceAttendue(texte: string, mode: ModeComparaison): { lignes: LigneAttendue[]; erreurs: string[] } {
  const erreurs: string[] = [];
  const brutes = texte.replace(/^\uFEFF/, '').split(/\r?\n/);
  const entete = (brutes[0] ?? '').split(';').map((c) => c.trim().toLowerCase());
  if (entete.join(';') !== 'compte;debit;credit') return { lignes: [], erreurs: ['En-tête attendu : compte;debit;credit'] };
  const vus = new Set<string>();
  const lignes: LigneAttendue[] = [];
  brutes.slice(1).forEach((brute, i) => {
    const n = i + 2;
    if (!brute.trim()) return;
    const champs = brute.split(';').map((c) => c.trim().replace(/[\s\u00A0\u202F]/g, ''));
    if (champs.length !== 3) return void erreurs.push(`Ligne ${n} : 3 colonnes attendues.`);
    const [compte, d, c] = champs as [string, string, string];
    const montant = (t: string): number | null => (/^\d{1,15}$/.test(t || '0') ? Number(t || '0') : null);
    const debit = montant(d);
    const credit = montant(c);
    if (!/^\d{2,12}$/.test(compte)) erreurs.push(`Ligne ${n} : compte invalide.`);
    else if (vus.has(compte)) erreurs.push(`Ligne ${n} : compte ${compte} en double.`);
    if (debit === null || credit === null) erreurs.push(`Ligne ${n} : montant invalide (francs entiers).`);
    else if (mode === 'soldes' && debit > 0 && credit > 0) erreurs.push(`Ligne ${n} : un solde est débiteur ou créditeur, pas les deux.`);
    vus.add(compte);
    lignes.push({ compte, debit: debit ?? 0, credit: credit ?? 0 });
  });
  if (!lignes.length && !erreurs.length) erreurs.push('Aucun compte dans le fichier.');
  return { lignes, erreurs };
}

export interface LigneObtenue {
  compte: string;
  libelle: string;
  debit: number;
  credit: number;
}

export interface LigneComparee {
  compte: string;
  libelle: string;
  attenduDebit: number;
  attenduCredit: number;
  obtenuDebit: number;
  obtenuCredit: number;
  ecartDebit: number;
  ecartCredit: number;
  /** Écart sur le solde net (débit moins crédit), obtenu moins attendu. */
  ecartSolde: number;
}

export interface Comparaison {
  lignes: LigneComparee[];
  /** Comptes en écart, dans l'ordre des numéros. */
  ecarts: LigneComparee[];
  totaux: { attenduDebit: number; attenduCredit: number; obtenuDebit: number; obtenuCredit: number };
}

/** Compte par compte, au franc près ; un compte absent d'un côté vaut zéro de ce côté. */
export function comparerBalance(attendue: readonly LigneAttendue[], obtenue: readonly LigneObtenue[]): Comparaison {
  const comptes = [...new Set([...attendue.map((l) => l.compte), ...obtenue.map((l) => l.compte)])].sort();
  const lignes = comptes.map((compte): LigneComparee => {
    const a = attendue.find((l) => l.compte === compte);
    const o = obtenue.find((l) => l.compte === compte);
    const attenduDebit = a?.debit ?? 0;
    const attenduCredit = a?.credit ?? 0;
    const obtenuDebit = o?.debit ?? 0;
    const obtenuCredit = o?.credit ?? 0;
    return {
      compte,
      libelle: o?.libelle ?? '',
      attenduDebit,
      attenduCredit,
      obtenuDebit,
      obtenuCredit,
      ecartDebit: obtenuDebit - attenduDebit,
      ecartCredit: obtenuCredit - attenduCredit,
      ecartSolde: obtenuDebit - obtenuCredit - (attenduDebit - attenduCredit),
    };
  });
  const total = (f: (l: LigneComparee) => number) => lignes.reduce((s, l) => s + f(l), 0);
  return {
    lignes,
    ecarts: lignes.filter((l) => l.ecartDebit !== 0 || l.ecartCredit !== 0),
    totaux: {
      attenduDebit: total((l) => l.attenduDebit),
      attenduCredit: total((l) => l.attenduCredit),
      obtenuDebit: total((l) => l.obtenuDebit),
      obtenuCredit: total((l) => l.obtenuCredit),
    },
  };
}

/** Rapport CSV (annexe B de la séance) : une ligne par compte, écarts compris. Le libellé vient du plan de la société. */
export function rapportCsv(c: Comparaison): string {
  const champ = (t: string) => (/[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
  const lignes = c.lignes.map((l) =>
    [l.compte, champ(l.libelle), l.attenduDebit, l.attenduCredit, l.obtenuDebit, l.obtenuCredit, l.ecartDebit, l.ecartCredit, l.ecartSolde].join(';'),
  );
  return ['compte;libelle;debit_attendu;credit_attendu;debit_obtenu;credit_obtenu;ecart_debit;ecart_credit;ecart_solde', ...lignes].join('\n') + '\n';
}

const f = (n: number) => n.toLocaleString('fr-FR').replace(/[\u00A0\u202F]/g, ' ');

/** Résumé pour la console, sans libellé de compte (il peut nommer un tiers). */
export function lignesDuBilanComparaison(c: Comparaison, mode: ModeComparaison, brouillons: number | null): string[] {
  const portee = brouillons === null ? 'pièces validées seulement' : `édition provisoire, ${brouillons} brouillon(s) compris`;
  const tete = `Balance comparée (${mode}, ${portee}) : ${c.lignes.length} compte(s), ${c.ecarts.length} en écart.`;
  const totaux = `Totaux attendus ${f(c.totaux.attenduDebit)} / ${f(c.totaux.attenduCredit)} ; obtenus ${f(c.totaux.obtenuDebit)} / ${f(c.totaux.obtenuCredit)}.`;
  if (!c.ecarts.length) return [tete, totaux, '✔ Identique au franc près.'];
  return [
    tete,
    totaux,
    ...c.ecarts
      .slice(0, 30)
      .map((l) => `  ✘ ${l.compte} : débit ${l.ecartDebit >= 0 ? '+' : ''}${f(l.ecartDebit)}, crédit ${l.ecartCredit >= 0 ? '+' : ''}${f(l.ecartCredit)}`),
    ...(c.ecarts.length > 30 ? [`  … et ${c.ecarts.length - 30} autre(s), voir le rapport`] : []),
  ];
}

import type { BilanImport } from '../modules/plan-comptable';

/** Dossier de démonstration des piles locales (R1b-1, D109) : fictif, jamais créé en production. */
export const DOSSIER_DEMO = {
  raisonSociale: 'Investally (démonstration)',
  pays: 'CM',
  zone: 'CEMAC',
  devise: 'XAF',
  longueurComptes: 6,
} as const;

/** Exercice civil de l'année donnée (exercices contigus, D101). */
export const exerciceCivil = (annee: number) => ({ debut: new Date(Date.UTC(annee, 0, 1)), fin: new Date(Date.UTC(annee, 11, 31)) });

/** Refuse la production : le dossier de démonstration et le plan provisoire sont réservés aux piles locales (D109). */
export function refuserProduction(quoi: string, env: NodeJS.ProcessEnv = process.env): void {
  if ((env.NODE_ENV ?? 'development') === 'production') throw new Error(`${quoi} : interdit en production (D109)`);
}

/** Refuse une base qui n'est pas sur cette machine. */
export function refuserBaseDistante(env: NodeJS.ProcessEnv = process.env): void {
  let hote = '';
  try {
    hote = new URL(env.DATABASE_URL ?? '').hostname;
  } catch {
    throw new Error('DATABASE_URL absente ou illisible : impossible de vérifier que la base est locale');
  }
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(hote)) throw new Error(`Base « ${hote} » refusée : réservé aux bases locales`);
}

export interface ArgumentsImport {
  fichier: string;
  dossier: string | null;
  provisoire: boolean;
}

/** `--fichier=<chemin> [--dossier=<id>] --provisoire`. Sans `--provisoire`, l'import est refusé tant que la pièce P1 n'est pas validée. */
export function lireArguments(args: readonly string[]): ArgumentsImport {
  const valeur = (nom: string) => args.find((a) => a.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? null;
  const fichier = valeur('fichier');
  if (!fichier) throw new Error('--fichier=<chemin du plan au format CSV> est obligatoire');
  const provisoire = args.includes('--provisoire');
  if (!provisoire) {
    throw new Error(
      "--provisoire est obligatoire : le seul plan disponible est le plan rapproché, non validé (D109). L'import du plan validé (pièce P1) viendra avec son lot.",
    );
  }
  return { fichier, dossier: valeur('dossier'), provisoire };
}

/** Lignes du bilan d'import, sans libellé ni contenu du fichier. */
export function lignesDuBilan(bilan: BilanImport): string[] {
  if (bilan.erreurs.length)
    return [
      'Import refusé, rien n’a changé :',
      ...bilan.erreurs.slice(0, 50).map((e) => `  ${e}`),
      ...(bilan.erreurs.length > 50 ? [`  … et ${bilan.erreurs.length - 50} autres`] : []),
    ];
  const absents = bilan.absents.length ? `, ${bilan.absents.length} absent(s) du fichier laissé(s) tel(s) quel(s)` : '';
  return [`Plan de comptes provisoire importé : ${bilan.crees} créé(s), ${bilan.modifies} modifié(s), ${bilan.inchanges} inchangé(s)${absents}.`];
}

import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

/**
 * Lecture du code source par les tests qui vérifient le contenu d'un fichier (jet RH, 2026-12-03).
 * L'ensemble générique de l'interface a été déplacé dans le paquet partagé `packages/ui` ; les anciens chemins de `apps/web`
 * ne contiennent plus qu'un renvoi (`export … from '@investally/ui/…'`). Ce lecteur suit le renvoi pour que les tests
 * vérifient toujours le vrai code. À retirer quand les renvois seront supprimés (dette du jet RH).
 */
const WEB = resolve(__dirname, '..', '..');
const UI = resolve(WEB, '..', '..', 'packages', 'ui');

/** Fichiers déplacés sans renvoi (feuilles de style importées directement par `app/globals.css`). */
const MOVED: Record<string, string> = { 'app/tokens.css': 'styles/tokens.css', 'app/theme.css': 'styles/theme.css' };

/** Vrai si le fichier ne fait que renvoyer vers le paquet partagé (lignes de commentaire mises à part). */
const isForward = (text: string): boolean =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'))
    .every((l) => /^export .* from '@investally\/ui\//.test(l));

/** Chemin réel d'un fichier source de l'interface (absolu, ou relatif à `apps/web`). */
export function sourcePath(path: string): string {
  const absolute = resolve(WEB, path);
  const moved = MOVED[relative(WEB, absolute).split(sep).join('/')];
  if (moved) return join(UI, moved);
  if (!existsSync(absolute)) return absolute;
  const text = readFileSync(absolute, 'utf8');
  const target = /from '@investally\/ui\/([^']+)'/.exec(text)?.[1];
  if (!target || !isForward(text)) return absolute;
  const found = ['.ts', '.tsx'].map((ext) => join(UI, target + ext)).find((p) => existsSync(p));
  return found ?? absolute;
}

/** Contenu du fichier source réel (suit les renvois vers `packages/ui`). */
export const readSource = (path: string): string => readFileSync(sourcePath(path), 'utf8');

/**
 * Vue compacte d'un source, insensible à la mise en forme de Prettier (D209) : lignes jointes, espaces autour du texte JSX retirés,
 * parenthèses d'un bloc JSX conditionnel retirées. Pour les tests qui cherchent un texte ou une balise, pas pour ceux qui lisent la mise en page.
 */
export const compact = (text: string): string =>
  text
    .replace(/\s*\n\s*/g, ' ')
    .replace(/&& \(\s*</g, '&& <')
    .replace(/>\s+(?=[^\s<{])/g, '>')
    .replace(/(?<=[^\s>}])\s+<\//g, '</');

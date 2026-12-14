// Empreinte du code source d'une application, pour savoir si sa compilation locale est à jour (plateformes-local.mjs).
// Calculée sur le contenu des fichiers (pas sur leur date : un changement de branche qui ramène le même code ne force pas de
// recompilation), en écartant ce qui est produit ou installé : node_modules, dist, dossiers de construction de Next.js.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const IGNORES = new Set(['node_modules', 'dist', 'coverage', 'test', '.turbo']);
const ignore = (name) => IGNORES.has(name) || name.startsWith('.next') || name.endsWith('.tsbuildinfo') || name === 'next-env.d.ts';

/** Fichiers suivis sous `chemin` (fichier ou dossier), triés, avec leur chemin relatif à `racine`. */
export function fichiersSources(racine, chemin) {
  const complet = join(racine, chemin);
  if (!existsSync(complet)) return [];
  if (!statSync(complet).isDirectory()) return [chemin.replace(/\\/g, '/')];
  return readdirSync(complet)
    .filter((name) => !ignore(name))
    .sort()
    .flatMap((name) => fichiersSources(racine, relative(racine, join(complet, name))));
}

/** Empreinte SHA-256 des fichiers sous les chemins donnés (relatifs à `racine`) : leur liste et leur contenu. */
export function empreinteSources(racine, chemins) {
  const hash = createHash('sha256');
  for (const fichier of [...new Set(chemins.flatMap((chemin) => fichiersSources(racine, chemin)))].sort()) {
    hash.update(`${fichier}\0`);
    hash.update(readFileSync(join(racine, fichier)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { empreinteSources, fichiersSources } from './empreinte-sources.mjs';

const racine = mkdtempSync(join(tmpdir(), 'empreinte-'));
after(() => rmSync(racine, { recursive: true, force: true }));
const ecrire = (chemin, contenu) => {
  mkdirSync(join(racine, chemin, '..'), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};
ecrire('app/src/main.ts', 'export const a = 1;');
ecrire('app/package.json', '{}');
ecrire('app/node_modules/x/index.js', 'x');
ecrire('app/dist/src/main.js', 'compilé');
ecrire('app/.next-plateformes/BUILD_ID', 'id');
const empreinte = () => empreinteSources(racine, ['app', 'absent']);

describe('empreinte du code source (pile locale des plateformes)', () => {
  it('liste les sources, sans node_modules, dist ni dossier de construction Next.js', () => {
    assert.deepEqual(fichiersSources(racine, 'app'), ['app/package.json', 'app/src/main.ts']);
  });

  it('est stable tant que le code ne change pas, même si le produit de compilation change', () => {
    const avant = empreinte();
    ecrire('app/dist/src/main.js', 'recompilé');
    ecrire('app/node_modules/x/index.js', 'mis à jour');
    assert.equal(empreinte(), avant);
  });

  it('change quand un fichier source est modifié, ajouté ou supprimé', () => {
    const initiale = empreinte();
    ecrire('app/src/main.ts', 'export const a = 2;');
    const modifiee = empreinte();
    assert.notEqual(modifiee, initiale);
    ecrire('app/src/nouveau.ts', '');
    const ajoutee = empreinte();
    assert.notEqual(ajoutee, modifiee);
    rmSync(join(racine, 'app/src/nouveau.ts'));
    assert.equal(empreinte(), modifiee);
  });
});

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * EXD-15 (DDR-0013) : une fenêtre se ferme par la croix de son en-tête (et Échap), jamais par un bouton « Fermer » ;
 * « Annuler » reste permis pour renoncer à un formulaire. Le contrôle couvre toutes les applications séparées et les
 * composants communs, pas seulement la Finance.
 */
const depot = join(__dirname, '..', '..', '..');
const dossiers = [
  'apps/finance-web/app',
  'apps/finance-web/components',
  'apps/hr-web/app',
  'apps/hr-web/components',
  'apps/admin-web/app',
  'apps/admin-web/components',
  'packages/ui/components',
];
const sources = (dir: string): string[] => {
  try {
    return readdirSync(dir).flatMap((name) => {
      const chemin = join(dir, name);
      if (statSync(chemin).isDirectory()) return sources(chemin);
      return /\.tsx$/.test(name) ? [chemin] : [];
    });
  } catch {
    return [];
  }
};
const fichiers = dossiers.flatMap((d) => sources(join(depot, d)));

describe('EXD-15 : les fenêtres se ferment par la croix, sans bouton « Fermer »', () => {
  it('le contrôle lit bien les écrans des trois applications et les composants communs', () => {
    for (const app of ['apps/finance-web', 'apps/hr-web', 'apps/admin-web', 'packages/ui']) {
      expect(
        fichiers.some((f) => relative(depot, f).replace(/\\/g, '/').startsWith(app)),
        app,
      ).toBe(true);
    }
  });

  it('aucun bouton dont le texte est « Fermer », ni en dur ni dans une condition', () => {
    const fautifs = fichiers.filter((f) => {
      const source = readFileSync(f, 'utf8');
      return />\s*Fermer\s*<\/button>/.test(source) || /(?<!title=)['"`]Fermer['"`]/.test(source);
    });
    expect(fautifs.map((f) => relative(depot, f))).toEqual([]);
  });

  it('la fenêtre commune garde sa croix nommée « Fermer la fenêtre »', () => {
    const modal = readFileSync(join(depot, 'packages/ui/components/modal.tsx'), 'utf8');
    expect(modal).toContain('className="dialog-close"');
    expect(modal).toContain('aria-label="Fermer la fenêtre"');
  });

  it('une pièce validée n’a plus que ses actions ; « Annuler » reste sur un brouillon modifiable', () => {
    const page = readFileSync(join(depot, 'apps/finance-web/app/(app)/ecritures/page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(page).toContain('{modifiable && ( <button type="button" className="secondary" onClick={onClose}> Annuler </button> )}');
  });
});

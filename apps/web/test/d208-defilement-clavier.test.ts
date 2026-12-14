import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// D208 : une zone qui défile sans rien d'atteignable au clavier à l'intérieur doit l'être elle-même, et nommée (WCAG 2.1.1, règle
// axe « scrollable-region-focusable »). Relevé par les audits de la RH et de l'Administration (CPT-3), corrigé là-bas, puis ici.
const repo = join(__dirname, '..', '..', '..');
const read = (path: string) => readFileSync(join(repo, path), 'utf8');
const ZONE = /<div className="(?:overflow-x-auto|table-wrap)" tabIndex=\{0\} role="region" aria-label=/;

const CORRIGEES = [
  ['apps/web/app/(app)/hr/leave/calendar/page.tsx', 'aria-label={`Calendrier des absences de ${monthTitle}, défilement horizontal`}'],
  ['apps/web/app/(app)/admin/rights/page.tsx', 'aria-label="Permissions par rôle, défilement horizontal"'],
  ['apps/web/app/(app)/hr/presences/page.tsx', 'aria-label={`Présences de la ${title.toLowerCase()}, défilement horizontal`}'],
  ['apps/web/components/documents/documents-panel.tsx', 'aria-label="Versions du document, défilement horizontal"'],
  ['apps/web/components/appointments/appointments-panel.tsx', 'aria-label={`Rendez-vous avec ${company.name}, défilement horizontal`}'],
  ['apps/hr-web/app/(app)/presences/page.tsx', 'aria-label={`Présences de la ${title.toLowerCase()}, défilement horizontal`}'],
] as const;

/**
 * Zones défilantes du CRM laissées telles quelles : chacune contient toujours des éléments atteignables au clavier (liens, boutons,
 * champs), que le navigateur fait défiler en y amenant le focus ; axe ne les signale pas.
 */
const SANS_TABINDEX: Record<string, string> = {
  'apps/web/app/(app)/agenda/page.tsx': 'vue Mois : chaque jour est un bouton',
  'apps/web/app/(app)/opportunities/page.tsx': 'chaque carte porte des liens (entreprise, opportunité)',
  'apps/web/components/approvals/approvals-panel.tsx': 'une action par ligne',
  'apps/web/components/contacts/contacts-panel.tsx': 'une action par ligne',
  'apps/web/components/offers/offers-panel.tsx': 'une action par ligne',
  'apps/web/components/opportunities/opportunities-panel.tsx': 'un lien par ligne',
  'apps/web/components/training/attendance-sheet.tsx': 'un champ par apprenant',
  'apps/web/components/training/certification-sheet.tsx': 'un champ par apprenant',
  'apps/web/components/training/evaluation-sheet.tsx': 'un champ par apprenant',
};

const fichiers = (dir: string): string[] =>
  readdirSync(join(repo, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (name === 'node_modules' || name.startsWith('.next')) return [];
    return statSync(join(repo, path)).isDirectory() ? fichiers(path) : name.endsWith('.tsx') ? [path] : [];
  });

describe('D208 : zones défilantes atteignables au clavier', () => {
  it.each(CORRIGEES)('%s : la zone est atteignable au clavier, rôle « region » et nommée', (path, label) => {
    const source = read(path);
    expect(source).toMatch(ZONE);
    expect(source).toContain(label);
  });

  it('aucune nouvelle zone défilante du CRM sans accès clavier, hors la liste justifiée', () => {
    const fautives = [...fichiers('apps/web/app'), ...fichiers('apps/web/components')].filter((path) =>
      /<div className="[^"]*\b(?:overflow-x-auto|table-wrap)\b[^"]*"(?![^>]*tabIndex)/.test(read(path)),
    );
    expect(fautives.map((p) => relative(repo, join(repo, p)).replace(/\\/g, '/')).sort()).toEqual(Object.keys(SANS_TABINDEX).sort());
  });
});

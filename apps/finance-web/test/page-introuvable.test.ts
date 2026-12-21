import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Page introuvable : chaque application web sert la page commune en français (packages/ui), et non la page anglaise par
 * défaut de Next.js (« This page could not be found »).
 */
const depot = join(__dirname, '..', '..', '..');
const lire = (chemin: string) => readFileSync(join(depot, chemin), 'utf8').replace(/\s+/g, ' ');
const ecran = 'packages/ui/screens/not-found-screen.tsx';

describe('page introuvable commune à toutes les plateformes', () => {
  it.each(['web', 'finance-web', 'hr-web', 'admin-web'])('apps/%s sert la page commune', (app) => {
    const chemin = `apps/${app}/app/not-found.tsx`;
    expect(existsSync(join(depot, chemin)), chemin).toBe(true);
    expect(lire(chemin)).toContain("export { NotFoundScreen as default } from '@investally/ui/screens/not-found-screen';");
  });

  it('la page dit « Page introuvable » et ramène à l’accueil', () => {
    const source = lire(ecran);
    expect(source).toContain('title="Page introuvable"');
    expect(source).toContain('<Link href="/"');
    expect(source).toContain('Retour à l’accueil');
  });

  it('la page ne révèle ni l’adresse demandée ni la session', () => {
    const source = lire(ecran);
    expect(source).not.toMatch(/usePathname|useAuth|useSearchParams/);
  });
});

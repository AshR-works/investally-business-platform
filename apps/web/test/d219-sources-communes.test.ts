import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { securityHeaders } from '@investally/ui/lib/security-headers';

const repo = join(__dirname, '..', '..', '..');
const read = (path: string) => readFileSync(join(repo, path), 'utf8');
const PLATEFORMES = [
  ['web', 3000],
  ['hr-web', 3002],
  ['admin-web', 3003],
  ['finance-web', 3004],
] as const;

describe('D219 : styles et en-têtes de sécurité communs, une seule source dans @investally/ui', () => {
  it('production : politique de contenu stricte, sans unsafe-eval ni connexion à chaud', () => {
    const enTetes = Object.fromEntries(securityHeaders({ isDev: false, devPort: 3000 }).map((h) => [h.key, h.value]));
    expect(enTetes['Content-Security-Policy']).toBe(
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
    expect(enTetes).toMatchObject({
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
    });
  });

  it('développement : unsafe-eval et rechargement à chaud sur le seul port de l’application', () => {
    const csp = securityHeaders({ isDev: true, devPort: 3004 })[0].value;
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(csp).toContain("connect-src 'self' ws://127.0.0.1:3004 ws://localhost:3004;");
  });

  it.each(PLATEFORMES)('%s : en-têtes communs avec son port, aucune politique recopiée', (app, port) => {
    const config = read(`apps/${app}/next.config.ts`);
    expect(config).toContain("import { securityHeaders } from '@investally/ui/lib/security-headers';");
    expect(config).toContain(`securityHeaders({ isDev, devPort: ${port} })`);
    expect(config).toContain('headers: enTetes }');
    expect(config).not.toMatch(/const csp|Content-Security-Policy/);
  });

  it.each(PLATEFORMES)('%s : feuille globale réduite aux imports, styles communs importés après le thème', (app) => {
    const css = read(`apps/${app}/app/globals.css`);
    expect(css).toMatch(
      /@layer theme, base, legacy, components, utilities;[\s\S]*@import 'tailwindcss';[\s\S]*theme\.css';[\s\S]*@import '@investally\/ui\/styles\/ecrans-communs\.css';/,
    );
    expect(css).not.toMatch(/@layer legacy \{/);
    expect(css).toBe(read('apps/web/app/globals.css'));
  });

  it('les styles communs vivent dans la couche legacy du paquet partagé', () => {
    const commun = read('packages/ui/styles/ecrans-communs.css');
    expect(commun).toMatch(/@layer legacy \{/);
    expect(commun).toContain('::-ms-reveal');
  });
});

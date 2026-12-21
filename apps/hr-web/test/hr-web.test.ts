import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Profile } from '@investally/ui/lib/types';
import { LEAVE_PAGES } from '../lib/leave';
import { activeNav, HR_NAV, visibleNav } from '../lib/nav';

const app = join(__dirname, '..');
const ui = join(app, '..', '..', 'packages', 'ui');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.next')) return [];
    return statSync(path).isDirectory() ? files(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
const read = (path: string) => readFileSync(path, 'utf8');
const profile = (grants: [string, 'OWN' | 'TEAM' | 'ALL'][], releasedDomains?: string[]): Profile => ({
  userId: 'u1',
  email: 'a@e2e.test',
  displayName: 'A',
  roles: [],
  mfaEnrolled: true,
  releasedDomains,
  permissions: grants.map(([code, scope]) => ({ code, scope })),
});

describe('menu de l’application RH (V1, D81, D191 ; présences : D84)', () => {
  it('annuaire, personnel, organigramme, absences, présences : rien d’autre', () => {
    expect(HR_NAV.map((i) => i.id)).toEqual(['directory', 'employees', 'org-chart', 'leave', 'presences']);
  });
  it('ne reprend ni contrats ni parcours, et ne liste aucune autre plateforme', () => {
    const source = files(app)
      .filter((f) => !f.includes(`${sep}test${sep}`))
      .map(read)
      .join('\n');
    expect(source).not.toMatch(/\/hr\/(contracts|journeys)/);
    expect(source).not.toMatch(/(href|listHref)=["'`]\/(companies|offers|training|commissions|hr\/)/);
  });
  it('n’affiche que les entrées permises : un employé sans droit RH étendu ne voit pas « Personnel »', () => {
    const employee = profile([
      ['hr.directory.read', 'ALL'],
      ['hr.leave.read', 'OWN'],
      ['hr.employee.read', 'OWN'],
      ['hr.presence.read', 'OWN'],
    ]);
    expect(visibleNav(employee).map((i) => i.id)).toEqual(['directory', 'org-chart', 'leave', 'presences']);
    const hr = profile([
      ['hr.directory.read', 'ALL'],
      ['hr.leave.read', 'ALL'],
      ['hr.employee.read', 'ALL'],
      ['hr.presence.read', 'ALL'],
    ]);
    expect(visibleNav(hr).map((i) => i.id)).toEqual(['directory', 'employees', 'org-chart', 'leave', 'presences']);
    const noPresence = profile([
      ['hr.directory.read', 'ALL'],
      ['hr.leave.read', 'OWN'],
    ]);
    expect(visibleNav(noPresence).map((i) => i.id)).not.toContain('presences');
  });
  it('rien n’est proposé si le domaine RH n’est pas publié', () => {
    expect(
      visibleNav(
        profile(
          [
            ['hr.directory.read', 'ALL'],
            ['hr.leave.read', 'ALL'],
          ],
          ['iam'],
        ),
      ),
    ).toEqual([]);
  });
  it('l’entrée active est la plus précise ; l’annuaire seulement à l’accueil', () => {
    expect(activeNav(HR_NAV, '/')?.id).toBe('directory');
    expect(activeNav(HR_NAV, '/leave/approvals')?.id).toBe('leave');
    expect(activeNav(HR_NAV, '/employees/abc')?.id).toBe('employees');
    expect(activeNav(HR_NAV, '/presences')?.id).toBe('presences');
    expect(activeNav(HR_NAV, '/inconnu')).toBeUndefined();
  });
  it('les onglets des absences pointent vers les adresses de l’application RH', () => {
    for (const page of LEAVE_PAGES) expect(page.href).toMatch(/^\/leave(\/|$)/);
  });
});

describe('écrans de connexion communs', () => {
  it.each(['login', 'mfa', 'forgot-password', 'reset-password', 'invitation'])('/%s monte l’écran du paquet partagé', (route) => {
    expect(read(join(app, 'app', route, 'page.tsx'))).toMatch(/from '@investally\/ui\/screens\//);
  });
});

describe('nom de la plateforme', () => {
  it('l’application RH se nomme « Investally RH » (métadonnées, titre des pages, retour à l’accueil)', () => {
    const layout = read(join(app, 'app', 'layout.tsx'));
    expect(layout).toContain("title: 'Investally RH'");
    expect(layout).toContain('<PlatformProvider name="Investally RH" homeLabel="Annuaire" idleMinutes={180}>');
  });
});

describe('sécurité', () => {
  it('en-têtes de sécurité communs (`@investally/ui`, D219), avec son propre port de rechargement à chaud', () => {
    const config = read(join(app, 'next.config.ts'));
    expect(config).toContain("import { securityHeaders } from '@investally/ui/lib/security-headers';");
    expect(config).toContain('securityHeaders({ isDev, devPort: 3002 })');
    expect(config).not.toMatch(/const csp|Content-Security-Policy/);
  });
  it('l’API reste appelée par la même origine (réécriture /api), jamais directement', () => {
    expect(read(join(app, 'next.config.ts'))).toMatch(/source: '\/api\/:path\*'/);
    expect(files(app).map(read).join('\n')).not.toMatch(/https?:\/\/127\.0\.0\.1:3001\/api/);
  });
});

describe('paquet partagé (packages/ui)', () => {
  it('aucun fichier du paquet n’importe un fichier d’une application', () => {
    const offenders = files(ui).filter((file) => {
      for (const [, spec] of read(file).matchAll(/from '([^']+)'/g)) {
        if (spec!.startsWith('.') && relative(ui, join(file, '..', spec!)).startsWith('..')) return true;
        if (/^@investally\/(crm-web|hr-web)/.test(spec!)) return true;
      }
      return false;
    });
    expect(offenders).toEqual([]);
  });
  it('aucun écran métier : seuls les écrans de connexion, « Mon compte » (identité commune, D107) et la page introuvable sont dans screens/', () => {
    expect(readdirSync(join(ui, 'screens')).sort()).toEqual([
      'account-screen.tsx',
      'forgot-password-screen.tsx',
      'invitation-screen.tsx',
      'login-screen.tsx',
      'mfa-screen.tsx',
      'not-found-screen.tsx',
      'reset-password-screen.tsx',
    ]);
  });
});

describe('accessibilité (audit axe de CPT-3)', () => {
  it('le calendrier d’équipe : la zone défilante est atteignable au clavier et nommée (scrollable-region-focusable)', () => {
    const page = read('app/(app)/leave/calendar/page.tsx');
    expect(page).toMatch(/className="overflow-x-auto" tabIndex=\{0\} role="region" aria-label=/);
  });
});

describe('tableau commun : zone défilante (audit axe de CPT-3)', () => {
  it('atteignable au clavier et nommée seulement quand le tableau déborde', () => {
    const table = read('../../packages/ui/components/data/data-table.tsx');
    expect(table).toMatch(/element\.scrollWidth > element\.clientWidth/);
    expect(table).toMatch(/overflows \? \{ tabIndex: 0, role: 'region', 'aria-label': `\$\{caption\}, défilement horizontal` \} : \{\}/);
  });
});

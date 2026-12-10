import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// Cohérence interface ↔ service des comptes : on importe, dans ce test seulement, les modules purs réellement utilisés par le serveur.
import { widestScope } from '../../../packages/acces/src/access-policy';
import { PERMISSIONS } from '../../../packages/acces/src/permission-catalog';
import { Plateforme, plateformeDe } from '../../../packages/acces/src/plateformes';
import { ROLES, RoleCode, resolveGrants } from '../../../packages/acces/src/roles';
import { ROLES_D_ADMINISTRATION } from '../../../packages/acces/src/administration';
import { AdminRequestKind, AdminRequestStatus } from '../../comptes-api/src/modules/iam/domain/admin-request';
import { ADMIN_EXPORT_HEADERS, ADMIN_EXPORT_KINDS, DEFAULT_SESSION_DAYS, MAX_SESSION_DAYS } from '../../comptes-api/src/modules/iam/application/admin/admin-export-spec';
import type { Profile, RoleView } from '@investally/ui/lib/types';
import { DEFAULT_PERIOD, EXPORTS, PERIODS, validPeriod } from '../lib/exports';
import { activeNav, ADMIN_NAV, visibleNav } from '../lib/nav';
import { PLATEFORMES, revocationBody, REVOCATION_CHOICES, revocationDone } from '../lib/plateformes';
import { ADMIN_ROLES, groupRoles, HIDDEN_ROLES, mergeGrants, needsSecondAdmin, toggleRole } from '../lib/roles';
import { type AdminRequestListItem, availableDecisions, describeRequest, isPendingResult, KIND_LABELS, STATUS_LABELS } from '../lib/requests';

const root = join(__dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const profile = (codes: string[]): Profile => ({
  userId: 'u', email: 'x@demo.investally.test', displayName: 'X', roles: [], mfaEnrolled: true,
  permissions: codes.map((code) => ({ code, scope: 'ALL' as const })),
});

describe('application Administration : structure', () => {
  it('déclare 3 h d’inactivité (IW-3) et le nom de la plateforme', () => {
    const layout = read('app/layout.tsx');
    expect(layout).toMatch(/<PlatformProvider name="Investally Administration" homeLabel="Utilisateurs" idleMinutes=\{180\}>/);
    expect(layout).toContain('<html lang="fr">');
  });

  it('n’a ni base ni API propres : tous les appels vont au service des comptes', () => {
    const config = read('next.config.ts');
    expect(config).toMatch(/\{ source: '\/api\/:path\*', destination: `\$\{comptes\}\/api\/:path\*` \}/);
    expect(config).not.toMatch(/HR_API_URL|3011/);
    expect(read('Dockerfile')).not.toMatch(/HR_API_URL/);
  });

  it('les pages connectées sont derrière la garde (connexion avec second facteur)', () => {
    expect(read('app/(app)/layout.tsx')).toMatch(/<Gate allow=\{\['ready'\]\}>/);
  });

  it('aucun écran métier : seulement utilisateurs, demandes, droits et exports (IW-1, D93)', () => {
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(join(root, dir))) {
        const path = `${dir}/${name}`;
        if (statSync(join(root, path)).isDirectory()) walk(path);
        else if (name === 'page.tsx') pages.push(path);
      }
    };
    walk('app');
    expect(pages.sort()).toEqual([
      'app/(app)/exports/page.tsx', 'app/(app)/page.tsx', 'app/(app)/requests/page.tsx', 'app/(app)/rights/page.tsx',
      'app/forgot-password/page.tsx', 'app/invitation/page.tsx', 'app/login/page.tsx', 'app/mfa/page.tsx', 'app/reset-password/page.tsx',
    ]);
  });
});

describe('accessibilité', () => {
  it('la matrice des droits défile dans une zone atteignable au clavier et nommée (axe scrollable-region-focusable)', () => {
    expect(read('app/(app)/rights/page.tsx')).toMatch(/<div className="table-wrap" tabIndex=\{0\} role="region" aria-label="Permissions par rôle, défilement horizontal">/);
  });
});

describe('menu', () => {
  it('chaque entrée exige une permission de la plateforme Administration', () => {
    for (const item of ADMIN_NAV) expect([item.permission, plateformeDe(item.permission)]).toEqual([item.permission, Plateforme.Administration]);
  });

  it('n’affiche que ce que le profil permet', () => {
    expect(visibleNav(profile([])).map((i) => i.id)).toEqual([]);
    expect(visibleNav(profile(['iam.user.read'])).map((i) => i.id)).toEqual(['users', 'requests']);
    expect(visibleNav(profile(['iam.user.read', 'iam.role.read', 'iam.export.read'])).map((i) => i.id)).toEqual(['users', 'requests', 'rights', 'exports']);
  });

  it('repère l’entrée active', () => {
    expect(activeNav(ADMIN_NAV, '/')?.id).toBe('users');
    expect(activeNav(ADMIN_NAV, '/rights')?.id).toBe('rights');
    expect(activeNav(ADMIN_NAV, '/exports')?.id).toBe('exports');
    expect(activeNav(ADMIN_NAV, '/requests')?.id).toBe('requests');
  });
});

describe('coupure des sessions (IW-4)', () => {
  it('les codes de plateforme sont exactement ceux du service des comptes', () => {
    expect(PLATEFORMES.map((p) => p.code).sort()).toEqual(Object.values(Plateforme).sort());
  });

  it('« Toutes les plateformes » d’abord (corps vide), puis une seule plateforme', () => {
    expect(REVOCATION_CHOICES[0]).toEqual({ value: '', label: 'Toutes les plateformes' });
    expect(revocationBody('')).toEqual({});
    expect(revocationBody('RH')).toEqual({ plateforme: 'RH' });
    expect(() => revocationBody('RH; DROP')).toThrow();
    expect(revocationDone('')).toBe('Sessions coupées sur toutes les plateformes');
    expect(revocationDone('FINANCE')).toBe('Sessions coupées sur la plateforme Finance');
  });

  it('l’écran envoie le choix au service des comptes et repart de « toutes » à chaque ouverture', () => {
    const page = read('app/(app)/page.tsx');
    expect(page).toContain("api(`/admin/users/${user.id}/sessions/revoke`, { method: 'POST', body: revocationBody(revokeScope) })");
    expect(page).toContain("run: () => { setRevokeScope(''); setDialog({ kind: 'confirm', user, action: 'revokeSessions' }); }");
    expect(page).toMatch(/<select value=\{revokeScope\}/);
  });
});

describe('rôles : l’interface fusionne les droits comme le serveur', () => {
  const serverRoles: RoleView[] = ROLES.map((r) => ({
    code: r.code, label: r.label, description: r.description, mfaRequired: r.mfaRequired,
    permissions: resolveGrants(r.code).map((g) => ({ code: g.permission, scope: g.scope })),
  }));
  it('pour chaque rôle seul et chaque paire de rôles, même portée pour chaque permission', () => {
    const codes = serverRoles.map((r) => r.code);
    const combos = [...codes.map((c) => [c]), ...codes.flatMap((a, i) => codes.slice(i + 1).map((b) => [a, b]))];
    for (const chosen of combos) {
      const grants = chosen.flatMap((code) => resolveGrants(code as never));
      const expected = new Map<string, string>();
      for (const p of PERMISSIONS) {
        const scope = widestScope(grants, p.code);
        if (scope) expected.set(p.code, scope);
      }
      expect([chosen.join('+'), [...mergeGrants(serverRoles, chosen)].sort()]).toEqual([chosen.join('+'), [...expected].sort()]);
    }
  });
});

describe('exports d’administration : l’interface suit le service des comptes', () => {
  it('propose exactement ses exports, dans le même ordre, et décrit chaque colonne', () => {
    expect(EXPORTS.map((e) => e.kind)).toEqual([...ADMIN_EXPORT_KINDS]);
    const normalize = (text: string) => text.toLowerCase().replace(/[()]/g, ' ').replace(/\s+/g, ' ');
    for (const item of EXPORTS) {
      for (const header of ADMIN_EXPORT_HEADERS[item.kind]) {
        const word = normalize(header).split(' ')[0]!;
        expect([item.kind, header, normalize(item.columns).includes(word)]).toEqual([item.kind, header, true]);
      }
    }
  });

  it('périodes dans les bornes du service des comptes', () => {
    expect(DEFAULT_PERIOD).toBe(DEFAULT_SESSION_DAYS);
    expect(Math.max(...PERIODS.map((p) => p.days))).toBe(MAX_SESSION_DAYS);
    for (const p of PERIODS) expect(validPeriod(p.days)).toBe(true);
  });
});

describe('administration séparée et validation à deux (D93)', () => {
  const serverRoles: RoleView[] = ROLES.map((r) => ({ code: r.code, label: r.label, description: r.description, mfaRequired: r.mfaRequired, permissions: [] }));

  it('les rôles d’administration de l’interface sont exactement ceux du catalogue commun ; le Super administrateur n’est pas proposé', () => {
    expect([...ADMIN_ROLES].sort()).toEqual([...ROLES_D_ADMINISTRATION].sort());
    expect(HIDDEN_ROLES).toEqual([RoleCode.SuperAdmin]);
    const shown = groupRoles(serverRoles).flatMap((g) => g.roles.map((r) => r.code));
    expect(shown).not.toContain('SUPER_ADMIN');
    expect(shown).toContain('ACCOUNTS_ADMIN');
    expect(groupRoles(serverRoles).map((g) => g.group.id)).not.toContain('autres');
  });

  it('un rôle d’administration ne se cumule pas : le choisir remplace la sélection, choisir un rôle métier le retire', () => {
    expect(toggleRole(['HR', 'SUPPORT'], 'ACCOUNTS_ADMIN')).toEqual(['ACCOUNTS_ADMIN']);
    expect(toggleRole(['ACCOUNTS_ADMIN'], 'HR')).toEqual(['HR']);
    expect(toggleRole(['HR'], 'SUPPORT')).toEqual(['HR', 'SUPPORT']);
    expect(toggleRole(['ACCOUNTS_ADMIN'], 'ACCOUNTS_ADMIN')).toEqual([]);
  });

  it('annonce la validation à deux seulement quand un rôle d’administration est en jeu et que la sélection change', () => {
    expect(needsSecondAdmin(['HR'], ['ACCOUNTS_ADMIN'])).toBe(true);
    expect(needsSecondAdmin(['ACCOUNTS_ADMIN'], ['HR'])).toBe(true);
    expect(needsSecondAdmin(['ACCOUNTS_ADMIN'], ['ACCOUNTS_ADMIN'])).toBe(false);
    expect(needsSecondAdmin(['HR'], ['HR', 'SUPPORT'])).toBe(false);
    expect(needsSecondAdmin([], ['ACCOUNTS_ADMIN'])).toBe(true);
  });

  it('chaque type et chaque statut de demande du service des comptes a un libellé', () => {
    expect(Object.keys(KIND_LABELS).sort()).toEqual(Object.values(AdminRequestKind).sort());
    expect(Object.keys(STATUS_LABELS).sort()).toEqual(Object.values(AdminRequestStatus).sort());
  });

  const request = (over: Partial<AdminRequestListItem> = {}): AdminRequestListItem => ({
    id: 'r', kind: 'ROLE_CHANGE', status: 'PENDING', targetUserId: 'cible', payload: { roles: ['ACCOUNTS_ADMIN'] },
    requestedBy: 'auteur', requestedAt: '2026-12-10T10:00:00Z', expiresAt: '2026-12-13T10:00:00Z', decidedBy: null, decidedAt: null,
    requester: { id: 'auteur', displayName: 'Auteur', email: 'a@demo.investally.test' },
    target: { id: 'cible', displayName: 'Cible', email: 'c@demo.investally.test' }, decider: null, ...over,
  });

  it('l’auteur peut annuler mais jamais approuver ; la personne visée ne peut pas approuver ; une demande close n’offre rien', () => {
    expect(availableDecisions(request(), 'auteur')).toEqual({ approve: false, reject: false, cancel: true });
    expect(availableDecisions(request(), 'cible')).toEqual({ approve: false, reject: true, cancel: false });
    expect(availableDecisions(request(), 'autre')).toEqual({ approve: true, reject: true, cancel: false });
    expect(availableDecisions(request({ status: 'APPROVED' }), 'autre')).toEqual({ approve: false, reject: false, cancel: false });
    expect(availableDecisions(request(), undefined)).toEqual({ approve: false, reject: false, cancel: false });
  });

  it('décrit la demande en clair et reconnaît une réponse « en attente »', () => {
    expect(describeRequest(request())).toBe('Cible : rôles demandés Administrateur des comptes');
    expect(describeRequest(request({ kind: 'INVITATION', target: null, targetUserId: null, payload: { email: 'n@demo.investally.test', displayName: 'Nouvelle', roles: ['ACCOUNTS_ADMIN'] } })))
      .toBe('Nouvelle (n@demo.investally.test) : invité avec Administrateur des comptes');
    expect(isPendingResult({ pending: true, request: request() })).toBe(true);
    expect(isPendingResult({ emailSent: true })).toBe(false);
    expect(isPendingResult(undefined)).toBe(false);
  });
});

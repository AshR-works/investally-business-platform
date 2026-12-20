import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_PATH,
  AVERTISSEMENT_MOT_DE_PASSE,
  confirmationAutres,
  messageRevocation,
  ordonnerSessions,
  type MaSession,
} from '@investally/ui/lib/mon-compte';
import { PLATEFORMES, plateformeLabel } from '@investally/ui/lib/plateformes';
import { Plateforme } from '../../../packages/acces/src/plateformes';

// « Mon compte » des plateformes séparées (D107, MC-1 à MC-3) : un écran commun, monté dans la RH, l'Administration et la Finance.
const repo = join(__dirname, '..', '..', '..');
const read = (path: string) => readFileSync(join(repo, path), 'utf8');
const ecran = read('packages/ui/screens/account-screen.tsx');
const APPLICATIONS = [
  ['hr-web', 'hr-shell'],
  ['admin-web', 'admin-shell'],
  ['finance-web', 'finance-shell'],
] as const;

const session = (id: string, plateforme: string, lastSeenAt: string, current = false): MaSession => ({
  id,
  plateforme,
  ipAddress: '10.0.0.1',
  device: 'Mozilla/5.0',
  riskLevel: 'LOW',
  mfaVerified: true,
  loggedInAt: '2026-12-14T08:00:00.000Z',
  lastSeenAt,
  expiresAt: '2026-12-15T08:00:00.000Z',
  current,
});

describe('MC-1 : le même écran dans les trois plateformes', () => {
  it.each(APPLICATIONS)('%s sert « Mon compte » à /compte avec l’écran commun', (app) => {
    const page = `apps/${app}/app/(app)/compte/page.tsx`;
    expect(existsSync(join(repo, page))).toBe(true);
    expect(read(page)).toContain("import { AccountScreen } from '@investally/ui/screens/account-screen'");
    // Le même écran ; une plateforme peut y ajouter un bloc à elle (la Finance : ses droits, G-c).
    expect(read(page)).toMatch(/<AccountScreen( complement=\{<\w+ \/>\})? \/>/);
    expect(ACCOUNT_PATH).toBe('/compte');
  });

  it.each(APPLICATIONS)('%s : lien « Mon compte » dans le menu, juste avant « Se déconnecter »', (app, shell) => {
    const source = read(`apps/${app}/components/${shell}.tsx`);
    const lien = source.indexOf('<NavLink href={ACCOUNT_PATH} icon="user" label="Mon compte" current={pathname === ACCOUNT_PATH} />');
    expect(lien).toBeGreaterThan(-1);
    expect(source.indexOf('Se déconnecter')).toBeGreaterThan(lien);
  });

  it('l’écran ne parle qu’au service des comptes, par les routes déjà relayées', () => {
    for (const route of [
      "'/auth/change-password'",
      "'/auth/mfa/recovery-codes/regenerate'",
      "'/auth/sessions'",
      '`/auth/sessions/history?',
      '`/auth/sessions/${',
      "'/auth/sessions/revoke-others'",
    ])
      expect(ecran).toContain(route);
    expect(ecran).not.toMatch(/api(<[^>]*>)?\(['`]\/(?!auth\/)/);
    for (const app of ['hr-web', 'finance-web']) expect(read(`apps/${app}/next.config.ts`)).toContain("source: '/api/v1/auth/:path*'");
    expect(read('apps/admin-web/next.config.ts')).toContain("source: '/api/:path*', destination: `${comptes}/api/:path*`");
  });
});

describe('MC-2 : le contenu de la page du CRM', () => {
  it('profil, mot de passe, codes de secours, sessions et historique', () => {
    for (const titre of ['<h2>Profil</h2>', '<h2>Changer le mot de passe</h2>', '<h2>Codes de secours</h2>', 'Sessions actives', 'Historique des connexions'])
      expect(ecran).toContain(titre);
  });

  it('les actions irréversibles passent par une confirmation', () => {
    expect(ecran).toContain('title="Remplacer vos codes de secours ?"');
    expect(ecran).toContain("title={pending.kind === 'one' ? 'Révoquer cette session' : 'Déconnecter tous mes autres appareils'}");
    expect(ecran.match(/<ConfirmDialog/g)).toHaveLength(2);
    // Les boutons ouvrent la confirmation ; seule la confirmation appelle le service des comptes.
    expect(ecran).toContain('onClick={() => setConfirming(true)}');
    expect(ecran).toContain("onClick={() => setPending({ kind: 'others', count: others.length })}");
    expect(ecran).toContain("onClick={() => setPending({ kind: 'one', session: s })}");
    expect(ecran.match(/void regenerate\(\)/g)).toHaveLength(1);
    expect(ecran.match(/void confirm\(\)/g)).toHaveLength(1);
  });

  it('le changement de mot de passe annonce la fermeture des autres sessions, sur toutes les plateformes', () => {
    expect(ecran).toContain('<p className="hint">{AVERTISSEMENT_MOT_DE_PASSE}</p>');
    expect(AVERTISSEMENT_MOT_DE_PASSE).toContain('ferme toutes vos autres sessions, sur toutes les plateformes');
  });

  it('aucun réenrôlement du second facteur (MC-2 = A)', () => {
    expect(ecran).not.toContain('mfa/enroll');
  });
});

describe('MC-3 : toutes mes sessions, toutes plateformes', () => {
  it('rien n’est filtré ; la session courante d’abord, puis la plus récemment active', () => {
    const triees = ordonnerSessions([
      session('a', 'FINANCE', '2026-12-14T09:00:00.000Z'),
      session('b', 'RH', '2026-12-14T10:00:00.000Z', true),
      session('c', 'ADMINISTRATION', '2026-12-14T11:00:00.000Z'),
    ]);
    expect(triees.map((s) => s.id)).toEqual(['b', 'c', 'a']);
    expect(ecran).not.toMatch(/\.filter\(\(s\) => s\.plateforme/);
  });

  it('chaque session porte l’étiquette de sa plateforme', () => {
    expect(ecran).toContain("{ id: 'plateforme', weight: 2.2, header: 'Plateforme', cell: (s) => plateformeLabel(s.plateforme) }");
    expect(plateformeLabel('FINANCE')).toBe('Finance');
    expect(plateformeLabel('RH')).toBe('Ressources humaines');
    expect(plateformeLabel('INCONNUE')).toBe('INCONNUE');
    expect(PLATEFORMES.map((p) => p.code).sort()).toEqual(Object.values(Plateforme).sort());
  });

  it('messages de révocation', () => {
    expect(messageRevocation(0)).toBe('Aucune autre session n’était ouverte.');
    expect(messageRevocation(1)).toBe('1 autre session révoquée.');
    expect(messageRevocation(3)).toBe('3 autres sessions révoquées.');
    expect(confirmationAutres(1)).toMatch(/^Votre autre session sera fermée immédiatement, sur toutes les plateformes\./);
    expect(confirmationAutres(2)).toMatch(/^Vos 2 autres sessions seront fermées immédiatement/);
  });
});

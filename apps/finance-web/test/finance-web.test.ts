import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Profile } from '@investally/ui/lib/types';
import { droitLisible, ETAPES, FINANCE_IDLE_MINUTES } from '../lib/espace';
import { activeNav, FINANCE_NAV, visibleNav } from '../lib/nav';
import { AlerteIntegrite, conduiteATenir, DROIT_ALERTES, ligneAlerte, titreAlertes } from '../lib/integrite';
import { dateCourte, debutSuivant, DROIT_OUVRIR, type Exercice, finParDefaut, libelleMois, peutOuvrirEncore } from '../lib/exercices';
import { adresseComptes, AVERTISSEMENT_PROVISOIRE, CLASSES, DROIT_PLAN, ouiNon } from '../lib/plan-comptable';
import { PERMISSIONS } from '../../../packages/acces/src/permission-catalog';

const app = join(__dirname, '..');
const repo = join(app, '..', '..');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.next')) return [];
    return statSync(path).isDirectory() ? files(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
const read = (path: string) => readFileSync(path, 'utf8');
const profile = (grants: [string, 'OWN' | 'TEAM' | 'ALL'][]): Profile => ({
  userId: 'u1',
  email: 'a@e2e.test',
  displayName: 'A',
  roles: [],
  mfaEnrolled: true,
  permissions: grants.map(([code, scope]) => ({ code, scope })),
});

describe('menu de l’application Finance (D100, R1a-1)', () => {
  it('chaque entrée derrière son droit : accueil, dossier et exercices (R1b-2), plan de comptes (R1b-1)', () => {
    expect(FINANCE_NAV.map((i) => [i.id, i.href, i.permission])).toEqual([
      ['accueil', '/', 'finance.workspace.read'],
      ['exercices', '/exercices', 'finance.fiscalyear.read'],
      ['plan-comptable', '/plan-comptable', 'finance.accounts.read'],
    ]);
    expect(visibleNav(profile([['finance.workspace.read', 'ALL']])).map((i) => i.id)).toEqual(['accueil']);
    expect(
      visibleNav(
        profile([
          ['finance.workspace.read', 'ALL'],
          ['finance.accounts.read', 'ALL'],
          ['finance.fiscalyear.read', 'ALL'],
        ]),
      ).map((i) => i.id),
    ).toEqual(['accueil', 'exercices', 'plan-comptable']);
    expect(activeNav(FINANCE_NAV, '/plan-comptable')?.id).toBe('plan-comptable');
    expect(activeNav(FINANCE_NAV, '/exercices')?.id).toBe('exercices');
    expect(
      visibleNav(
        profile([
          ['hr.directory.read', 'ALL'],
          ['iam.session.read', 'OWN'],
        ]),
      ),
    ).toEqual([]);
    expect(visibleNav(null)).toEqual([]);
    expect(activeNav(FINANCE_NAV, '/')?.id).toBe('accueil');
    expect(activeNav(FINANCE_NAV, '/autre')).toBeUndefined();
  });

  it('ne liste aucune autre plateforme et n’appelle aucune route d’une autre plateforme', () => {
    const source = files(app)
      .filter((f) => !f.includes(`${join('test', '')}`))
      .map(read)
      .join('\n');
    expect(source).not.toMatch(/(href)=["'`]\/(companies|offers|training|employees|leave|org-chart|admin)/);
    expect(source).not.toMatch(/api(<[^>]*>)?\(['"`]\/(hr|bd|training|admin)\//);
  });
});

describe('accueil', () => {
  it('droits lisibles, et le code brut pour un droit inconnu (jamais d’erreur d’affichage)', () => {
    expect(droitLisible('finance.workspace.read')).toBe('Entrer dans la plateforme Finance');
    expect(droitLisible('finance.inconnu.read')).toBe('finance.inconnu.read');
    // Chaque droit Finance du catalogue a son libellé (D103 : contrôle d'intégrité).
    for (const p of PERMISSIONS.filter((x) => x.module === 'finance')) expect([p.code, droitLisible(p.code) !== p.code]).toEqual([p.code, true]);
  });
  it('annonce les cinq étapes R1 à R5, sans date', () => {
    expect(ETAPES.map((e) => e.code)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5']);
    expect(ETAPES.map((e) => e.contenu).join(' ')).not.toMatch(/\b20\d\d\b/);
  });
});

describe('nom de la plateforme et inactivité', () => {
  it('l’application Finance se nomme « Investally Finance » et déconnecte après une heure sans geste', () => {
    const layout = read(join(app, 'app', 'layout.tsx'));
    expect(layout).toContain("title: 'Investally Finance'");
    expect(layout).toContain('<PlatformProvider name="Investally Finance" homeLabel="Accueil" idleMinutes={FINANCE_IDLE_MINUTES}>');
    expect(FINANCE_IDLE_MINUTES).toBe(60);
  });
  it('même durée que la session Finance du service des comptes (une heure)', () => {
    const politique = read(join(repo, 'apps', 'comptes-api', 'src', 'modules', 'iam', 'domain', 'session-policy.ts'));
    expect(politique).toMatch(/export const FINANCE_IDLE_MS = 1 \* HOUR;/);
  });
});

describe('sécurité', () => {
  it('en-têtes de sécurité communs (`@investally/ui`, D219), avec son propre port de rechargement à chaud', () => {
    const config = read(join(app, 'next.config.ts'));
    expect(config).toContain("import { securityHeaders } from '@investally/ui/lib/security-headers';");
    expect(config).toContain('securityHeaders({ isDev, devPort: 3004 })');
    expect(config).not.toMatch(/const csp|Content-Security-Policy/);
  });
  it('connexion au service des comptes, tout le reste à l’API Finance, par la même origine (réécritures), jamais directement', () => {
    const config = read(join(app, 'next.config.ts'));
    const auth = config.indexOf("source: '/api/v1/auth/:path*', destination: `${comptes}/api/v1/auth/:path*`");
    const reste = config.indexOf("source: '/api/:path*', destination: `${finance}/api/:path*`");
    expect(auth).toBeGreaterThan(0);
    expect(reste).toBeGreaterThan(auth);
    expect(config).toContain("process.env.FINANCE_API_URL ?? 'http://127.0.0.1:3014'");
    expect(files(app).map(read).join('\n')).not.toMatch(/https?:\/\/127\.0\.0\.1:30\d\d\/api/);
  });
});

describe('bandeau d’intégrité (D223, D104)', () => {
  const alerte = (raison: 'DEFAUT' | 'SANS_CONTROLE', autres: Partial<AlerteIntegrite> = {}): AlerteIntegrite => ({
    dossierId: 'd1',
    raisonSociale: 'Investally',
    raison,
    controleId: 'c1',
    lanceLe: '2027-03-10T02:00:00Z',
    anomalie: raison === 'DEFAUT' ? 'contenu modifié' : null,
    rangEnDefaut: raison === 'DEFAUT' ? 3 : null,
    ...autres,
  });

  it('réservé au droit de consulter les contrôles', () => {
    expect(DROIT_ALERTES).toBe('finance.integrity.read');
  });

  it('titre : un défaut prime sur un retard ; pluriel par dossier', () => {
    expect(titreAlertes([alerte('SANS_CONTROLE')])).toBe('Contrôle d’intégrité des écritures en retard');
    expect(titreAlertes([alerte('SANS_CONTROLE'), alerte('DEFAUT')])).toBe('Défaut d’intégrité des écritures');
    expect(titreAlertes([alerte('DEFAUT'), alerte('DEFAUT', { dossierId: 'd2' })])).toBe('Défauts d’intégrité des écritures (2 dossiers)');
  });

  it('une ligne par dossier : anomalie et rang, date du dernier contrôle, ou jamais contrôlé ; aucun montant', () => {
    expect(ligneAlerte(alerte('DEFAUT'))).toMatch(/^Investally : contenu modifié, rang 3 \(contrôle du .+\)$/);
    expect(ligneAlerte(alerte('DEFAUT', { rangEnDefaut: null, anomalie: 'numérotation : 2 pièces pour le compteur 3' }))).toMatch(
      /^Investally : numérotation : 2 pièces pour le compteur 3 \(contrôle du/,
    );
    expect(ligneAlerte(alerte('SANS_CONTROLE'))).toMatch(/^Investally : aucun contrôle depuis le .+$/);
    expect(ligneAlerte(alerte('SANS_CONTROLE', { controleId: null, lanceLe: null }))).toBe('Investally : jamais contrôlé');
  });

  it('conduite à tenir : ne plus valider en cas de défaut ; prévenir l’équipe technique en cas de retard', () => {
    expect(conduiteATenir([alerte('SANS_CONTROLE'), alerte('DEFAUT')])).toMatch(/Ne validez plus de pièce/);
    expect(conduiteATenir([alerte('SANS_CONTROLE')])).toMatch(/équipe technique/);
  });
});

describe('plan de comptes (R1b-1, D109)', () => {
  it('adresse de la liste des comptes : dossier encodé, filtres facultatifs', () => {
    expect(adresseComptes('d1', {})).toBe('/dossiers/d1/comptes');
    expect(adresseComptes('d/1', { classe: '6', recherche: 'achat & frais' })).toBe('/dossiers/d%2F1/comptes?classe=6&recherche=achat+%26+frais');
  });

  it('neuf classes et « Toutes » ; le plan est annoncé provisoire', () => {
    expect(CLASSES.map((c) => c.value)).toEqual(['', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(AVERTISSEMENT_PROVISOIRE).toContain('provisoire');
    expect(ouiNon(true)).toBe('Oui');
    expect(ouiNon(false)).toBe('Non');
  });

  it('l’écran affiche l’avertissement, en lecture seule (aucun envoi vers l’API)', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/plan-comptable/page.tsx'), 'utf8');
    expect(source).toContain('{AVERTISSEMENT_PROVISOIRE}');
    expect(source).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(droitLisible(DROIT_PLAN)).toBe('Consulter le plan de comptes');
  });
});

describe('dossier et exercices (R1b-2)', () => {
  const ex = (debut: string, fin: string, statut: 'OUVERT' | 'CLOS' = 'OUVERT'): Exercice => ({ id: debut, debut, fin, statut, closLe: null, periodes: [] });

  it('dates lues sans fuseau : mois, date courte, fin à douze mois', () => {
    expect(libelleMois('2026-03-01')).toBe('mars 2026');
    expect(libelleMois('2026-08-01', true)).toBe('août 2026');
    expect(dateCourte('2026-12-31')).toBe('31/12/2026');
    expect(finParDefaut('2027-01-01')).toBe('2027-12-31');
  });

  it('début imposé par le dernier exercice ; deux ouverts au plus', () => {
    expect(debutSuivant([])).toBeNull();
    expect(debutSuivant([ex('2026-01-01', '2026-12-31', 'CLOS'), ex('2027-01-01', '2027-06-30')])).toBe('2027-07-01');
    expect(peutOuvrirEncore([ex('2026-01-01', '2026-12-31')])).toBe(true);
    expect(peutOuvrirEncore([ex('2026-01-01', '2026-12-31'), ex('2027-01-01', '2027-12-31')])).toBe(false);
  });

  it('écran : ouverture derrière son droit, aucune clôture avant les réponses du RAF (D108)', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/exercices/page.tsx'), 'utf8');
    expect(source).toContain('can(profile, DROIT_OUVRIR)');
    expect(DROIT_OUVRIR).toBe('finance.fiscalyear.open');
    expect(source).not.toMatch(/>\s*Clôturer/);
    expect(source).not.toContain('/cloture');
    expect(droitLisible('finance.fiscalyear.open')).toBe('Ouvrir l’exercice suivant');
  });
});

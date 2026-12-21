import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Profile } from '@investally/ui/lib/types';
import { droitLisible, FINANCE_IDLE_MINUTES } from '../lib/espace';
import { cartesAFaire, contexteAccueil, MODULES_A_VENIR, prenomDe, rubriquesDeLAccueil } from '../lib/accueil';
import { type Accueil, CHOIX_GROUPE, choixInitial, demandeUneSociete, optionsDuChoix, type SocieteAccueil } from '../lib/societe';
import { statutDemande } from '../lib/ecritures';
import { rolePrincipal, activeNav, FINANCE_NAV, visibleNav } from '../lib/nav';
import { AlerteIntegrite, conduiteATenir, DROIT_ALERTES, ligneAlerte, titreAlertes } from '../lib/integrite';
import {
  actionsPossibles,
  DROIT_VALIDER,
  anomalies as anomaliesSaisie,
  bilan,
  corpsDeSaisie,
  DROIT_SAISIR,
  journauxDeSaisie,
  ligneDeContrepartie,
  lireMontant,
  montant,
  saisieDe,
  adressePieces,
  baseSuggeree,
  comptesDuCode,
  coteParDefaut,
  type LigneSaisie,
  lignesDeTaxe,
  tauxDeLaLigne,
} from '../lib/ecritures';
import { adresseTableauDeBord, phraseAlerte, phraseTva } from '../lib/tableau-de-bord';
import { adresseEdition, DROIT_EXPORTER, FORMATS, NIVEAUX, periodeParDefaut, phrasePortee, soldeSigne } from '../lib/editions';
import { dateCourte, debutSuivant, DROIT_OUVRIR, type Exercice, finParDefaut, libelleMois, peutOuvrirEncore } from '../lib/exercices';
import { adresseComptes, CLASSES, controlerNouveauCompte, DROIT_CREER_COMPTE, DROIT_PLAN, ouiNon } from '../lib/plan-comptable';
import {
  adresseTaxes,
  aujourdhui,
  type CodeTaxe,
  codesSaisissables,
  corpsNouveauCode,
  corpsVersion,
  dateValide,
  decomposition,
  DROIT_TAXES,
  DROIT_TENIR_TAXES,
  erreurTaxes,
  lireToleranceSaisie,
  messageTenue,
  nouveauCodeVide,
  FILTRES_SENS,
  filtrerTaxes,
  montantTaxe,
  periode,
  tauxAffiche,
  tauxEnDixMilliemes,
  versionEnVigueur,
  versionVide,
} from '../lib/taxes';
import { ApiError } from '@investally/ui/lib/api';
import { estUnCalcul, evaluerMontant, LONGUEUR_MAX_CALCUL } from '../lib/montant-saisi';
import {
  baseDepuisTtc,
  compteDesigne,
  demandeNouvellePiece,
  duplicable,
  filtrerComptes,
  libelleDuCompte,
  montantSaisi,
  normaliser,
  PROPOSITIONS_MAX,
  saisieDupliquee,
  soldePour,
} from '../lib/saisie-rapide';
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
  it('chaque entrée derrière son droit, rangée dans sa rubrique (G-c, D125) : saisie, consultation, paramétrage', () => {
    expect(FINANCE_NAV.map((i) => [i.id, i.href, i.permission, i.rubrique ?? null])).toEqual([
      ['accueil', '/', 'finance.workspace.read', null],
      ['ecritures', '/ecritures', 'finance.entry.read', 'Saisie'],
      ['tableau-de-bord', '/tableau-de-bord', 'finance.report.read', 'Consultation'],
      ['editions', '/editions', 'finance.report.read', 'Consultation'],
      ['exercices', '/exercices', 'finance.fiscalyear.read', 'Paramétrage'],
      ['plan-comptable', '/plan-comptable', 'finance.accounts.read', 'Paramétrage'],
      ['taxes', '/taxes', 'finance.taxes.read', 'Paramétrage'],
      ['modeles', '/modeles', 'finance.templates.manage', 'Paramétrage'],
      ['societes', '/societes', 'finance.companies.manage', 'Paramétrage'],
    ]);
    expect(FINANCE_NAV.find((i) => i.id === 'exercices')?.label).toBe('Société et exercices');
    expect(visibleNav(profile([['finance.workspace.read', 'ALL']])).map((i) => i.id)).toEqual(['accueil']);
    expect(
      visibleNav(
        profile([
          ['finance.workspace.read', 'ALL'],
          ['finance.accounts.read', 'ALL'],
          ['finance.fiscalyear.read', 'ALL'],
          ['finance.entry.read', 'ALL'],
          ['finance.report.read', 'ALL'],
          ['finance.taxes.read', 'ALL'],
        ]),
      ).map((i) => i.id),
    ).toEqual(['accueil', 'ecritures', 'tableau-de-bord', 'editions', 'exercices', 'plan-comptable', 'taxes']);
    expect(activeNav(FINANCE_NAV, '/taxes')?.id).toBe('taxes');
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
});

const societe = (s: Partial<SocieteAccueil> & { id: string }): SocieteAccueil => ({
  raisonSociale: s.id,
  teteDeGroupe: false,
  exercice: null,
  mesBrouillons: null,
  aValider: null,
  integrite: null,
  ...s,
});
const groupe = (portee: boolean): Accueil => ({
  groupe: portee,
  societes: [societe({ id: 'inv', raisonSociale: 'Investally', teteDeGroupe: true }), societe({ id: 'stu', raisonSociale: 'Investudy' })],
});

describe('société choisie (G-c, D124 G-9)', () => {
  it('au chargement : le choix mémorisé s’il est encore permis, sinon la tête de groupe', () => {
    expect(choixInitial(groupe(false), null)).toBe('inv');
    expect(choixInitial(groupe(false), 'stu')).toBe('stu');
    expect(choixInitial(groupe(false), 'inconnue')).toBe('inv');
    // Le groupe n'est permis qu'à la portée groupe : un choix mémorisé d'une autre session ne l'ouvre pas.
    expect(choixInitial(groupe(false), CHOIX_GROUPE)).toBe('inv');
    expect(choixInitial(groupe(true), CHOIX_GROUPE)).toBe(CHOIX_GROUPE);
    expect(choixInitial({ groupe: true, societes: [] }, null)).toBe('');
    expect(choixInitial({ groupe: false, societes: [societe({ id: 'stu' })] }, null)).toBe('stu');
  });
  it('options de l’en-tête : aucune pour une seule société ; « Groupe Investally » en tête pour la portée groupe seulement', () => {
    expect(optionsDuChoix({ groupe: true, societes: [societe({ id: 'inv', teteDeGroupe: true })] })).toEqual([]);
    expect(optionsDuChoix(groupe(false)).map((o) => o.value)).toEqual(['inv', 'stu']);
    expect(optionsDuChoix(groupe(true))).toEqual([
      { value: CHOIX_GROUPE, label: 'Groupe Investally' },
      { value: 'inv', label: 'Investally' },
      { value: 'stu', label: 'Investudy' },
    ]);
  });
  it('en vue groupe, les écrans d’une société demandent de choisir la société ; l’accueil, « Mon compte » et les sociétés restent', () => {
    for (const ecran of ['/ecritures', '/editions', '/exercices', '/plan-comptable', '/taxes'])
      expect([ecran, demandeUneSociete(CHOIX_GROUPE, ecran)]).toEqual([ecran, true]);
    for (const ecran of ['/', '/compte', '/societes']) expect([ecran, demandeUneSociete(CHOIX_GROUPE, ecran)]).toEqual([ecran, false]);
    expect(demandeUneSociete('inv', '/ecritures')).toBe(false);
  });
  it('les cinq écrans d’une société prennent la société de l’en-tête, sans choix propre ; la coque garde le choix et la garde', () => {
    for (const ecran of ['ecritures', 'editions', 'exercices', 'plan-comptable', 'taxes']) {
      const source = read(join(app, 'app/(app)', ecran, 'page.tsx'));
      expect([ecran, source.includes('const { dossierId } = useSociete();')]).toEqual([ecran, true]);
      expect([ecran, source.includes('setDossierId')]).toEqual([ecran, false]);
    }
    const coque = read(join(app, 'components', 'finance-shell.tsx'));
    expect(coque).toContain('{demandeUneSociete(choix, pathname) ? <ChoixSocieteRequis /> : children}');
    expect(coque).toContain('<ChoixSociete />');
    const contexte = read(join(app, 'components', 'societe-context.tsx'));
    expect(contexte).toContain('window.sessionStorage.setItem(CLE_CHOIX, valeur)');
    expect(contexte).not.toContain('localStorage');
    expect(read(join(app, 'app/(app)', 'layout.tsx'))).toContain('<SocieteProvider>');
  });
  it('cartes « À faire » de l’accueil : un « ?statut=BROUILLON » ouvre la liste filtrée', () => {
    expect(statutDemande('?statut=BROUILLON')).toBe('BROUILLON');
    expect(statutDemande('?statut=VALIDEE&x=1')).toBe('VALIDEE');
    expect(statutDemande('?statut=AUTRE')).toBe('');
    expect(statutDemande('')).toBe('');
  });
});

describe('accueil Finance (G-c, D125)', () => {
  it('« Bonjour » avec le prénom, puis la société et son exercice, ou la vue groupe', () => {
    expect(prenomDe('Rose Responsable')).toBe('Rose');
    expect(prenomDe(undefined)).toBe('');
    const s = societe({ id: 'inv', raisonSociale: 'Investally', exercice: { id: 'e', debut: '2026-01-01', fin: '2026-12-31' } });
    expect(contexteAccueil({ groupe: false, societes: [s] }, 'inv', s)).toBe('Investally · exercice du 01/01/2026 au 31/12/2026');
    expect(contexteAccueil({ groupe: false, societes: [s] }, 'inv', { ...s, exercice: null })).toBe('Investally · aucun exercice ouvert');
    expect(contexteAccueil(groupe(true), CHOIX_GROUPE, null)).toBe('Groupe Investally · 2 sociétés');
    expect(contexteAccueil(null, '', null)).toBeUndefined();
  });
  it('« À faire » : une carte par chiffre que le serveur a renvoyé (null = pas le droit), chacune vers sa liste', () => {
    expect(cartesAFaire(societe({ id: 'x' }))).toEqual([]);
    const cartes = cartesAFaire(societe({ id: 'x', mesBrouillons: 2, aValider: 3, integrite: { etat: 'DEFAUT', lanceLe: '2026-12-19T02:00:00Z' } }));
    expect(cartes.map((c) => [c.id, c.valeur, c.href ?? null, c.ton ?? 'neutre'])).toEqual([
      ['mes-brouillons', '2', '/ecritures?statut=BROUILLON', 'neutre'],
      ['a-valider', '3', '/ecritures?statut=BROUILLON', 'attention'],
      ['integrite', 'En défaut', null, 'alerte'],
    ]);
    expect(cartes[0].detail).toBe('2 pièces créées ou modifiées par vous');
    expect(cartes[2].detail).toBe('Dernier contrôle le 19/12/2026');
    const calme = cartesAFaire(societe({ id: 'x', mesBrouillons: 0, aValider: 0, integrite: { etat: 'CONFORME', lanceLe: null } }));
    expect(calme.map((c) => [c.valeur, c.ton ?? 'neutre'])).toEqual([
      ['0', 'neutre'],
      ['0', 'neutre'],
      ['Conforme', 'ok'],
    ]);
    expect(cartesAFaire(societe({ id: 'x', integrite: { etat: 'SANS_CONTROLE', lanceLe: null } }))[0]).toMatchObject({
      valeur: 'Pas de contrôle récent',
      ton: 'alerte',
    });
    expect(cartesAFaire(societe({ id: 'x', integrite: { etat: 'EN_ATTENTE', lanceLe: null } }))[0]).toMatchObject({ valeur: 'Premier contrôle à venir' });
  });
  it('modules par rubrique, selon les droits du menu ; « À venir » sans code d’étape ni de décision', () => {
    const items = visibleNav(
      profile([
        ['finance.workspace.read', 'ALL'],
        ['finance.entry.read', 'ALL'],
        ['finance.taxes.read', 'ALL'],
      ]),
    );
    expect(rubriquesDeLAccueil(items).map((r) => [r.rubrique, r.tuiles.map((t) => t.id)])).toEqual([
      ['Saisie', ['ecritures']],
      ['Paramétrage', ['taxes']],
    ]);
    const textes = [...MODULES_A_VENIR.map((m) => `${m.libelle} ${m.description}`), ...FINANCE_NAV.map((i) => i.description ?? '')].join(' ');
    expect(textes).not.toMatch(/\bR[1-5]\b|\bD\d{3}\b|\b20\d\d\b/);
    expect(MODULES_A_VENIR.map((m) => m.libelle)).toEqual(['Tiers et facturation', 'Dépenses', 'Trésorerie']);
  });
  it('la liste brute des droits quitte l’accueil pour « Mon compte » ; l’en-tête ne montre que le rôle principal', () => {
    const accueil = read(join(app, 'app/(app)', 'page.tsx'));
    expect(accueil).not.toContain('droitLisible');
    expect(accueil).not.toContain('ETAPES');
    expect(read(join(app, 'app/(app)', 'compte', 'page.tsx'))).toContain('<AccountScreen complement={<DroitsFinance />} />');
    expect(rolePrincipal(['FIN_VIEWER', 'FIN_MANAGER', 'ACCOUNTS_ADMIN'])).toEqual({ principal: 'FIN_MANAGER', autres: 2 });
    expect(rolePrincipal(['ROLE_INCONNU', 'FIN_CLERK'])).toEqual({ principal: 'FIN_CLERK', autres: 1 });
    expect(rolePrincipal([])).toEqual({ principal: null, autres: 0 });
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

  it('neuf classes et « Toutes »', () => {
    expect(CLASSES.map((c) => c.value)).toEqual(['', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(ouiNon(true)).toBe('Oui');
    expect(ouiNon(false)).toBe('Non');
  });

  it('le plan validé n’est plus annoncé provisoire ; « Nouveau compte » n’apparaît qu’avec le droit de création (D116)', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/plan-comptable/page.tsx'), 'utf8');
    expect(source).not.toMatch(/provisoire/i);
    expect(source).toContain('can(profile, DROIT_CREER_COMPTE)');
    expect(source).toMatch(/peutCreer && dossier \?/);
    expect(droitLisible(DROIT_PLAN)).toBe('Consulter le plan de comptes');
    expect(droitLisible(DROIT_CREER_COMPTE)).toBe('Créer un compte du plan');
  });

  it('contrôle un nouveau compte avant l’envoi : six chiffres, classe 1 à 9, libellé obligatoire (D116)', () => {
    const compte = { numero: ' 571100 ', libelle: ' Caisse succursale ', collectif: false, lettrable: true };
    expect(controlerNouveauCompte(compte, 6)).toEqual({ ok: true, corps: { ...compte, numero: '571100', libelle: 'Caisse succursale' } });
    for (const numero of ['57110', '5711000', '071100', '57A100', ''])
      expect(controlerNouveauCompte({ ...compte, numero }, 6)).toEqual({ ok: false, erreurs: ['Numéro : 6 chiffres, le premier étant la classe (1 à 9).'] });
    expect(controlerNouveauCompte({ ...compte, libelle: '  ' }, 6)).toEqual({ ok: false, erreurs: ['Le libellé est obligatoire.'] });
    expect(controlerNouveauCompte({ ...compte, libelle: 'x'.repeat(201) }, 6)).toEqual({ ok: false, erreurs: ['Le libellé dépasse 200 caractères.'] });
  });
});

describe('codes de taxe (R1e-1b, D118)', () => {
  const version = (id: string, valableDu: string, valableAu: string | null, taux = '19,25') => ({
    id,
    taux,
    tauxPrincipal: null,
    tauxAdditionnel: null,
    valableDu,
    valableAu,
  });
  const code = (c: Partial<CodeTaxe> & Pick<CodeTaxe, 'code' | 'libelle' | 'sens'>): CodeTaxe => ({
    id: c.code,
    compteTaxe: { numero: '443100', libelle: 'TVA facturée' },
    compteMiroir: null,
    compteAttente: null,
    exigibilite: null,
    prixTtc: false,
    rubrique: null,
    actif: true,
    tauxEnVigueur: '19,25',
    versions: [],
    ...c,
  });

  it('adresse : dossier encodé, date toujours envoyée', () => {
    expect(adresseTaxes('d/1', '2026-12-18')).toBe('/dossiers/d%2F1/taxes?date=2026-12-18');
  });

  it('date du jour en heure locale et dates valides seulement', () => {
    expect(aujourdhui(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(dateValide('2026-12-18')).toBe(true);
    for (const d of ['2026-02-30', '2026-13-01', '18/12/2026', '', '2026-1-5']) expect([d, dateValide(d)]).toEqual([d, false]);
  });

  it('période, version en vigueur bornes comprises, taux affiché et décomposition', () => {
    const versions = [version('a', '2025-01-01', '2025-12-31', '18,5'), version('b', '2026-01-01', null)];
    expect(periode(versions[0])).toBe('du 01/01/2025 au 31/12/2025');
    expect(periode(versions[1])).toBe('depuis le 01/01/2026');
    expect(versionEnVigueur(versions, '2025-12-31')?.id).toBe('a');
    expect(versionEnVigueur(versions, '2026-01-01')?.id).toBe('b');
    expect(versionEnVigueur(versions, '2024-12-31')).toBeUndefined();
    expect(tauxAffiche('19,25')).toBe('19,25 %');
    expect(tauxAffiche(null)).toBe('Aucun à cette date');
    expect(decomposition({ ...versions[1], tauxPrincipal: '17,5', tauxAdditionnel: '10' })).toBe('17,5 % + 10 % de centimes additionnels');
    expect(decomposition(versions[1])).toBeNull();
  });

  it('filtre par sens et recherche sans accents sur le code, le libellé ou le compte', () => {
    const codes = [
      code({ code: 'TVAC', libelle: 'TVA collectée', sens: 'VENTE' }),
      code({ code: 'AIR', libelle: 'Acompte d’impôt', sens: 'RETENUE', compteTaxe: { numero: '447200', libelle: 'AIR' } }),
    ];
    expect(FILTRES_SENS.map((f) => f.value)).toEqual(['', 'VENTE', 'ACHAT', 'POUR_COMPTE', 'RETENUE']);
    expect(filtrerTaxes(codes, { sens: '', recherche: '' }).map((c) => c.code)).toEqual(['TVAC', 'AIR']);
    expect(filtrerTaxes(codes, { sens: 'RETENUE', recherche: '' }).map((c) => c.code)).toEqual(['AIR']);
    expect(filtrerTaxes(codes, { sens: '', recherche: ' COLLECTEE ' }).map((c) => c.code)).toEqual(['TVAC']);
    expect(filtrerTaxes(codes, { sens: '', recherche: '4472' }).map((c) => c.code)).toEqual(['AIR']);
    expect(filtrerTaxes(codes, { sens: 'VENTE', recherche: 'air' })).toEqual([]);
  });

  it('sans le droit (403) : le refus seul, jamais la liste vide « classeur pas encore importé »', () => {
    expect(erreurTaxes(new ApiError(403, 'FORBIDDEN', 'Interdit'))).toEqual({
      message: 'Votre compte n’a pas le droit de consulter les codes de taxe.',
      refus: true,
    });
    expect(erreurTaxes(new ApiError(500, 'INTERNAL', 'Erreur'))).toEqual({
      message: 'Les codes de taxe ne peuvent pas être chargés. Réessayez dans un instant.',
      refus: false,
    });
    expect(erreurTaxes(new Error('réseau')).refus).toBe(false);
    const page = readFileSync(join(__dirname, '../app/(app)/taxes/page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(page).toContain('dossiers && dossiers.length > 0 && !refus && (');
  });

  it('tenue (R1e-3) : la page n’appelle aucune méthode, la bibliothèque a deux POST et deux PUT, jamais DELETE ; boutons derrière le droit de tenue', () => {
    const page = readFileSync(join(__dirname, '../app/(app)/taxes/page.tsx'), 'utf8');
    const lib = read(join(app, 'lib', 'taxes.ts'));
    expect(page).not.toMatch(/method:/);
    expect([...lib.matchAll(/method:\s*'(POST|PUT|PATCH|DELETE)'/g)].map((m) => m[1]).sort()).toEqual(['POST', 'POST', 'PUT', 'PUT']);
    expect(page.replace(/\s+/g, ' ')).toContain('const peutTenir = can(profile, DROIT_TENIR_TAXES);');
    expect(page).toContain('Consultation seule');
    expect(page).toContain('Nouveau code');
    expect(page).toContain('Nouveau taux daté');
    expect(page).toContain('ConfirmDialog');
    expect(page).toContain('Régler la tolérance');
    expect(droitLisible(DROIT_TAXES)).toBe('Consulter les codes de taxe et leurs taux');
    expect(droitLisible(DROIT_TENIR_TAXES)).toBe('Tenir les codes de taxe : créer un code, ajouter un taux daté, désactiver, régler la tolérance');
  });

  it('corps envoyés : nouveau code et taux daté, premiers refus à l’écran, tolérance saisie', () => {
    const v = { ...versionVide('2026-01-01'), taux: ' 19,25 ' };
    expect(corpsVersion(v)).toEqual({
      ok: true,
      corps: { taux: '19,25', tauxPrincipal: null, tauxAdditionnel: null, valableDu: '2026-01-01', valableAu: null },
    });
    expect(corpsVersion({ ...v, decompose: true, tauxPrincipal: '17,5', tauxAdditionnel: '10', valableAu: '2026-12-31' })).toEqual({
      ok: true,
      corps: { taux: null, tauxPrincipal: '17,5', tauxAdditionnel: '10', valableDu: '2026-01-01', valableAu: '2026-12-31' },
    });
    expect(corpsVersion({ ...v, taux: '' })).toEqual({ ok: false, erreurs: ['Le taux est obligatoire.'] });
    expect(corpsVersion({ ...v, taux: '101' })).toEqual({ ok: false, erreurs: ['Le taux est un pourcentage de 0 à 100, quatre décimales au plus.'] });
    expect(corpsVersion({ ...v, valableAu: '2025-12-31' })).toEqual({ ok: false, erreurs: ['La date de fin précède la date de début.'] });
    expect(corpsVersion({ ...v, valableDu: '' })).toEqual({ ok: false, erreurs: ['La date de début est obligatoire et réelle.'] });

    const code = {
      ...nouveauCodeVide(),
      code: 'tvs',
      libelle: ' TVA sur services ',
      sens: 'POUR_COMPTE' as const,
      compteTaxe: '445400',
      compteMiroir: '443200',
      version: v,
    };
    expect(corpsNouveauCode(code)).toEqual({
      ok: true,
      corps: {
        code: 'TVS',
        libelle: 'TVA sur services',
        sens: 'POUR_COMPTE',
        compteTaxe: '445400',
        compteMiroir: '443200',
        compteAttente: null,
        exigibilite: null,
        rubrique: null,
        prixTtc: false,
        taux: '19,25',
        tauxPrincipal: null,
        tauxAdditionnel: null,
        valableDu: '2026-01-01',
        valableAu: null,
      },
    });
    expect(corpsNouveauCode({ ...code, compteMiroir: '' })).toEqual({ ok: false, erreurs: ['Une taxe « pour compte » a un compte miroir.'] });
    expect(corpsNouveauCode({ ...code, compteAttente: '445400' })).toEqual({ ok: false, erreurs: ['Le compte d’attente est distinct du compte de taxe.'] });
    expect(corpsNouveauCode(nouveauCodeVide())).toEqual({
      ok: false,
      erreurs: [
        'Le code compte de 1 à 12 caractères : lettres majuscules, chiffres, « - » ou « _ ».',
        'Le libellé est obligatoire.',
        'Choisissez le sens de la taxe.',
        'Choisissez le compte de taxe.',
        'Le taux est obligatoire.',
      ],
    });
    expect([lireToleranceSaisie('0'), lireToleranceSaisie(' 10 '), lireToleranceSaisie('11'), lireToleranceSaisie('1,5'), lireToleranceSaisie('')]).toEqual([
      0,
      10,
      null,
      null,
      null,
    ]);
    expect(messageTenue(new ApiError(409, 'CONFLICT', 'Le code TVAC est déjà inactif.'), 'défaut')).toBe('Le code TVAC est déjà inactif.');
    expect(messageTenue(new ApiError(500, 'ERREUR', 'trace'), 'défaut')).toBe('défaut');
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

describe('écritures (R1c-1)', () => {
  const l = (compteId: string, debit = '', credit = '') => ({ compteId, libelle: '', debit, credit });

  it('montants : francs entiers, espaces tolérées ; décimales, signes et lettres refusés', () => {
    expect(lireMontant('1 250 000')).toBe(1250000);
    expect(lireMontant('1\u202f250')).toBe(1250);
    expect(lireMontant('')).toBe(0);
    expect(lireMontant('12,5')).toBeNull();
    expect(lireMontant('-3')).toBeNull();
    expect(lireMontant('abc')).toBeNull();
    expect(montant(1250000).replace(/\s/g, ' ')).toBe('1 250 000');
  });

  it('totaux, écart et ligne qui équilibre sur la contrepartie du journal (D111)', () => {
    const lignes = [l('605', '250000'), l('445', '48125')];
    expect(bilan(lignes)).toEqual({ debit: 298125, credit: 0, ecart: 298125, illisibles: [] });
    expect(ligneDeContrepartie(lignes, '521')).toEqual({ compteId: '521', libelle: '', debit: '', credit: '298125' });
    expect(ligneDeContrepartie([l('521', '10'), l('706', '', '10')], '521')).toBeNull();
    expect(ligneDeContrepartie(lignes, null)).toBeNull();
    expect(bilan([l('605', '1,5')]).illisibles).toEqual([1]);
  });

  it('anomalies avant la validation : deux lignes, équilibre, contrepartie (même règle que l’API)', () => {
    expect(anomaliesSaisie([l('605', '5')], { id: '521', numero: '521000' })).toEqual([
      'Au moins deux lignes sont nécessaires.',
      expect.stringContaining('Pièce déséquilibrée'),
      'Aucune ligne sur le compte de contrepartie du journal (521000).',
    ]);
    expect(anomaliesSaisie([l('605', '5'), l('521', '', '5')], { id: '521', numero: '521000' })).toEqual([]);
  });

  it('corps envoyé : lignes vides ignorées, montants convertis ; erreurs avant l’envoi', () => {
    const s = {
      journalId: 'j',
      datePiece: '2026-11-03',
      libelle: ' Achat ',
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes: [l('605', '250 000'), l('521', '', '250000'), l('')],
    };
    const r = corpsDeSaisie(s);
    expect(r).toEqual({
      ok: true,
      corps: {
        journalId: 'j',
        datePiece: '2026-11-03',
        libelle: 'Achat',
        referenceJustificatif: null,
        dateJustificatif: null,
        lignes: [
          { compteId: '605', libelle: 'Achat', debit: 250000, credit: 0 },
          { compteId: '521', libelle: 'Achat', debit: 0, credit: 250000 },
        ],
      },
    });
    const mauvais = corpsDeSaisie({ ...s, libelle: '', lignes: [l('605', '5', '5'), l('', '3')] });
    expect(mauvais.ok).toBe(false);
    expect(!mauvais.ok && mauvais.erreurs).toEqual([
      'Le libellé de la pièce est obligatoire.',
      'Ligne 1 : un montant au débit ou au crédit, pas les deux, pas aucun.',
      'Ligne 2 : choisissez un compte.',
    ]);
  });

  it('journaux de saisie : actifs, sans les à-nouveaux ; nouvelle pièce : date du jour et deux lignes vides', () => {
    const j = (code: string, type: string, actif = true) => ({ id: code, code, libelle: code, type, actif, contrepartie: null }) as never;
    expect(journauxDeSaisie([j('AC', 'ACHATS'), j('AN', 'A_NOUVEAUX'), j('X', 'OD', false)]).map((x: { code: string }) => x.code)).toEqual(['AC']);
    expect(saisieDe(null, 'j', '2026-12-14')).toMatchObject({ journalId: 'j', datePiece: '2026-12-14', lignes: [{ compteId: '' }, { compteId: '' }] });
    expect(adressePieces('d 1', { journal: 'j', mois: '2026-11', statut: '' })).toBe('/dossiers/d%201/pieces?journal=j&mois=2026-11');
  });

  it('la taxe d’une ligne existante est renvoyée telle quelle, et absente sur les autres lignes (R1e-2a)', () => {
    const ligne = (rang: number, compteId: string, debit: number, credit: number, taxe: unknown = null) =>
      ({ rang, compteId, compteNumero: compteId, compteLibelle: compteId, libelle: null, debit, credit, taxe }) as never;
    const piece = {
      id: 'p',
      journal: { id: 'VE', code: 'VE', libelle: 'Ventes', compteContrepartieId: null, contrepartieNumero: null },
      datePiece: '2026-03-01',
      libelle: 'Vente',
      referenceJustificatif: null,
      dateJustificatif: null,
      lignes: [
        ligne(1, '411100', 119250, 0),
        ligne(2, '701000', 0, 100000),
        ligne(3, '443100', 0, 19250, { codeTaxeId: 't', code: 'TVAC', versionId: 'v', taux: '19,25', base: 100000, montantAttendu: 19250 }),
      ],
    } as never;
    const s = saisieDe(piece, 'x', '2026-12-18');
    expect(s.lignes[2].taxe).toEqual({ codeTaxeId: 't', base: 100000, code: 'TVAC', taux: '19,25' });
    const r = corpsDeSaisie(s);
    expect(r.ok).toBe(true);
    const lignes = (r as unknown as { corps: { lignes: Record<string, unknown>[] } }).corps.lignes;
    expect(lignes[2].taxe).toEqual({ codeTaxeId: 't', base: 100000 });
    expect('taxe' in lignes[0]).toBe(false);
    expect('taxe' in lignes[1]).toBe(false);
  });

  it('écran : saisie et validation derrière leur droit, validation et suppression confirmées, contrepassation aux lignes figées', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/ecritures/page.tsx'), 'utf8');
    expect(DROIT_SAISIR).toBe('finance.entry.create');
    expect(DROIT_VALIDER).toBe('finance.entry.validate');
    expect(source).toContain('const peutSaisir = can(profile, DROIT_SAISIR);');
    expect(source).toContain('const peutValider = can(profile, DROIT_VALIDER);');
    expect(source).toContain('modifiable={peutSaisir &&');
    expect(source).toContain('actionsPossibles(edition.piece, profile?.userId, { saisir: peutSaisir, valider: peutValider })');
    expect(source).toContain('title="Valider cette pièce ?"');
    // Le bouton ouvre la confirmation ; seule la confirmation valide.
    expect(source).toContain('onClick={() => setValidation(true)}');
    expect(source.match(/executer\(onValider/g)).toHaveLength(1);
    expect(source).toContain('onConfirm={() => void executer(onValider,');
    expect(source).toContain('disabled={busy || modifiee}');
    expect(source).toContain('const lignesFigees = !!piece?.pieceContrepassee;');
    expect(source.match(/<ConfirmDialog/g)).toHaveLength(2);
    expect(droitLisible('finance.entry.create')).toBe('Saisir, modifier et contrepasser les écritures (brouillons)');
    expect(droitLisible('finance.entry.validate')).toBe('Valider les pièces des autres (numéro définitif)');
  });
});

describe('validation et contrepassation (R1c-2)', () => {
  const piece = (surcharge: Record<string, unknown> = {}) =>
    ({
      statut: 'BROUILLON',
      creePar: 'a',
      modifieePar: ['b'],
      anomalies: [],
      contrepassation: null,
      ...surcharge,
    }) as never;
  const tous = { saisir: true, valider: true };

  it('personne ne valide ce qu’il a saisi ou modifié ; la raison est annoncée', () => {
    expect(actionsPossibles(piece(), 'c', tous)).toMatchObject({ modifier: true, valider: true, pourquoiPasValider: null, contrepasser: false });
    for (const auteur of ['a', 'b']) {
      const r = actionsPossibles(piece(), auteur, tous);
      expect(r.valider).toBe(false);
      expect(r.pourquoiPasValider).toContain('une autre personne habilitée');
    }
    expect(actionsPossibles(piece({ anomalies: ['x'] }), 'c', tous)).toMatchObject({
      valider: false,
      pourquoiPasValider: 'Corrigez les anomalies avant la validation.',
    });
    expect(actionsPossibles(piece(), 'c', { saisir: true, valider: false })).toMatchObject({ valider: false, pourquoiPasValider: null });
    expect(actionsPossibles(piece(), undefined, tous).valider).toBe(true);
  });

  it('pièce validée : ni modifiable ni validable ; contrepassée une fois, par qui saisit', () => {
    const validee = piece({ statut: 'VALIDEE' });
    expect(actionsPossibles(validee, 'c', tous)).toMatchObject({ modifier: false, valider: false, pourquoiPasValider: null, contrepasser: true });
    expect(actionsPossibles(validee, 'c', { saisir: false, valider: true }).contrepasser).toBe(false);
    expect(actionsPossibles(piece({ statut: 'VALIDEE', contrepassation: { id: 'x', numero: null } }), 'c', tous).contrepasser).toBe(false);
  });

  it('« Corriger la pièce » (D128) : pièce validée pas encore contrepassée, par qui saisit ; deux brouillons créés par une seule route', () => {
    expect(actionsPossibles(piece({ statut: 'VALIDEE' }), 'a', tous).corriger).toBe(true);
    expect(actionsPossibles(piece(), 'c', tous).corriger).toBe(false);
    expect(actionsPossibles(piece({ statut: 'VALIDEE' }), 'c', { saisir: false, valider: true }).corriger).toBe(false);
    expect(actionsPossibles(piece({ statut: 'VALIDEE', contrepassation: { id: 'x', numero: 'BQ1-2026-000002' } }), 'c', tous).corriger).toBe(false);
    const source = readFileSync(join(__dirname, '..', 'app', '(app)', 'ecritures', 'page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(source).toContain('Corriger la pièce');
    expect(source).toContain('await corrigerPiece(dossierId, edition.piece.id, datePiece)');
    expect(source).toContain('setEdition({ piece: correction })');
    expect(readFileSync(join(__dirname, '..', 'lib', 'ecritures.ts'), 'utf8')).toContain('/correction`');
  });

  it('pas de doublon (D128) : la pièce corrigée attend sa contrepassation ; la contrepassation ne se supprime pas avant elle', () => {
    const corrigee = piece({ pieceCorrigee: { id: 'o', numero: 'BQ1-2026-000001', contrepassationValidee: false } });
    expect(actionsPossibles(corrigee, 'c', tous)).toMatchObject({
      valider: false,
      pourquoiPasValider: 'Validez d’abord la contrepassation de la pièce BQ1-2026-000001 : sinon l’opération compterait deux fois.',
    });
    expect(actionsPossibles(piece({ pieceCorrigee: { id: 'o', numero: 'X', contrepassationValidee: true } }), 'c', tous).valider).toBe(true);
    expect(actionsPossibles(piece({ correctionEnAttente: { id: 'k' } }), 'c', tous).supprimer).toBe(false);
    expect(actionsPossibles(piece(), 'c', tous).supprimer).toBe(true);
    const source = readFileSync(join(__dirname, '..', 'app', '(app)', 'ecritures', 'page.tsx'), 'utf8');
    expect(source).toContain('<Badge tone="neutral">Contrepassation en attente</Badge>');
    expect(source).toContain('{p.contrepassee && <Badge tone="warn">Contrepassée</Badge>}');
    expect(source).toContain('actions?.supprimer !== false');
  });
});

describe('éditions (R1d)', () => {
  it('période par défaut : du début de l’exercice à aujourd’hui, ou toute l’année hors exercice', () => {
    const ex = { debut: '2026-01-01', fin: '2026-12-31' };
    expect(periodeParDefaut(ex, '2026-11-14')).toEqual({ du: '2026-01-01', au: '2026-11-14' });
    expect(periodeParDefaut(ex, '2027-02-01')).toEqual({ du: '2026-01-01', au: '2026-12-31' });
    expect(periodeParDefaut(ex, '2025-06-01')).toEqual({ du: '2026-01-01', au: '2026-12-31' });
  });

  it('adresse : seuls les filtres de l’édition choisie partent ; export sur /csv', () => {
    const f = { exercice: 'e', du: '2026-11-01', au: '2026-11-30', classe: '5', journal: 'j', compteDe: '4', compteA: '5' };
    expect(adresseEdition('d', 'balance', f)).toBe('/dossiers/d/editions/balance?exercice=e&du=2026-11-01&au=2026-11-30&classe=5');
    expect(adresseEdition('d', 'grand-livre', f)).toBe('/dossiers/d/editions/grand-livre?exercice=e&du=2026-11-01&au=2026-11-30&compteDe=4&compteA=5');
    expect(adresseEdition('d', 'journal', f, 'csv')).toBe('/dossiers/d/editions/journal/csv?exercice=e&du=2026-11-01&au=2026-11-30&journal=j');
    expect(adresseEdition('d', 'balance', f, 'pdf')).toBe('/dossiers/d/editions/balance/pdf?exercice=e&du=2026-11-01&au=2026-11-30&classe=5');
    expect(FORMATS.map((x) => [x.value, x.label])).toEqual([
      ['csv', 'CSV'],
      ['pdf', 'PDF'],
      ['xlsx', 'Excel'],
    ]);
  });

  it('édition provisoire (D128) : « provisoire=true » sur toute édition et tout export, jamais par défaut ; portée annoncée', () => {
    const f = { exercice: 'e', du: '2026-11-01', au: '2026-11-30' };
    expect(adresseEdition('d', 'balance', f)).not.toContain('provisoire');
    expect(adresseEdition('d', 'journal', { ...f, provisoire: true })).toBe(
      '/dossiers/d/editions/journal?exercice=e&du=2026-11-01&au=2026-11-30&provisoire=true',
    );
    expect(adresseEdition('d', 'grand-livre', { ...f, provisoire: true }, 'pdf')).toContain('/grand-livre/pdf?');
    expect(adresseEdition('d', 'grand-livre', { ...f, provisoire: true }, 'pdf')).toContain('provisoire=true');
    expect(phrasePortee({ provisoire: true, brouillons: 2 })).toBe(
      'Édition provisoire : pièces validées et 2 brouillons, qui peuvent encore changer. Elle ne vaut pas édition comptable.',
    );
    expect(phrasePortee({ provisoire: false, brouillons: 1 })).toBe(
      '1 brouillon de la période n’est pas compris : cochez « Inclure les brouillons » pour une édition provisoire.',
    );
    expect(phrasePortee({ provisoire: false, brouillons: 0 })).toBeNull();
    expect(phrasePortee({ provisoire: true, brouillons: 0 })).toBe(
      'Édition provisoire : aucun brouillon sur la période, elle ne comprend que des pièces validées.',
    );
    const source = readFileSync(join(__dirname, '../app/(app)/editions/page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(source).toContain('Inclure les brouillons (édition provisoire)');
    expect(source).toContain("useState<FiltreEdition>({ exercice: '', du: '', au: '' })");
    expect(source).toContain('const provisoire = !!resultat?.donnees.provisoire;');
    expect(source).toContain('<Badge tone="neutral">Brouillon</Badge>');
    expect(readFileSync(join(__dirname, '..', 'lib', 'editions.ts'), 'utf8')).toContain("${f.provisoire ? '-provisoire' : ''}");
  });

  it('compléments (R1g, D133) : niveau, racines et comptes sans mouvement pour la balance seule ; racine du grand livre à la place de la plage', () => {
    const f = { exercice: 'e', du: '2026-11-01', au: '2026-11-30' };
    const base = '/dossiers/d/editions/balance?exercice=e&du=2026-11-01&au=2026-11-30';
    expect(adresseEdition('d', 'balance', { ...f, niveau: 'comptes' as const })).toBe(base);
    expect(adresseEdition('d', 'balance', { ...f, niveau: 'sous-totaux' as const, longueurRacine: '3' })).toBe(`${base}&niveau=sous-totaux`);
    expect(adresseEdition('d', 'balance', { ...f, niveau: 'regroupee' as const, longueurRacine: '3', sansMouvement: true }, 'xlsx')).toBe(
      '/dossiers/d/editions/balance/xlsx?exercice=e&du=2026-11-01&au=2026-11-30&niveau=regroupee&longueurRacine=3&sansMouvement=true',
    );
    expect(adresseEdition('d', 'journal', { ...f, niveau: 'regroupee' as const, sansMouvement: true, racine: '40' })).toBe(
      '/dossiers/d/editions/journal?exercice=e&du=2026-11-01&au=2026-11-30',
    );
    expect(adresseEdition('d', 'grand-livre', { ...f, racine: '401', compteDe: '4', compteA: '5' })).toBe(
      '/dossiers/d/editions/grand-livre?exercice=e&du=2026-11-01&au=2026-11-30&racine=401',
    );
    expect(NIVEAUX.map((n) => n.value)).toEqual(['comptes', 'sous-totaux', 'regroupee']);
    const source = readFileSync(join(__dirname, '../app/(app)/editions/page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(source).toContain('Comptes sans mouvement (comptes actifs du plan, à zéro)');
    expect(source).toContain("{filtre.niveau === 'regroupee' && (");
    expect(source).toContain('disabled={!!filtre.racine}');
    expect(source).toContain("className={l.genre === 'sous-total' ? 'font-semibold' : undefined}");
    expect(source).toContain('Total de la racine {g.racine.racine}');
  });

  it('solde signé : D débiteur, C créditeur', () => {
    const f = (n: number) => String(n);
    expect(soldeSigne(1200, f)).toBe('1200 D');
    expect(soldeSigne(-300, f)).toBe('300 C');
    expect(soldeSigne(0, f)).toBe('0');
  });

  it('écran : export derrière son droit, impression de la seule édition, pièces validées annoncées', () => {
    const source = readFileSync(join(__dirname, '../app/(app)/editions/page.tsx'), 'utf8');
    const css = readFileSync(join(__dirname, '../../../packages/ui/styles/ecrans-communs.css'), 'utf8');
    expect(DROIT_EXPORTER).toBe('finance.report.export');
    expect(source).toContain('const peutExporter = can(profile, DROIT_EXPORTER);');
    expect(source).toContain('{peutExporter &&');
    expect(source).toContain('onClick={() => void exporter(f.value)}');
    expect(source).toContain("document.body.dataset.print = 'edition';");
    expect(source).toContain('className="edition-imprimable');
    expect(css).toContain("body[data-print='edition'] .edition-imprimable");
    expect(source).toContain('sur les pièces validées. Cochez « Inclure les brouillons » pour une édition provisoire.');
    expect(droitLisible('finance.report.export')).toBe('Exporter les éditions comptables (CSV, PDF, Excel ; tracé)');
  });
});

describe('mise en page relevée sur les captures du 2026-12-15', () => {
  const page = (chemin: string) => read(join(app, 'app/(app)', chemin));
  it('accueil : chaque cadre a sa marge intérieure (le cadre commun n’en a pas ; G-c : cartes des sociétés en vue groupe)', () => {
    const source = page('page.tsx');
    const cadres = source.match(/<Card[^>]*>/g) ?? [];
    expect(cadres.length).toBeGreaterThan(0);
    expect(source.match(/<Card[^>]*>\s*<div className="[^"]*\bp[xy]-\d/g)).toHaveLength(cadres.length);
  });
  it('éditions : filtres, boutons et résultat ont leur marge ; le choix de l’exercice tient sur sa largeur', () => {
    const source = page('editions/page.tsx');
    expect(source).toMatch(/<\/Toolbar>\s*<div className="px-4 py-3">/);
    expect(source).toContain('minmax(14rem,1fr)');
    expect(source).toMatch(/className="edition-imprimable px-4 /);
  });
  it('écritures : numéro et pastilles, montants et bouton « Modifier » ont une largeur minimale', () => {
    const source = page('ecritures/page.tsx');
    expect(source).toMatch(/id: 'numero',[\s\S]{0,200}?min: 15,/);
    expect(source).toMatch(/id: 'debit',[^}]*min: 9, nowrap: true/);
    expect(source).toMatch(/id: 'credit',[^}]*min: 9, nowrap: true/);
    expect(source).toMatch(/id: 'actions',[\s\S]{0,200}?min: 8,/);
  });
  it('« Mon compte » (commun aux plateformes) : « Révoquer » tient sur une ligne', () => {
    const source = read(join(repo, 'packages/ui/screens/account-screen.tsx'));
    expect(source).toMatch(/id: 'actions',\s*weight: 1\.4,[\s\S]{0,120}?min: 8,/);
  });
});

describe('saisie de la ligne de taxe (R1e-2b, D120)', () => {
  const resume = (numero: string) => ({ numero, libelle: numero });
  const code = (c: Partial<CodeTaxe> & Pick<CodeTaxe, 'id' | 'code' | 'sens'>): CodeTaxe => ({
    libelle: `Code ${c.code}`,
    compteTaxe: resume('443100'),
    compteMiroir: null,
    compteAttente: null,
    exigibilite: null,
    prixTtc: false,
    rubrique: null,
    actif: true,
    tauxEnVigueur: '19,25',
    versions: [],
    ...c,
  });
  const comptes = [
    { id: 'c411', numero: '411000' },
    { id: 'c701', numero: '701000' },
    { id: 'c605', numero: '605000' },
    { id: 'c244', numero: '244000' },
    { id: 'c443', numero: '443100' },
    { id: 'c4432', numero: '443200' },
    { id: 'c4454', numero: '445400' },
    { id: 'c4471', numero: '447100' },
  ];
  const tvac = code({ id: 't1', code: 'TVAC', sens: 'VENTE' });
  const tvas = code({ id: 't2', code: 'TVAS', sens: 'POUR_COMPTE', compteTaxe: resume('445400'), compteMiroir: resume('443200') });
  const ligne = (compteId: string, debit: string, credit: string, taxe: LigneSaisie['taxe'] = null): LigneSaisie => ({
    compteId,
    libelle: '',
    debit,
    credit,
    taxe,
  });

  it('taux en dix-millièmes de point et taxe arrondie au franc, en entiers, comme l’API', () => {
    expect(tauxEnDixMilliemes('19,25')).toBe(192500);
    expect(tauxEnDixMilliemes(' 5.5 ')).toBe(55000);
    expect(tauxEnDixMilliemes('100')).toBe(1000000);
    for (const faux of ['100,0001', '19,25 %', '-1', '1,23456', '', '101']) expect(tauxEnDixMilliemes(faux)).toBeNull();
    expect(montantTaxe(100000, '19,25')).toBe(19250);
    expect(montantTaxe(2, '25')).toBe(1);
    expect(montantTaxe(1, '18,5')).toBe(0);
    expect(montantTaxe(123457, '19,25')).toBe(23765);
    expect(montantTaxe(9_999_999_999_999, '19,25')).toBe(1_925_000_000_000);
    expect(montantTaxe(-1, '19,25')).toBeNull();
    expect(montantTaxe(1.5, '19,25')).toBeNull();
    expect(montantTaxe(100, '19,25 %')).toBeNull();
  });

  it('codes proposés, côté et comptes par défaut', () => {
    expect(
      codesSaisissables([
        tvac,
        code({ id: 'x', code: 'ANC', sens: 'VENTE', actif: false }),
        code({ id: 'y', code: 'AIR', sens: 'RETENUE', tauxEnVigueur: null }),
      ]),
    ).toEqual([tvac]);
    expect(coteParDefaut('ACHAT')).toBe('debit');
    expect(['VENTE', 'POUR_COMPTE', 'RETENUE'].map((s) => coteParDefaut(s as never))).toEqual(['credit', 'credit', 'credit']);
    expect(comptesDuCode(tvac).map((c) => c.numero)).toEqual(['443100']);
    expect(comptesDuCode({ ...tvac, compteAttente: resume('447100') }).map((c) => c.numero)).toEqual(['443100', '447100']);
  });

  it('base proposée : lignes sans taxe des classes 2, 6 et 7', () => {
    const taxe = { codeTaxeId: 't1', base: 5, code: 'TVAC', taux: '19,25' };
    expect(
      baseSuggeree(
        [
          ligne('c411', '119250', ''),
          ligne('c701', '', '100000'),
          ligne('c605', '3000', ''),
          ligne('c244', '500', ''),
          ligne('c443', '', '19250', taxe),
          ligne('c701', '', '7', taxe),
        ],
        comptes,
      ),
    ).toBe(103500);
    expect(baseSuggeree([ligne('c411', '1000', '')], comptes)).toBe(0);
  });

  it('lignes ajoutées : une ligne, ou deux pour une taxe pour compte ; chaque refus expliqué', () => {
    expect(lignesDeTaxe(tvac, 100000, 'credit', '443100', comptes)).toEqual({
      ok: true,
      lignes: [{ compteId: 'c443', libelle: 'Code TVAC', debit: '', credit: '19250', taxe: { codeTaxeId: 't1', base: 100000, code: 'TVAC', taux: '19,25' } }],
    });
    const deux = lignesDeTaxe(tvas, 50000, 'debit', '445400', comptes);
    expect(deux).toEqual({
      ok: true,
      lignes: [
        { compteId: 'c4454', libelle: 'Code TVAS', debit: '9625', credit: '', taxe: { codeTaxeId: 't2', base: 50000, code: 'TVAS', taux: '19,25' } },
        { compteId: 'c4432', libelle: 'Code TVAS', debit: '', credit: '9625' },
      ],
    });
    const refus = (r: ReturnType<typeof lignesDeTaxe>) => (r.ok ? null : r.erreur);
    expect(refus(lignesDeTaxe({ ...tvac, tauxEnVigueur: null }, 100, 'credit', '443100', comptes))).toBe(
      'Aucun taux du code TVAC n’est valable à la date de la pièce.',
    );
    for (const base of [0, -5, NaN, 1.5])
      expect(refus(lignesDeTaxe(tvac, base, 'credit', '443100', comptes))).toBe('Base hors taxe : un montant en francs entiers, plus grand que zéro.');
    expect(refus(lignesDeTaxe(tvac, 2, 'credit', '443100', comptes))).toBe('La taxe calculée sur 2 F est nulle : aucune ligne à ajouter.');
    expect(refus(lignesDeTaxe(tvac, 100, 'credit', '443900', comptes))).toBe(
      'Le compte 443900 du code TVAC n’est pas ouvert à la saisie (inactif ou collectif).',
    );
    expect(refus(lignesDeTaxe({ ...tvas, compteMiroir: null }, 100, 'debit', '445400', comptes))).toBe('Le code TVAS n’a pas de compte miroir.');
  });

  it('anomalies : 1 F d’écart accepté, 50 F signalé, taux du code à la date prioritaire, code sans taux', () => {
    const taxe = { codeTaxeId: 't1', base: 100000, code: 'TVAC', taux: '19,25' };
    const piece = (credit: string) => [ligne('c411', String(100000 + Number(credit)), ''), ligne('c701', '', '100000'), ligne('c443', '', credit, taxe)];
    expect(anomaliesSaisie(piece('19251'), null)).toEqual([]);
    expect(anomaliesSaisie(piece('19300'), null)).toEqual([
      `Ligne 3 : taxe TVAC de ${montant(19300)} F pour une base de ${montant(100000)} F, ${montant(19250)} F attendus (1 F d’écart au plus).`,
    ]);
    expect(anomaliesSaisie(piece('18500'), null, new Map([['t1', '18,5']]))).toEqual([]);
    // Tolérance du dossier (D122) : 0 F refuse le franc d'écart, 3 F admet 19 253.
    expect(anomaliesSaisie(piece('19251'), null, undefined, 0)).toEqual([
      `Ligne 3 : taxe TVAC de ${montant(19251)} F pour une base de ${montant(100000)} F, ${montant(19250)} F attendus (aucun écart admis).`,
    ]);
    expect(anomaliesSaisie(piece('19253'), null, undefined, 3)).toEqual([]);
    expect(anomaliesSaisie(piece('19250'), null, new Map([['t1', null]]))).toEqual(['Ligne 3 : aucun taux du code TVAC n’est valable à la date de la pièce.']);
    expect(tauxDeLaLigne(taxe)).toBe('19,25');
    expect(tauxDeLaLigne(taxe, new Map([['autre', '5,5']]))).toBe('19,25');
    expect(tauxDeLaLigne(taxe, new Map([['t1', '18,5']]))).toBe('18,5');
  });

  it('écran : bouton réservé au droit de lire les taxes, absent d’une contrepassation ; seul { codeTaxeId, base } part à l’API', () => {
    const page = read(join(app, 'app/(app)/ecritures/page.tsx')).replace(/\s+/g, ' ');
    expect(page).toContain('const peutTaxer = can(profile, DROIT_TAXES);');
    expect(page).toContain('const taxable = peutTaxer && modifiable && !lignesFigees;');
    expect(page).toContain('Retirer la taxe');
    expect(page).toContain('Ajouter une taxe');
    const r = corpsDeSaisie({
      journalId: 'VE',
      datePiece: '2026-11-15',
      libelle: 'Vente',
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes: [
        ligne('c411', '119250', ''),
        ligne('c701', '', '100000'),
        ligne('c443', '', '19250', { codeTaxeId: 't1', base: 100000, code: 'TVAC', taux: '19,25' }),
      ],
    });
    expect(r.ok && (r.corps.lignes as Record<string, unknown>[])[2].taxe).toEqual({ codeTaxeId: 't1', base: 100000 });
  });
});

describe('saisie rapide (R1f-1, D114, défauts D123)', () => {
  const ok = (texte: string) => {
    const r = evaluerMontant(texte);
    if (!r.ok) throw new Error(`${texte} : ${r.erreur}`);
    return r.valeur;
  };
  const refus = (texte: string) => {
    const r = evaluerMontant(texte);
    return r.ok ? `accepté : ${r.valeur}` : r.erreur;
  };

  it('calculs : abréviations k et m, virgule française, pourcentage, priorités et parenthèses, arrondi au franc', () => {
    expect(ok('250k')).toBe(250_000);
    expect(ok('1,5m')).toBe(1_500_000);
    expect(ok('1.5M')).toBe(1_500_000);
    expect(ok('1 250 000')).toBe(1_250_000);
    expect(ok('250000*19,25%')).toBe(48_125);
    expect(ok('100000*19,25%')).toBe(19_250);
    expect(ok('100k+19,25%*100k')).toBe(119_250);
    expect(ok('2+3*4')).toBe(14);
    expect(ok('(2+3)*4')).toBe(20);
    expect(ok('10/4')).toBe(3); // 2,5 : la moitié vers le haut
    expect(ok('10/3')).toBe(3);
    expect(ok('5/2')).toBe(3);
    expect(ok('7×2')).toBe(14);
    expect(ok('-(-5)')).toBe(5);
    expect(ok('1000-200-300')).toBe(500); // de gauche à droite
    expect(ok('100/10/2')).toBe(5);
    // calcul exact : 0,1 + 0,2 n'a pas d'erreur d'arrondi
    expect(ok('(0,1+0,2)*10')).toBe(3);
    expect(ok('333333*3/999999')).toBe(1);
  });

  it('calculs refusés, sans jamais exécuter de code', () => {
    expect(refus('')).toBe('Montant vide.');
    expect(refus('10-20')).toBe('Montant négatif : saisissez-le dans l’autre colonne.');
    expect(refus('5/0')).toBe('Division par zéro.');
    expect(refus('5/(2-2)')).toBe('Division par zéro.');
    expect(refus('(5+2')).toBe('Parenthèse fermante manquante.');
    expect(refus('5+2)')).toBe('Parenthèse ouvrante manquante.');
    expect(refus('5+')).toBe('Calcul incomplet.');
    expect(refus('5,')).toBe('Chiffre attendu après la virgule.');
    expect(refus('alert(1)')).toBe('Caractère inattendu : « a ».');
    expect(refus('constructor')).toBe('Caractère inattendu : « c ».');
    expect(refus('1e5')).toBe('Caractère inattendu : « e ».');
    expect(refus('5kk')).toBe('Caractère inattendu : « k ».');
    expect(refus('99999999999999+1')).toBe('Montant trop grand (quatorze chiffres au plus).');
    expect(refus('1'.repeat(19))).toBe('Nombre trop long.');
    expect(refus('1+'.repeat(60) + '1')).toBe(`Calcul trop long (${LONGUEUR_MAX_CALCUL} caractères au plus).`);
    expect(refus('('.repeat(11) + '1' + ')'.repeat(11))).toBe('Trop de parenthèses imbriquées.');
    // l'analyseur ne s'appuie sur aucun évaluateur de code
    const source = read(join(app, 'lib/montant-saisi.ts')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(source).not.toMatch(/\beval\s*\(|new Function|Function\(/);
  });

  it('case débit ou crédit : un nombre simple reste tel quel, un calcul est remplacé par son résultat, une erreur garde le texte', () => {
    expect(estUnCalcul('1 250 000')).toBe(false);
    expect(estUnCalcul('250k')).toBe(true);
    expect(montantSaisi('1 250 000')).toEqual({ texte: '1 250 000', erreur: null });
    expect(montantSaisi('')).toEqual({ texte: '', erreur: null });
    expect(montantSaisi('250k')).toEqual({ texte: '250000', erreur: null });
    expect(montantSaisi('12+')).toEqual({ texte: '12+', erreur: 'Calcul incomplet.' });
  });

  it('« = » : le solde de la pièce du côté demandé, calculé sans la ligne en cours', () => {
    const l = (debit: string, credit = ''): LigneSaisie => ({ compteId: 'c', libelle: '', debit, credit });
    const lignes = [l('119250'), l('', '100000'), l('')];
    expect(soldePour(lignes, 2, 'credit')).toBe('19250');
    expect(soldePour(lignes, 2, 'debit')).toBeNull(); // c'est le crédit qui manque
    expect(soldePour([l('500'), l('', '500'), l('')], 2, 'credit')).toBeNull(); // déjà équilibrée
    expect(soldePour([l('500'), l('', '200')], 1, 'credit')).toBe('500'); // la ligne en cours ne compte pas
    expect(soldePour([l('250k'), l('')], 1, 'credit')).toBeNull(); // montant pas encore lu
  });

  it('recherche de compte : début du numéro, mots du libellé sans accents, plafond de propositions, compte désigné sans ambiguïté', () => {
    const comptes = [
      { id: 'a', numero: '571000', libelle: 'Caisse' },
      { id: 'b', numero: '521000', libelle: 'Banque locale' },
      { id: 'c', numero: '512200', libelle: 'Banque – Compte espèces de la clientèle (cantonné)' },
      { id: 'd', numero: '443100', libelle: 'État — TVA facturée sur ventes' },
    ];
    expect(normaliser('  État ÉCHÉANCE ')).toBe('etat echeance');
    expect(filtrerComptes(comptes, '5').map((c) => c.numero)).toEqual(['512200', '521000', '571000']);
    expect(filtrerComptes(comptes, '57').map((c) => c.id)).toEqual(['a']);
    expect(filtrerComptes(comptes, '10')).toEqual([]); // 571000 contient « 10 » mais ne commence pas par lui
    expect(filtrerComptes(comptes, 'banq').map((c) => c.id)).toEqual(['c', 'b']);
    expect(filtrerComptes(comptes, 'banq espec').map((c) => c.id)).toEqual(['c']);
    expect(filtrerComptes(comptes, 'etat tva').map((c) => c.id)).toEqual(['d']);
    expect(filtrerComptes(comptes, 'cantonne').map((c) => c.id)).toEqual(['c']);
    expect(filtrerComptes(comptes, '').length).toBe(4);
    expect(filtrerComptes(comptes, libelleDuCompte(comptes[0])).map((c) => c.id)).toEqual(['a']);
    const beaucoup = Array.from({ length: 50 }, (_, k) => ({ id: String(k), numero: String(600000 + k), libelle: 'Charge' }));
    expect(filtrerComptes(beaucoup, '6')).toHaveLength(PROPOSITIONS_MAX);
    expect(compteDesigne(comptes, '571000')?.id).toBe('a');
    expect(compteDesigne(comptes, '571000 — Caisse')?.id).toBe('a');
    expect(compteDesigne(comptes, 'caisse')?.id).toBe('a');
    expect(compteDesigne(comptes, 'banque')).toBeNull(); // deux comptes
    expect(compteDesigne(comptes, '9')).toBeNull();
    expect(compteDesigne(comptes, '')).toBeNull();
  });

  it('duplication : même journal s’il est ouvert, même libellé et mêmes lignes (taxe comprise), date du jour, sans justificatif', () => {
    const j = (id: string, actif = true) => ({ id, code: id, libelle: id, type: 'VENTES', actif, contrepartie: null }) as never;
    const piece = {
      id: 'p',
      journal: { id: 'VE', code: 'VE', libelle: 'Ventes', compteContrepartieId: null, contrepartieNumero: null },
      datePiece: '2026-11-15',
      libelle: 'Honoraires',
      referenceJustificatif: 'F-12',
      dateJustificatif: '2026-11-14',
      statut: 'VALIDEE',
      numero: 'VE-2026-000001',
      creePar: 'u',
      modifieePar: [],
      validePar: 'v',
      valideLe: '2026-11-16',
      pieceContrepassee: null,
      contrepassation: null,
      version: '1',
      anomalies: [],
      lignes: [
        { rang: 1, compteId: 'c411', compteNumero: '411000', compteLibelle: 'Clients', libelle: null, debit: 119250, credit: 0 },
        {
          rang: 2,
          compteId: 'c443',
          compteNumero: '443100',
          compteLibelle: 'TVA',
          libelle: 'TVA',
          debit: 0,
          credit: 19250,
          taxe: { codeTaxeId: 't1', code: 'TVAC', versionId: 'v1', taux: '19,25', base: 100000, montantAttendu: 19250 },
        },
      ],
    } as never;
    const copie = saisieDupliquee(piece, [j('VE')], '2026-12-20');
    expect(copie).toEqual({
      journalId: 'VE',
      datePiece: '2026-12-20',
      libelle: 'Honoraires',
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes: [
        { compteId: 'c411', libelle: '', debit: '119250', credit: '' },
        { compteId: 'c443', libelle: 'TVA', debit: '', credit: '19250', taxe: { codeTaxeId: 't1', base: 100000, code: 'TVAC', taux: '19,25' } },
      ],
    });
    expect(saisieDupliquee(piece, [j('VE', false), j('OD')], '2026-12-20').journalId).toBe('OD');
    expect(duplicable(piece, true)).toBe(true);
    expect(duplicable(piece, false)).toBe(false);
    expect(duplicable(null, true)).toBe(false);
    expect(duplicable({ ...(piece as object), pieceContrepassee: { id: 'x', numero: 'VE-1' } } as never, true)).toBe(false);
  });

  it('montant TTC : base hors taxe au franc, taxe calculée sur la base, total à un franc au plus du TTC', () => {
    expect(baseDepuisTtc(119250, '19,25')).toBe(100000);
    expect(baseDepuisTtc(1000, '19,25')).toBe(839); // 838,57…
    expect(baseDepuisTtc(0, '19,25')).toBeNull();
    expect(baseDepuisTtc(1000, 'abc')).toBeNull();
    for (const ttc of [1, 7, 99, 1000, 1193, 45678, 119250, 987654321]) {
      const base = baseDepuisTtc(ttc, '19,25')!;
      const taxe = montantTaxe(base, '19,25')!;
      expect(Math.abs(base + taxe - ttc)).toBeLessThanOrEqual(1);
    }
  });

  it('libellé général reporté sur les lignes vides ; une ligne qui a son libellé le garde', () => {
    const r = corpsDeSaisie({
      journalId: 'j',
      datePiece: '2026-12-01',
      libelle: ' Loyer ',
      referenceJustificatif: '',
      dateJustificatif: '',
      lignes: [
        { compteId: 'c622', libelle: '', debit: '800000', credit: '' },
        { compteId: 'c521', libelle: 'Virement', debit: '', credit: '800000' },
      ],
    });
    expect(r.ok && (r.corps.lignes as { libelle: string }[]).map((l) => l.libelle)).toEqual(['Loyer', 'Virement']);
  });

  it('écran : recherche de compte, calcul à la sortie de la case, clavier, duplication, TTC, F2 depuis toute la Finance', () => {
    const page = read(join(app, 'app/(app)/ecritures/page.tsx')).replace(/\s+/g, ' ');
    expect(page).toContain('<ChoixCompte');
    expect(page).not.toContain('<option value="">Choisir…</option>');
    expect(page).toContain("onBlur={() => calculerMontant(i, 'debit')}");
    expect(page).toContain("onBlur={() => calculerMontant(i, 'credit')}");
    expect(page).toContain("if (valeur.trim() === '=')");
    expect(page).toContain("e.key === 'Insert'");
    expect(page).toContain("e.key === 'Enter' && (e.ctrlKey || e.metaKey)");
    expect(page).toContain('Dupliquer');
    expect(page).toContain('Toutes taxes comprises');
    expect(page).toContain('// un calcul encore affiché');
    const composant = read(join(app, 'components/choix-compte.tsx')).replace(/\s+/g, ' ');
    expect(composant).toContain('role="combobox"');
    expect(composant).toContain('role="listbox"');
    expect(composant).toContain('aria-activedescendant');
    const coque = read(join(app, 'components/finance-shell.tsx')).replace(/\s+/g, ' ');
    expect(coque).toContain("event.key !== 'F2'");
    expect(coque).toContain('const peutSaisir = can(profile, DROIT_SAISIR);');
    expect(coque).toContain('if (!peutSaisir) return;');
    expect(demandeNouvellePiece('?nouvelle=1')).toBe(true);
    expect(demandeNouvellePiece('?nouvelle=0')).toBe(false);
    expect(demandeNouvellePiece('')).toBe(false);
  });
});

describe('tableau de bord (R1h, D134)', () => {
  it('adresse sous les éditions de la société, avec l’exercice et la date seulement', () => {
    expect(adresseTableauDeBord('d1', 'e1', '2026-11-30')).toBe('/dossiers/d1/editions/tableau-de-bord?exercice=e1&au=2026-11-30');
  });

  it('TVA du mois en clair : à payer, crédit, ou rien', () => {
    const f = (n: number) => `${n} F`;
    expect(phraseTva(10_500, f)).toBe('10500 F à payer');
    expect(phraseTva(-2_000, f)).toBe('Crédit de TVA de 2000 F');
    expect(phraseTva(0, f)).toBe('Aucune TVA due');
  });

  it('chaque point d’attention dit ce qui est anormal et quoi faire', () => {
    expect(phraseAlerte('caisse-creditrice')).toMatch(/^Caisse créditrice/);
    expect(phraseAlerte('attente-non-soldee')).toMatch(/imputer au bon compte/);
  });

  it('écran : pièces validées seulement, brouillons annoncés, échéances renvoyées à l’étape des tiers', () => {
    const page = readFileSync(join(__dirname, '..', 'app', '(app)', 'tableau-de-bord', 'page.tsx'), 'utf8').replace(/\s+/g, ' ');
    expect(page).toContain('Pièces validées seulement.');
    expect(page).toContain('brouillon');
    expect(page).toContain('viendront avec les tiers et les factures');
    expect(page).toContain('aria-live="polite"');
  });
});

// Pile LOCALE PERSISTANTE de l'application, sans Docker et sans Claude Code — UN SEUL environnement, chargé avec le SEED voulu
// (arbitrage docs/cadrages/socle-et-ux/ARBITRAGE-ENVIRONNEMENTS-DE-TEST.md, décision D71) : remplace les anciens dossiers séparés par usage.
//
//   node scripts/local-stack.mjs                        démarre base + API + interface, sans donnée (Ctrl+C pour tout arrêter)
//   node scripts/local-stack.mjs --seed=demo             + jeu de données de démonstration fictif (40 entreprises, un compte par rôle)
//   node scripts/local-stack.mjs --seed=organisation     + les 10 fiches réelles du personnel et leur hiérarchie, administrateur lié à sa fiche
//   node scripts/local-stack.mjs --seed=organisation-complete   + le vrai catalogue de formation et les comptes des personas liés aux fiches
//   node scripts/local-stack.mjs --sans-interface        n'importe quel seed ci-dessus, SANS démarrer l'interface (API seule)
//   node scripts/local-stack.mjs --demo                  alias historique de --seed=demo
//   node scripts/local-stack.mjs --rebuild                force la recompilation de l'API et de l'interface
//   node scripts/local-stack.mjs --dev                     interface en mode développement (rechargement à chaud)
//   node scripts/local-stack.mjs --version-rh              version V1 de l'API : seuls la connexion et la RH sont publiés (RELEASED_DOMAINS=iam,hr)
//   node scripts/local-stack.mjs --avec-rh                 démarre AUSSI l'application RH (apps/hr-web) sur le port 3002 (jet RH)
//                                                           Les deux se combinent avec un seed : --seed=demo --version-rh --avec-rh
//   node scripts/local-stack.mjs --db-only                base SEULE, comme en production : migrations et rôles, aucun compte, aucune donnée, ni API ni interface ;
//                                                           contrôle du manifeste V1 et vérifications d'intégrité, puis la base reste ouverte (Ctrl+C pour l'arrêter)
//   node scripts/local-stack.mjs reset                     supprime base, documents et secrets locaux (après confirmation)
//
// Changer de seed : TOUJOURS `reset` d'abord, puis relancer avec le seed voulu (jamais charger un seed par-dessus un autre).
// Tout vit dans INVESTALLY_LOCAL_HOME (défaut : dossier voisin du dépôt, hors OneDrive) : base PostgreSQL,
// documents téléversés, secrets générés (droits restreints), journaux. Rien n'est écrit dans le dépôt.
// Ce script n'ouvre que 127.0.0.1. Il ne se connecte JAMAIS à une autre base que la sienne.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, createWriteStream } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apiDir = join(repo, 'apps', 'api');
const webDir = join(repo, 'apps', 'web');
const hrDir = join(repo, 'apps', 'hr-web');
const home = resolve(process.env.INVESTALLY_LOCAL_HOME ?? join(repo, '..', 'investally-local'));
const PG_PORT = Number(process.env.LOCAL_DB_PORT ?? 54330);
const API_PORT = Number(process.env.LOCAL_API_PORT ?? 3001);
const WEB_PORT = Number(process.env.LOCAL_WEB_PORT ?? 3000);
const HR_PORT = Number(process.env.LOCAL_HR_PORT ?? 3002);
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
// Seed nommé (D71) : --seed=<nom> ; --demo reste un alias de --seed=demo pour ne pas casser les habitudes prises.
const seed = opt('seed') ?? (flag('demo') ? 'demo' : null);
const ORGANISATION_SEEDS = ['organisation', 'organisation-complete'];
if (seed && !['demo', ...ORGANISATION_SEEDS].includes(seed)) fail(`Seed inconnu : « ${seed} ». Valeurs possibles : demo, organisation, organisation-complete.`);
const sansInterface = flag('sans-interface');
// Jet RH (docs/cadrages/rh/ARBITRAGE-JET-RH.md, décision « A et D » du 2026-12-03) :
// --version-rh = option D (l'application actuelle, API limitée à la connexion et à la RH) ;
// --avec-rh    = option A (l'application RH séparée, sur la même API, en plus de l'application actuelle).
const versionRh = flag('version-rh');
const avecRh = flag('avec-rh');
if (avecRh && (sansInterface || flag('db-only'))) fail('--avec-rh démarre une interface : incompatible avec --sans-interface et --db-only.');
const adminEmail = opt('email') ?? (ORGANISATION_SEEDS.includes(seed) ? 'h.bebey@investally.test' : 'admin@investally.test');
const adminName = ORGANISATION_SEEDS.includes(seed) ? 'Henri Bebey' : 'Administrateur local';

const say = (msg) => console.log(msg);
const fail = (msg) => {
  console.error(`\n✘ ${msg}`);
  process.exit(1);
};
const node = (cwd, script, scriptArgs, env = {}, label = script) => {
  const r = spawnSync(process.execPath, [script, ...scriptArgs], { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) fail(`${label} a échoué (code ${r.status})`);
};

// --- réinitialisation --------------------------------------------------------------------------------------------
if (args[0] === 'reset') {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Supprimer définitivement ${home} (base, documents, secrets) ? Tapez OUI : `);
  rl.close();
  if (answer.trim() !== 'OUI') fail('Annulé.');
  rmSync(home, { recursive: true, force: true });
  say('✔ Environnement local supprimé.');
  process.exit(0);
}

// --- vérifications -----------------------------------------------------------------------------------------------
const major = Number(process.versions.node.split('.')[0]);
if (major !== 22) {
  say(`⚠ Node ${process.versions.node} détecté ; le projet vise Node 22 LTS (.nvmrc) et Prisma 7 ne supporte pas officiellement les autres versions.`);
  say(
    '  Pour utiliser Node 22 sans toucher aux autres projets : fnm exec --using=22 node scripts/local-stack.mjs   (installation : docs/GUIDE-EXECUTION-LOCALE.md, « Node 22 »).',
  );
}
if (!existsSync(join(repo, 'node_modules')) || !existsSync(join(apiDir, 'node_modules')))
  fail('Dépendances absentes : lancez `pnpm install` à la racine du dépôt.');

mkdirSync(join(home, 'documents'), { recursive: true });
mkdirSync(join(home, 'logs'), { recursive: true });

const variant = () => `${versionRh ? ' — version V1 (connexion et RH seulement)' : ''}${avecRh ? " — avec l'application RH" : ''}`;
say(`\n▶ Seed actif : ${seed ?? 'aucun (base vide, aucun compte hors administrateur)'}${sansInterface ? ' — sans interface' : ''}${variant()}`);

// --- secrets locaux persistants (clés de jetons, chiffrement MFA, mot de passe de la base) ------------------------
const secretsFile = join(home, 'secrets.json');
if (!existsSync(secretsFile)) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  writeFileSync(
    secretsFile,
    JSON.stringify({
      dbPassword: randomBytes(18).toString('hex'),
      jwtPrivate: privateKey.export({ type: 'pkcs8', format: 'pem' }).trim(),
      jwtPublic: publicKey.export({ type: 'spki', format: 'pem' }).trim(),
      mfaKey: randomBytes(32).toString('base64'),
    }),
    { mode: 0o600 },
  );
  say('✔ Secrets locaux générés (aucun secret de production).');
}
const secrets = JSON.parse(readFileSync(secretsFile, 'utf8'));
const dbUrl = `postgresql://investally_local:${secrets.dbPassword}@127.0.0.1:${PG_PORT}/investally_local`;

const appEnv = {
  DATABASE_URL: dbUrl,
  NODE_ENV: 'development',
  PORT: String(API_PORT),
  // L'application RH (--avec-rh) est une autre origine (autre port) : elle doit être autorisée pour les appels qui écrivent.
  ALLOWED_ORIGINS: [WEB_PORT, ...(avecRh ? [HR_PORT] : [])].flatMap((port) => [`http://127.0.0.1:${port}`, `http://localhost:${port}`]).join(','),
  APP_PUBLIC_URL: `http://127.0.0.1:${WEB_PORT}`,
  TRUST_PROXY: 'loopback',
  JWT_PRIVATE_KEY_PEM: secrets.jwtPrivate.replace(/\n/g, '\\n'),
  JWT_PUBLIC_KEY_PEM: secrets.jwtPublic.replace(/\n/g, '\\n'),
  MFA_ENCRYPTION_KEY: secrets.mfaKey,
  EMAIL_PROVIDER: 'log',
  EMAIL_LOG_CONTENT: 'true',
  DOCUMENTS_DIR: join(home, 'documents'),
  CRM_API_URL: `http://127.0.0.1:${API_PORT}`,
  // Version V1 (--version-rh) : les domaines non publiés répondent « introuvable » et disparaissent de l'interface.
  ...(versionRh ? { RELEASED_DOMAINS: 'iam,hr' } : {}),
};

// --- compilation (seulement si nécessaire) -----------------------------------------------------------------------
const rebuild = flag('rebuild');
const tsc = join(apiDir, 'node_modules', 'typescript', 'bin', 'tsc');
const prismaCli = join(apiDir, 'node_modules', 'prisma', 'build', 'index.js');
const nextCli = join(webDir, 'node_modules', 'next', 'dist', 'bin', 'next');
// Paquets communs consommés par l'API depuis leur dossier dist (D88, CPT-0) : compilés en premier, dans l'ordre des dépendances.
const PACKAGES = ['noyau', 'acces', 'audit'];
const packagesDir = join(repo, 'packages');
const packagesMissing = PACKAGES.some((name) => !existsSync(join(packagesDir, name, 'dist', 'index.js')));
if (rebuild || packagesMissing) {
  say('\n▶ Compilation des paquets communs');
  for (const name of PACKAGES) node(join(packagesDir, name), tsc, ['-p', 'tsconfig.build.json'], appEnv, `compilation du paquet ${name}`);
}
if (rebuild || packagesMissing || !existsSync(join(apiDir, 'dist', 'src', 'main.js'))) {
  say("\n▶ Compilation de l'API");
  node(apiDir, prismaCli, ['generate'], appEnv, 'prisma generate');
  node(apiDir, tsc, ['-p', 'tsconfig.build.json'], appEnv, 'compilation API');
}
// L'adresse de l'API est figée dans l'interface à la compilation (réécriture /api/*) : on recompile si elle change.
const webStamp = join(home, 'web-build.json');
const builtFor = existsSync(webStamp) ? JSON.parse(readFileSync(webStamp, 'utf8')).apiUrl : null;
if (!flag('dev') && !flag('db-only') && !sansInterface && (rebuild || builtFor !== appEnv.CRM_API_URL || !existsSync(join(webDir, '.next', 'BUILD_ID')))) {
  say("\n▶ Compilation de l'interface");
  // `next build` exige NODE_ENV=production (sinon le prérendu de /_global-error échoue).
  node(webDir, nextCli, ['build'], { ...appEnv, NODE_ENV: 'production' }, 'compilation interface');
  writeFileSync(webStamp, JSON.stringify({ apiUrl: appEnv.CRM_API_URL }));
}
// Application RH (--avec-rh) : même règle de recompilation, avec son propre repère.
const hrNextCli = join(hrDir, 'node_modules', 'next', 'dist', 'bin', 'next');
const hrStamp = join(home, 'hr-web-build.json');
const hrBuiltFor = existsSync(hrStamp) ? JSON.parse(readFileSync(hrStamp, 'utf8')).apiUrl : null;
if (avecRh && !flag('dev') && (rebuild || hrBuiltFor !== appEnv.CRM_API_URL || !existsSync(join(hrDir, '.next', 'BUILD_ID')))) {
  if (!existsSync(hrNextCli)) fail("Dépendances de l'application RH absentes : lancez `pnpm install` à la racine du dépôt.");
  say("\n▶ Compilation de l'application RH");
  node(hrDir, hrNextCli, ['build'], { ...appEnv, NODE_ENV: 'production' }, 'compilation application RH');
  writeFileSync(hrStamp, JSON.stringify({ apiUrl: appEnv.CRM_API_URL }));
}

// --- base PostgreSQL persistante ---------------------------------------------------------------------------------
const apiRequire = createRequire(join(apiDir, 'package.json'));
const EmbeddedPostgres = apiRequire('embedded-postgres').default ?? apiRequire('embedded-postgres');
const pg = apiRequire('pg');
const pgData = join(home, 'pgdata');
const server = new EmbeddedPostgres({
  databaseDir: pgData,
  user: 'investally_local',
  password: secrets.dbPassword,
  port: PG_PORT,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => {},
  onError: () => {},
});
const children = [];
let stopping = false;
async function stopAll() {
  if (stopping) return;
  stopping = true;
  say('\n▶ Arrêt…');
  for (const child of children) child.kill();
  await server.stop().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);

say('\n▶ PostgreSQL local (persistant)');
if (!existsSync(join(pgData, 'PG_VERSION'))) await server.initialise();
await server.start();
const admin = new pg.Client({ connectionString: dbUrl.replace(/\/investally_local$/, '/postgres') });
await admin.connect();
const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = 'investally_local'");
if (exists.rowCount === 0) await admin.query('CREATE DATABASE investally_local');
await admin.end();

say('\n▶ Migrations et rôles');
node(apiDir, prismaCli, ['migrate', 'deploy'], appEnv, 'migrations');
node(apiDir, join('dist', 'src', 'cli', 'seed-core.js'), [], appEnv, 'seed des rôles');

// --- base seule, comme en production (--db-only) ------------------------------------------------------------------
if (flag('db-only')) {
  say("\n▶ Base V1 : manifeste des migrations et données de référence, puis vérifications d'intégrité");
  const dbEnv = { ...process.env, DATABASE_URL: dbUrl };
  const manifest = spawnSync(process.execPath, [join(repo, 'scripts', 'db-docs', 'v1-manifest.mjs'), 'check', '--fresh'], { stdio: 'inherit', env: dbEnv });
  const integrity = spawnSync(process.execPath, [join(repo, 'scripts', 'db-docs', 'run-verifications.mjs')], { stdio: 'inherit', env: dbEnv });
  if (manifest.status !== 0 || integrity.status !== 0) say("\n⚠ La base n'est pas conforme à la V1 : voir ci-dessus.");
  say(`\n✔ Base prête, sans compte ni donnée métier.\n   DATABASE_URL=${dbUrl}\n   Ctrl+C pour l\'arrêter ; les données sont conservées dans ${pgData}.`);
  setInterval(() => undefined, 1 << 30);
  await new Promise(() => undefined);
}

// --- premier administrateur --------------------------------------------------------------------------------------
const db = new pg.Client({ connectionString: dbUrl });
await db.connect();
const users = await db.query('SELECT count(*)::int AS n FROM iam.users');
if (users.rows[0].n === 0) {
  const password =
    process.env.BOOTSTRAP_ADMIN_PASSWORD ?? `${randomBytes(6).toString('hex')}-${randomBytes(6).toString('hex')}-${randomBytes(6).toString('hex')}`;
  node(
    apiDir,
    join('dist', 'src', 'cli', 'create-admin.js'),
    ['--email', adminEmail, '--name', adminName],
    { ...appEnv, BOOTSTRAP_ADMIN_PASSWORD: password },
    "création de l'administrateur",
  );
  say('\n┌───────────────────────────────────────────────────────────────────────────┐');
  say(`│ Compte administrateur créé (affiché UNE SEULE FOIS, notez-le) :`);
  say(`│   e-mail       : ${adminEmail}`);
  say(`│   mot de passe : ${password}`);
  say('│ À la première connexion : scannez le QR code avec une application TOTP.   │');
  say('└───────────────────────────────────────────────────────────────────────────┘');
}

// --- seed « demo » : jeu de données fictif (facultatif) -----------------------------------------------------------
if (seed === 'demo') {
  // Un compte par rôle (mots de passe aléatoires, conservés dans demo-accounts.json, droits restreints).
  const accountsFile = join(home, 'demo-accounts.json');
  const before = existsSync(accountsFile) ? JSON.parse(readFileSync(accountsFile, 'utf8')).length : 0;
  node(apiDir, join('dist', 'src', 'cli', 'create-demo-users.js'), [], { ...appEnv, DEMO_ACCOUNTS_FILE: accountsFile }, 'comptes de démonstration');
  const accounts = JSON.parse(readFileSync(accountsFile, 'utf8'));
  // Jeu de données de démonstration : quarante entreprises fictives et leur vie commerciale sur douze mois, rejouées par les vrais cas
  // d'usage (idempotent : rien n'est refait si le jeu est déjà là).
  node(apiDir, join('dist', 'src', 'cli', 'seed-demo.js'), [], appEnv, 'jeu de données de démonstration');
  if (accounts.length > before) {
    say('\n┌ Comptes de démonstration (un par rôle ; MFA à enrôler à la première connexion)');
    for (const a of accounts) say(`│ ${a.role.padEnd(16)} ${a.email.padEnd(36)} ${a.password}`);
    say(`└ Conservés dans ${accountsFile} (local, droits restreints).`);
  } else {
    say(`✔ Comptes de démonstration déjà présents (mots de passe : ${accountsFile})`);
  }
}

// --- seeds « organisation » et « organisation-complete » : organisation réelle d'Investally (facultatif) ----------
// Les données réelles (noms, hiérarchie) restent hors du dépôt, dans ORGANISATION_DATA_DIR (jamais poussées) ;
// ces deux scripts sont ceux qui servaient à la « Démo DG » (docs/cadrages/socle-et-ux/ARBITRAGE-ENVIRONNEMENTS-DE-TEST.md).
if (ORGANISATION_SEEDS.includes(seed)) {
  const dataDir = resolve(process.env.ORGANISATION_DATA_DIR ?? join(repo, '..', 'investally-local-demo-dg'));
  if (!existsSync(join(dataDir, 'employes-reels.json')))
    fail(`Données de l'organisation introuvables : ${join(dataDir, 'employes-reels.json')} (variable ORGANISATION_DATA_DIR pour changer de dossier).`);
  const orgEnv = {
    ...appEnv,
    DG_HOME: home,
    DG_DATA_DIR: dataDir,
    DG_DB_PORT: String(PG_PORT),
    DG_API_PORT: String(API_PORT),
    DG_WEB_PORT: String(WEB_PORT),
    DG_ADMIN_EMAIL: adminEmail,
    DG_ACCOUNT_KEY: process.env.ORGANISATION_ACCOUNT_KEY ?? 'bebey',
    ...(seed === 'organisation' ? { DG_SKIP_CATALOGUE: '1' } : {}),
  };
  node(dataDir, join(dataDir, 'charger-demo-dg.cjs'), [], orgEnv, 'organisation réelle (employés et hiérarchie)');
  if (seed === 'organisation-complete') node(dataDir, join(dataDir, 'creer-personas.cjs'), [], orgEnv, 'personas liés aux fiches');
}
await db.end();

// --- API + interface ---------------------------------------------------------------------------------------------
function start(label, cwd, script, scriptArgs) {
  const log = createWriteStream(join(home, 'logs', `${label}.log`), { flags: 'a' });
  const child = spawn(process.execPath, [script, ...scriptArgs], { cwd, env: { ...process.env, ...appEnv }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`\n✘ ${label} s'est arrêté (code ${code}). Voir ${join(home, 'logs', `${label}.log`)}`);
      stopAll();
    }
  });
  children.push(child);
}
async function waitFor(url, label) {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(url);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  fail(`${label} ne répond pas. Voir ${join(home, 'logs')}`);
}

start('api', apiDir, join('dist', 'src', 'main.js'), []);
await waitFor(`http://127.0.0.1:${API_PORT}/api/v1/auth/me`, 'API');
if (!sansInterface) {
  start('web', webDir, nextCli, flag('dev') ? ['dev', '-H', '127.0.0.1', '-p', String(WEB_PORT)] : ['start', '-H', '127.0.0.1', '-p', String(WEB_PORT)]);
  await waitFor(`http://127.0.0.1:${WEB_PORT}/login`, 'Interface');
}
if (avecRh) {
  start('hr-web', hrDir, hrNextCli, flag('dev') ? ['dev', '-H', '127.0.0.1', '-p', String(HR_PORT)] : ['start', '-H', '127.0.0.1', '-p', String(HR_PORT)]);
  await waitFor(`http://127.0.0.1:${HR_PORT}/login`, 'Application RH');
}

say(`\n✔ Prêt. Seed actif : ${seed ?? 'aucun'}${sansInterface ? ' — sans interface' : ''}${variant()}
   ${sansInterface ? "(Aucune interface : le port web ne sert que d'origine autorisée pour les appels qui écrivent.)\n   " : `Interface      http://127.0.0.1:${WEB_PORT}\n   `}${avecRh ? `Application RH http://127.0.0.1:${HR_PORT}  (même compte ; en local, se connecter sur l'une remplace la session de l'autre : même hôte)\n   ` : ''}API (Swagger)  http://127.0.0.1:${API_PORT}/api/docs
   Journaux       ${join(home, 'logs')}
   E-mails        (invitations, réinitialisations) : liens écrits dans ${join(home, 'logs', 'api.log')}
   Ctrl+C pour tout arrêter ; les données sont conservées.`);
await new Promise(() => {});

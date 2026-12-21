// Pile LOCALE des plateformes séparées (lot des comptes, CPT-3 ; Finance, D100) : service des comptes + API RH et API Finance + applications RH,
// Administration et Finance, sans Docker.
//
//   node scripts/plateformes-local.mjs                  démarre la base, le service des comptes, les API RH et Finance et les applications RH, Administration
//                                                       et Finance (Ctrl+C pour tout arrêter)
//   node scripts/plateformes-local.mjs --seed=demo      + un compte de démonstration par rôle et un organigramme fictif lié à ces comptes
//                                                       + un dossier Finance fictif, et le plan de comptes du RAF s'il est déposé
//                                                       dans <dossier de la pile>/plan-de-comptes.csv ou FINANCE_PLAN_FICHIER (hors du dépôt, D109)
//                                                       + les codes de taxe, dans <dossier de la pile>/codes-de-taxe.csv ou FINANCE_TAXES_FICHIER (R1e-1)
//                                                       + des écritures fictives, ou le jeu d'essai du RAF s'il est déposé dans
//                                                       <dossier de la pile>/jeu-essai.csv ou FINANCE_JEU_ESSAI_FICHIER (hors du dépôt, D117)
//   node scripts/plateformes-local.mjs --seed=recette   pile de RECETTE montée comme la production (D132) : aucune donnée fictive ; société de tête
//                                                       installée par les commandes de production (--societe=, défaut Investally ;
//                                                       --exercice=, défaut l'année en cours), plan et codes de taxe du RAF OBLIGATOIRES
//                                                       (FINANCE_PLAN_FICHIER, FINANCE_TAXES_FICHIER), comptes nominatifs à créer dans
//                                                       l'Administration. Exige INVESTALLY_PLATEFORMES_HOME explicite, hors du dépôt.
//   node scripts/plateformes-local.mjs recette charger --fichier=<écritures CSV> --auteur=<e-mail>
//                                                       pile de recette démarrée : écritures du RAF chargées en brouillons du compte
//   node scripts/plateformes-local.mjs recette comparer --attendu=<balance CSV> --au=<AAAA-MM-JJ> [--brouillons] [--mode=soldes]
//                                                       [--sortie=<rapport CSV>] : balance comparée à celle du RAF, au franc près
//   node scripts/plateformes-local.mjs --rebuild        force la recompilation de tout (sans lui, ce dont le code a changé est recompilé)
//   node scripts/plateformes-local.mjs reset            supprime base et secrets locaux (après confirmation)
//
// Ports : service des comptes 3001, API RH 3011, API Finance 3014, application RH 3002, application Administration 3003, application Finance 3004,
// base 54340 (tous décalés de INVESTALLY_PLATEFORMES_PORT_DECALAGE s'il est défini). Le service des comptes prend le port de l'ancienne API :
// cette pile et `scripts/local-stack.mjs` ne tournent PAS en même temps (le script le vérifie). Seed `demo` : jamais de données réelles. Seed
// `recette` (D132) : données réelles du RAF, dans un dossier de pile explicite hors du dépôt, effacé après la séance (`reset`).
// Tout vit dans INVESTALLY_PLATEFORMES_HOME (défaut : dossier voisin du dépôt, hors OneDrive). Rien n'est écrit dans le dépôt ; seul 127.0.0.1 est ouvert.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { dirname, join, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { empreinteSources } from './lib/empreinte-sources.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const comptesDir = join(repo, 'apps', 'comptes-api');
const rhDir = join(repo, 'apps', 'rh-api');
const hrWebDir = join(repo, 'apps', 'hr-web');
const adminWebDir = join(repo, 'apps', 'admin-web');
const financeDir = join(repo, 'apps', 'finance-api');
const financeWebDir = join(repo, 'apps', 'finance-web');
const home = resolve(process.env.INVESTALLY_PLATEFORMES_HOME ?? join(repo, '..', 'investally-plateformes-local'));
// INVESTALLY_PLATEFORMES_PORT_DECALAGE (défaut 0) décale tous les ports, pour faire tourner une seconde pile jetable à côté de la pile
// habituelle (ex. 100 : comptes 3101, RH 3102, Administration 3103, Finance 3104, base 54440), avec son propre INVESTALLY_PLATEFORMES_HOME.
const DECALAGE = Number(process.env.INVESTALLY_PLATEFORMES_PORT_DECALAGE ?? 0);
if (!Number.isInteger(DECALAGE) || DECALAGE < 0 || DECALAGE > 1000) {
  console.error('\n✘ INVESTALLY_PLATEFORMES_PORT_DECALAGE doit être un entier entre 0 et 1000.');
  process.exit(1);
}
const PG_PORT = 54340 + DECALAGE;
const COMPTES_PORT = 3001 + DECALAGE;
const RH_PORT = 3011 + DECALAGE;
const HR_WEB_PORT = 3002 + DECALAGE;
const ADMIN_WEB_PORT = 3003 + DECALAGE;
const FINANCE_PORT = 3014 + DECALAGE;
const FINANCE_WEB_PORT = 3004 + DECALAGE;
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const seed = opt('seed') ?? null;

const say = (msg) => console.log(msg);
function fail(msg) {
  console.error(`\n✘ ${msg}`);
  process.exit(1);
}
if (seed && seed !== 'demo' && seed !== 'recette') fail(`Seed inconnu : « ${seed} ». Valeurs possibles : demo, recette (D132).`);
// Recette (D132) : données réelles du RAF, donc un dossier de pile choisi exprès et hors du dépôt (public), jamais le dossier par défaut.
const recette = seed === 'recette' || args[0] === 'recette';
if (recette && !process.env.INVESTALLY_PLATEFORMES_HOME)
  fail('Pile de recette : définissez INVESTALLY_PLATEFORMES_HOME vers un dossier réservé, hors du dépôt (par exemple sous C:\\investally\\confidentiel).');
if (recette && !relative(repo, home).startsWith('..'))
  fail(`Pile de recette : ${home} est dans le dépôt, qui est public. Choisissez un dossier hors du dépôt.`);
/** Un fichier de données réelles ne vient jamais du dépôt (public). */
const horsDepot = (fichier) => relative(repo, fichier).startsWith('..');
const node = (cwd, script, scriptArgs, env, label) => {
  const r = spawnSync(process.execPath, [script, ...scriptArgs], { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) fail(`${label} a échoué (code ${r.status})`);
};

if (args[0] === 'reset') {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`Supprimer définitivement ${home} (bases et secrets) ? Tapez OUI : `);
  rl.close();
  if (answer.trim() !== 'OUI') fail('Annulé.');
  rmSync(home, { recursive: true, force: true });
  say('✔ Pile locale des plateformes supprimée.');
  process.exit(0);
}

// --- vérifications -----------------------------------------------------------------------------------------------
if (Number(process.versions.node.split('.')[0]) !== 22) say(`⚠ Node ${process.versions.node} détecté ; le projet vise Node 22 (.nvmrc).`);
for (const dir of [comptesDir, rhDir, hrWebDir, adminWebDir, financeDir, financeWebDir])
  if (!existsSync(join(dir, 'node_modules'))) fail('Dépendances absentes : lancez `pnpm install` à la racine du dépôt.');
const portFree = (port) =>
  new Promise((ok) => {
    const probe = createServer()
      .once('error', () => ok(false))
      .once('listening', () => probe.close(() => ok(true)));
    probe.listen(port, '127.0.0.1');
  });
for (const [port, label] of args[0] === 'recette'
  ? []
  : [
      [PG_PORT, 'base'],
      [COMPTES_PORT, 'service des comptes'],
      [RH_PORT, 'API RH'],
      [HR_WEB_PORT, 'application RH'],
      [ADMIN_WEB_PORT, 'application Administration'],
      [FINANCE_PORT, 'API Finance'],
      [FINANCE_WEB_PORT, 'application Finance'],
    ]) {
  if (!(await portFree(port)))
    fail(`Le port ${port} (${label}) est occupé : arrêtez l'autre pile locale (scripts/local-stack.mjs) ou le programme qui l'utilise.`);
}
mkdirSync(join(home, 'logs'), { recursive: true });

// --- secrets locaux persistants -----------------------------------------------------------------------------------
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
      rhServiceToken: randomBytes(32).toString('base64url'),
    }),
    { mode: 0o600 },
  );
  say('✔ Secrets locaux générés (aucun secret de production).');
}
const secrets = JSON.parse(readFileSync(secretsFile, 'utf8'));
// Pile créée avant la Finance (D100) : son jeton de service est ajouté une fois, sans toucher aux autres secrets.
if (!secrets.financeServiceToken) {
  secrets.financeServiceToken = randomBytes(32).toString('base64url');
  writeFileSync(secretsFile, JSON.stringify(secrets), { mode: 0o600 });
}
const pem = (value) => value.replace(/\n/g, '\\n');
const dbUrl = (name) => `postgresql://plateformes_local:${secrets.dbPassword}@127.0.0.1:${PG_PORT}/${name}`;
const comptesUrl = `http://127.0.0.1:${COMPTES_PORT}`;
const rhUrl = `http://127.0.0.1:${RH_PORT}`;
const financeUrl = `http://127.0.0.1:${FINANCE_PORT}`;

// Le service des comptes : seul détenteur de la clé privée ; il connaît la RH par l'empreinte de son jeton de service.
const comptesEnv = {
  NODE_ENV: 'development',
  PORT: String(COMPTES_PORT),
  DATABASE_URL: dbUrl('comptes_local'),
  TRUST_PROXY: 'loopback',
  APP_PUBLIC_URL: `http://127.0.0.1:${HR_WEB_PORT}`,
  JWT_PRIVATE_KEY_PEM: pem(secrets.jwtPrivate),
  JWT_PUBLIC_KEY_PEM: pem(secrets.jwtPublic),
  MFA_ENCRYPTION_KEY: secrets.mfaKey,
  EMAIL_PROVIDER: 'log',
  EMAIL_LOG_CONTENT: 'true',
  SERVICE_TOKENS: `RH=${createHash('sha256').update(secrets.rhServiceToken).digest('hex')};FINANCE=${createHash('sha256').update(secrets.financeServiceToken).digest('hex')}`,
  // Supervision (D93) : l'écran « État des services » interroge les sondes des API RH et Finance.
  SERVICE_HEALTH_URLS: `RH=${rhUrl}/health/ready;FINANCE=${financeUrl}/health/ready`,
  // Ports décalés : le service des comptes reconnaît chaque plateforme à son origine (par défaut 3002, 3003, 3004).
  ...(DECALAGE
    ? {
        PLATFORM_ORIGINS: [
          ['RH', HR_WEB_PORT],
          ['ADMINISTRATION', ADMIN_WEB_PORT],
          ['FINANCE', FINANCE_WEB_PORT],
        ]
          .map(([nom, port]) => `${nom}=http://127.0.0.1:${port},http://localhost:${port}`)
          .join(';'),
      }
    : {}),
};
// L'API RH : clé PUBLIQUE seulement (elle refuse de démarrer avec la clé privée).
const rhEnv = {
  NODE_ENV: 'development',
  PORT: String(RH_PORT),
  DATABASE_URL: dbUrl('rh_local'),
  TRUST_PROXY: 'loopback',
  JWT_PUBLIC_KEY_PEM: pem(secrets.jwtPublic),
  COMPTES_INTERNE_URL: comptesUrl,
  COMPTES_SERVICE_TOKEN: secrets.rhServiceToken,
  ALLOWED_ORIGINS: `http://127.0.0.1:${HR_WEB_PORT},http://localhost:${HR_WEB_PORT}`,
};
const hrWebEnv = { COMPTES_API_URL: comptesUrl, HR_API_URL: rhUrl };
// L'API Finance : même règle que la RH (clé publique seulement), sa propre base et son propre jeton de service (D100).
const financeEnv = {
  NODE_ENV: 'development',
  PORT: String(FINANCE_PORT),
  DATABASE_URL: dbUrl('finance_local'),
  TRUST_PROXY: 'loopback',
  JWT_PUBLIC_KEY_PEM: pem(secrets.jwtPublic),
  COMPTES_INTERNE_URL: comptesUrl,
  COMPTES_SERVICE_TOKEN: secrets.financeServiceToken,
  ALLOWED_ORIGINS: `http://127.0.0.1:${FINANCE_WEB_PORT},http://localhost:${FINANCE_WEB_PORT}`,
};
const financeWebEnv = { COMPTES_API_URL: comptesUrl, FINANCE_API_URL: financeUrl };
// L'Administration n'a ni base ni API propres : tout passe par le service des comptes.
const adminWebEnv = { COMPTES_API_URL: comptesUrl };

// --- recette (D132) : commandes sur la pile de recette démarrée ---------------------------------------------------------
if (args[0] === 'recette') {
  const pg = createRequire(join(comptesDir, 'package.json'))('pg');
  const requete = async (base, sql, params) => {
    const client = new pg.Client({ connectionString: dbUrl(base) });
    await client.connect().catch(() => fail('Base injoignable : démarrez d’abord la pile de recette (--seed=recette) dans un autre terminal.'));
    try {
      return (await client.query(sql, params)).rows;
    } finally {
      await client.end();
    }
  };
  const fichier = (nom) => {
    const v = opt(nom);
    if (!v) fail(`--${nom}=<chemin> est obligatoire.`);
    const chemin = resolve(v);
    if (!horsDepot(chemin)) fail(`${chemin} est dans le dépôt, qui est public : placez le fichier hors du dépôt.`);
    return chemin;
  };
  const cli = (nom) => join('dist', 'src', 'cli', `${nom}.js`);
  if (!existsSync(join(financeDir, cli('comparer-balance')))) fail('API Finance non compilée : lancez d’abord la pile de recette (--seed=recette).');
  const tetes = await requete('finance_local', 'SELECT id FROM comptabilite.dossier WHERE societe_mere_id IS NULL');
  if (tetes.length !== 1) fail(`${tetes.length} société(s) de tête : la pile de recette en a une seule (lancez --seed=recette).`);
  const dossier = tetes[0].id;
  const lancer = (script, scriptArgs) => {
    const r = spawnSync(process.execPath, [cli(script), `--dossier=${dossier}`, ...scriptArgs], {
      cwd: financeDir,
      stdio: 'inherit',
      env: { ...process.env, ...financeEnv },
    });
    process.exit(r.status ?? 1);
  };
  if (args[1] === 'charger') {
    const email = opt('auteur');
    if (!email) fail('--auteur=<e-mail du compte nominatif qui porte les brouillons> est obligatoire.');
    const comptes = await requete('comptes_local', "SELECT id FROM iam.users WHERE lower(email) = lower($1) AND status = 'ACTIVE'", [email]);
    if (comptes.length !== 1) fail(`Aucun compte actif ${email} : créez-le d’abord dans l’Administration.`);
    lancer('charger-ecritures', [`--fichier=${fichier('fichier')}`, `--auteur=${comptes[0].id}`]);
  } else if (args[1] === 'comparer') {
    const sortie = opt('sortie') ? [`--sortie=${fichier('sortie')}`] : [];
    lancer('comparer-balance', [
      `--attendu=${fichier('attendu')}`,
      `--au=${opt('au') ?? ''}`,
      ...(flag('brouillons') ? ['--brouillons'] : []),
      ...(opt('mode') ? [`--mode=${opt('mode')}`] : []),
      ...sortie,
    ]);
  } else fail('Commandes : recette charger --fichier= --auteur= ; recette comparer --attendu= --au= [--brouillons] [--mode=soldes] [--sortie=].');
}

// --- compilation (seulement si nécessaire) -----------------------------------------------------------------------
// Chaque compilation est datée par l'empreinte du code qu'elle a compilé (compilations.json dans le dossier de la pile) : après une
// mise à jour du code (git pull, changement de branche), ce qui a changé est recompilé sans --rebuild. Avant cette empreinte, la pile
// relançait l'ancienne compilation et ignorait silencieusement le nouveau code (une pile du 11 décembre ne connaissait pas la Finance).
const rebuild = flag('rebuild');
const tsc = join(comptesDir, 'node_modules', 'typescript', 'bin', 'tsc');
const prismaOf = (dir) => join(dir, 'node_modules', 'prisma', 'build', 'index.js');
const PACKAGES = ['noyau', 'acces', 'audit'];
const compilationsFile = join(home, 'compilations.json');
const compilations = existsSync(compilationsFile) ? JSON.parse(readFileSync(compilationsFile, 'utf8')) : {};
const empreinteDe = (chemins) => empreinteSources(repo, [...chemins, 'pnpm-lock.yaml']);
/** Motif de recompilation, ou null si la compilation existante correspond au code actuel. */
function aRecompiler(cle, empreinte, produit) {
  if (rebuild) return 'demandée par --rebuild';
  if (!existsSync(produit)) return 'jamais compilé';
  return compilations[cle] === empreinte ? null : 'code modifié depuis la dernière compilation';
}
function noterCompilation(cle, empreinte) {
  compilations[cle] = empreinte;
  writeFileSync(compilationsFile, JSON.stringify(compilations, null, 2));
}
const empreintePaquets = empreinteDe(PACKAGES.map((name) => `packages/${name}`));
const motifPaquets = aRecompiler('paquets', empreintePaquets, join(repo, 'packages', PACKAGES.at(-1), 'dist', 'index.js'));
const paquetsAbsents = PACKAGES.some((name) => !existsSync(join(repo, 'packages', name, 'dist', 'index.js')));
if (motifPaquets || paquetsAbsents) {
  say(`\n▶ Compilation des paquets communs (${motifPaquets ?? 'jamais compilé'})`);
  for (const name of PACKAGES) node(join(repo, 'packages', name), tsc, ['-p', 'tsconfig.build.json'], {}, `compilation du paquet ${name}`);
  noterCompilation('paquets', empreintePaquets);
}
for (const [dir, label, cle] of [
  [comptesDir, 'service des comptes', 'comptes-api'],
  [rhDir, 'API RH', 'rh-api'],
  [financeDir, 'API Finance', 'finance-api'],
]) {
  // Une API compile contre les paquets communs : elle dépend aussi de leur code.
  const empreinte = empreinteDe([`apps/${cle}`, ...PACKAGES.map((name) => `packages/${name}`)]);
  const motif = aRecompiler(cle, empreinte, join(dir, 'dist', 'src', 'main.js'));
  if (motif) {
    say(`\n▶ Compilation : ${label} (${motif})`);
    node(dir, prismaOf(dir), ['generate'], {}, `prisma generate (${label})`);
    node(dir, tsc, ['-p', 'tsconfig.build.json'], {}, `compilation (${label})`);
    noterCompilation(cle, empreinte);
  }
}
// Les adresses des API sont figées dans les applications web à la compilation (réécritures) : on recompile si elles changent.
// Dossier de construction distinct de celui de local-stack.mjs (autres adresses d'API) : les deux piles ne s'écrasent pas.
const distDir = '.next-plateformes';
const nextCliOf = (dir) => join(dir, 'node_modules', 'next', 'dist', 'bin', 'next');
function buildWeb(dir, env, stampName, label) {
  const stamp = join(home, stampName);
  const builtFor = existsSync(stamp) ? readFileSync(stamp, 'utf8') : null;
  // Une application web dépend de son code, de tous les paquets communs (dont les écrans de packages/ui) et des adresses d'API.
  const attendu = JSON.stringify({ env, sources: empreinteDe([relative(repo, dir), 'packages']) });
  const motif = rebuild
    ? 'demandée par --rebuild'
    : !existsSync(join(dir, distDir, 'BUILD_ID'))
      ? 'jamais compilée'
      : builtFor === attendu
        ? null
        : 'code ou adresses modifiés depuis la dernière compilation';
  if (!motif) return;
  say(`\n▶ Compilation de l'application ${label} (${motif})`);
  // Next.js réécrit next-env.d.ts et tsconfig.json pour un dossier de construction non standard : on les remet tels quels (fichiers suivis par Git).
  const tracked = ['next-env.d.ts', 'tsconfig.json'].map((name) => [join(dir, name), readFileSync(join(dir, name))]);
  const build = spawnSync(process.execPath, [nextCliOf(dir), 'build'], {
    cwd: dir,
    stdio: 'inherit',
    env: { ...process.env, ...env, NEXT_DIST_DIR: distDir, NODE_ENV: 'production' },
  });
  for (const [file, content] of tracked) writeFileSync(file, content);
  if (build.status !== 0) fail(`compilation de l'application ${label} a échoué (code ${build.status})`);
  writeFileSync(stamp, attendu);
}
buildWeb(hrWebDir, hrWebEnv, 'hr-web-build.json', 'RH');
buildWeb(adminWebDir, adminWebEnv, 'admin-web-build.json', 'Administration');
buildWeb(financeWebDir, financeWebEnv, 'finance-web-build.json', 'Finance');

// --- base PostgreSQL persistante (une instance, trois bases : chaque service a la sienne) ---------------------------
const comptesRequire = createRequire(join(comptesDir, 'package.json'));
const rhRequire = createRequire(join(rhDir, 'package.json'));
const EmbeddedPostgres = rhRequire('embedded-postgres').default ?? rhRequire('embedded-postgres');
const pg = comptesRequire('pg');
const pgData = join(home, 'pgdata');
const server = new EmbeddedPostgres({
  databaseDir: pgData,
  user: 'plateformes_local',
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
const admin = new pg.Client({ connectionString: dbUrl('postgres') });
await admin.connect();
for (const name of ['comptes_local', 'rh_local', 'finance_local']) {
  if ((await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])).rowCount === 0) await admin.query(`CREATE DATABASE ${name}`);
}
await admin.end();

say('\n▶ Migrations');
node(comptesDir, prismaOf(comptesDir), ['migrate', 'deploy'], comptesEnv, 'migrations du service des comptes');
node(comptesDir, join('dist', 'src', 'cli', 'seed-core.js'), [], comptesEnv, 'rôles du service des comptes');
node(rhDir, prismaOf(rhDir), ['migrate', 'deploy'], rhEnv, "migrations de l'API RH");
node(financeDir, prismaOf(financeDir), ['migrate', 'deploy'], financeEnv, "migrations de l'API Finance");

// --- Finance : dossier fictif, plan de comptes (R1b-1, D109, validé par D116) et journaux (R1c-1, D111) ---
// Le plan du RAF reste HORS du dépôt (public) : la pile l'importe s'il est déposé dans son dossier.
if (seed === 'demo') {
  node(financeDir, join('dist', 'src', 'cli', 'dossier-demo.js'), [], financeEnv, 'dossier Finance de démonstration');
  // Depuis G-c, la pile a deux sociétés (la société rattachée fictive) : les imports visent le dossier de démonstration.
  const dbFinance = new pg.Client({ connectionString: dbUrl('finance_local') });
  await dbFinance.connect();
  const dossierDemo = (
    await dbFinance.query(
      "SELECT id FROM comptabilite.dossier WHERE raison_sociale = 'Investally (démonstration)' AND societe_mere_id IS NULL ORDER BY created_at LIMIT 1",
    )
  ).rows[0]?.id;
  await dbFinance.end();
  const versDossier = dossierDemo ? [`--dossier=${dossierDemo}`] : [];
  const planFichier = resolve(process.env.FINANCE_PLAN_FICHIER ?? join(home, 'plan-de-comptes.csv'));
  if (!relative(repo, planFichier).startsWith('..')) {
    say(`⚠ Plan de comptes ignoré : ${planFichier} est dans le dépôt, qui est public. Placez-le hors du dépôt (D109).`);
  } else if (existsSync(planFichier)) {
    const r = spawnSync(process.execPath, [join('dist', 'src', 'cli', 'importer-plan.js'), `--fichier=${planFichier}`, ...versDossier], {
      cwd: financeDir,
      stdio: 'inherit',
      env: { ...process.env, ...financeEnv },
    });
    if (r.status !== 0) say(`⚠ Plan de comptes non importé (code ${r.status}) : la pile démarre sans lui.`);
  } else {
    say(`ℹ Aucun plan de comptes à importer : déposez-le au format CSV dans ${planFichier} (ou FINANCE_PLAN_FICHIER), hors du dépôt (D109).`);
  }
  // Comptes ajoutés par D111 et journaux AC, VE, BQ1, CA, OD (R1c-1) : après le plan, dont BQ1 prend le compte 521000.
  const journaux = spawnSync(process.execPath, [join('dist', 'src', 'cli', 'journaux-demo.js')], {
    cwd: financeDir,
    stdio: 'inherit',
    env: { ...process.env, ...financeEnv },
  });
  if (journaux.status !== 0) say(`⚠ Journaux de démonstration non créés (code ${journaux.status}) : la pile démarre sans eux.`);
  // Codes de taxe (R1e-1, D118 option B) : le classeur validé par le RAF, HORS du dépôt ; les 25 codes de départ restent provisoires (D111).
  const taxesFichier = resolve(process.env.FINANCE_TAXES_FICHIER ?? join(home, 'codes-de-taxe.csv'));
  if (!relative(repo, taxesFichier).startsWith('..')) {
    say(`⚠ Codes de taxe ignorés : ${taxesFichier} est dans le dépôt, qui est public. Placez le fichier hors du dépôt (D111).`);
  } else if (existsSync(taxesFichier)) {
    const r = spawnSync(process.execPath, [join('dist', 'src', 'cli', 'importer-taxes.js'), `--fichier=${taxesFichier}`, ...versDossier], {
      cwd: financeDir,
      stdio: 'inherit',
      env: { ...process.env, ...financeEnv },
    });
    if (r.status !== 0) say(`⚠ Codes de taxe non importés (code ${r.status}) : la pile démarre sans eux.`);
  } else {
    say(`ℹ Aucun code de taxe à importer : déposez le classeur au format CSV dans ${taxesFichier} (ou FINANCE_TAXES_FICHIER), hors du dépôt (D111).`);
  }
}

// --- Finance, pile de recette (D132) : les gestes d'une mise en production, sans aucune donnée fictive -------------------
// Société de tête et premier exercice, plan du RAF, comptes et journaux de D111, codes de taxe du RAF : chaque étape par la commande
// de production correspondante. Un échec arrête la pile : une installation incomplète ne doit pas passer pour une recette.
if (seed === 'recette') {
  const dbFinance = new pg.Client({ connectionString: dbUrl('finance_local') });
  await dbFinance.connect();
  const demo = (await dbFinance.query("SELECT count(*)::int AS n FROM comptabilite.dossier WHERE raison_sociale LIKE '%(démonstration)%'")).rows[0].n;
  await dbFinance.end();
  if (demo) fail(`${home} contient une pile de démonstration : la recette exige un dossier de pile neuf.`);
  const planFichier = resolve(process.env.FINANCE_PLAN_FICHIER ?? join(home, 'plan-de-comptes.csv'));
  const taxesFichier = resolve(process.env.FINANCE_TAXES_FICHIER ?? join(home, 'codes-de-taxe.csv'));
  for (const [f, quoi] of [
    [planFichier, 'plan de comptes (FINANCE_PLAN_FICHIER)'],
    [taxesFichier, 'codes de taxe (FINANCE_TAXES_FICHIER)'],
  ]) {
    if (!horsDepot(f)) fail(`${quoi} : ${f} est dans le dépôt, qui est public.`);
    if (!existsSync(f)) fail(`${quoi} introuvable : ${f}. La recette se fait sur le paramétrage du RAF.`);
  }
  const societe = opt('societe') ?? 'Investally';
  const exercice = opt('exercice') ?? String(new Date().getUTCFullYear());
  const installation = spawnSync(
    process.execPath,
    [join('dist', 'src', 'cli', 'installer-societe.js'), `--raison-sociale=${societe}`, `--exercice=${exercice}`],
    {
      cwd: financeDir,
      encoding: 'utf8',
      env: { ...process.env, ...financeEnv },
    },
  );
  process.stdout.write(installation.stdout ?? '');
  process.stderr.write(installation.stderr ?? '');
  const dossier = /dossier=([0-9a-f-]{36})/.exec(installation.stdout ?? '')?.[1];
  if (installation.status !== 0 || !dossier) fail('installation de la société de tête a échoué');
  node(
    financeDir,
    join('dist', 'src', 'cli', 'importer-plan.js'),
    [`--fichier=${planFichier}`, `--dossier=${dossier}`],
    financeEnv,
    'import du plan de comptes du RAF',
  );
  node(financeDir, join('dist', 'src', 'cli', 'installer-journaux.js'), [`--dossier=${dossier}`], financeEnv, 'installation des journaux');
  node(
    financeDir,
    join('dist', 'src', 'cli', 'importer-taxes.js'),
    [`--fichier=${taxesFichier}`, `--dossier=${dossier}`],
    financeEnv,
    'import des codes de taxe du RAF',
  );
  node(financeDir, join('dist', 'src', 'cli', 'controle-chaine.js'), [], financeEnv, "contrôle d'intégrité de la chaîne");
}

// --- premier administrateur ----------------------------------------------------------------------------------------
const db = new pg.Client({ connectionString: dbUrl('comptes_local') });
await db.connect();
if ((await db.query('SELECT count(*)::int AS n FROM iam.users')).rows[0].n === 0) {
  const email = opt('email') ?? 'admin@investally.test';
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? [0, 1, 2].map(() => randomBytes(6).toString('hex')).join('-');
  node(
    comptesDir,
    join('dist', 'src', 'cli', 'create-admin.js'),
    ['--email', email, '--name', 'Administrateur local'],
    { ...comptesEnv, BOOTSTRAP_ADMIN_PASSWORD: password },
    "création de l'administrateur",
  );
  const file = join(home, 'administrateur.json');
  writeFileSync(file, JSON.stringify({ email, password }), { mode: 0o600 });
  say(`✔ Administrateur créé : ${email} (mot de passe dans ${file}, droits restreints).`);
}
await db.end();
if (seed === 'demo') {
  node(
    comptesDir,
    join('dist', 'src', 'cli', 'create-demo-users.js'),
    [],
    {
      ...comptesEnv,
      DEMO_ACCOUNTS_FILE: join(home, 'demo-accounts.json'),
      // Adresses écrites dans le champ « info » de chaque compte (applications lancées par cette pile).
      DEMO_APPLICATION_URLS: `RH=http://127.0.0.1:${HR_WEB_PORT},ADMINISTRATION=http://127.0.0.1:${ADMIN_WEB_PORT},FINANCE=http://127.0.0.1:${FINANCE_WEB_PORT}`,
    },
    'comptes de démonstration',
  );
  say(`✔ Comptes de démonstration : mots de passe, applications, adresses et accès dans ${join(home, 'demo-accounts.json')} (local, droits restreints).`);
  // Écritures fictives de la Finance : saisies par saisie@, validées par comptable@ (jamais par leur auteur), contrepassation validée
  // par finance@. Il faut les identifiants des comptes, créés juste au-dessus. Rien n'est ajouté si le dossier a déjà des pièces.
  const demo = JSON.parse(readFileSync(join(home, 'demo-accounts.json'), 'utf8'));
  const emailDe = (prefixe) => demo.find((c) => c.email.startsWith(`${prefixe}@`))?.email;
  const dbComptes = new pg.Client({ connectionString: dbUrl('comptes_local') });
  await dbComptes.connect();
  const fichierAdmin = join(home, 'administrateur.json');
  const emailAdmin = existsSync(fichierAdmin) ? JSON.parse(readFileSync(fichierAdmin, 'utf8')).email : null;
  const { rows } = await dbComptes.query('SELECT id, email FROM iam.users WHERE email = ANY($1)', [
    [...['saisie', 'comptable', 'finance'].map(emailDe), emailAdmin],
  ]);
  await dbComptes.end();
  const idDe = (prefixe) => rows.find((r) => r.email === emailDe(prefixe))?.id;
  // Jeu d'essai du RAF (D117) : s'il est déposé hors du dépôt, il remplace les écritures de démonstration.
  const jeuFichier = resolve(process.env.FINANCE_JEU_ESSAI_FICHIER ?? join(home, 'jeu-essai.csv'));
  const jeuArgs = [];
  if (!relative(repo, jeuFichier).startsWith('..'))
    say(`⚠ Jeu d'essai ignoré : ${jeuFichier} est dans le dépôt, qui est public. Placez-le hors du dépôt (D117).`);
  else if (existsSync(jeuFichier)) jeuArgs.push(`--fichier=${jeuFichier}`);
  if (['saisie', 'comptable', 'finance'].every(idDe)) {
    const pieces = spawnSync(
      process.execPath,
      [
        join('dist', 'src', 'cli', 'pieces-demo.js'),
        `--saisie=${idDe('saisie')}`,
        `--comptable=${idDe('comptable')}`,
        `--responsable=${idDe('finance')}`,
        ...jeuArgs,
      ],
      { cwd: financeDir, stdio: 'inherit', env: { ...process.env, ...financeEnv } },
    );
    if (pieces.status !== 0)
      say(`⚠ Écritures ${jeuArgs.length ? "du jeu d'essai" : 'de démonstration'} non créées (code ${pieces.status}) : la pile démarre sans elles.`);
  } else {
    say('⚠ Écritures de démonstration non créées : comptes saisie@, comptable@ ou finance@ introuvables.');
  }
  // Groupe Investally (G-c, D124) : société rattachée fictive, créée par le service avec copie du paramétrage, et portée groupe pour
  // le RAF de démonstration (finance@), accordée par l'administrateur local ; les autres comptes restent sur le dossier de démonstration.
  const idAdmin = rows.find((r) => r.email === emailAdmin)?.id;
  const societe = spawnSync(
    process.execPath,
    [join('dist', 'src', 'cli', 'societe-demo.js'), ...(idDe('finance') && idAdmin ? [`--groupe=${idDe('finance')}`, `--par=${idAdmin}`] : [])],
    { cwd: financeDir, stdio: 'inherit', env: { ...process.env, ...financeEnv } },
  );
  if (societe.status !== 0) say(`⚠ Société rattachée de démonstration non créée (code ${societe.status}) : la pile démarre sans elle.`);
  // La tâche de nuit du contrôle d'intégrité (D103) ne tourne pas en local : un contrôle à chaque démarrage évite que le bandeau rouge
  // (D104, « aucun contrôle depuis 48 h ») s'allume sur le dossier de démonstration. Un défaut réel reste signalé.
  const controle = spawnSync(process.execPath, [join('dist', 'src', 'cli', 'controle-chaine.js')], {
    cwd: financeDir,
    stdio: 'inherit',
    env: { ...process.env, ...financeEnv },
  });
  if (controle.status !== 0) say(`⚠ Contrôle d'intégrité de la chaîne : code ${controle.status} (voir ci-dessus).`);
}

// --- services --------------------------------------------------------------------------------------------------------
function start(label, cwd, script, scriptArgs, env) {
  const log = createWriteStream(join(home, 'logs', `${label}.log`), { flags: 'a' });
  const child = spawn(process.execPath, [script, ...scriptArgs], { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`\n✘ ${label} s'est arrêté (code ${code}). Voir ${join(home, 'logs', `${label}.log`)}`);
      void stopAll();
    }
  });
  children.push(child);
}
async function waitFor(url, label) {
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* pas encore prêt */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  fail(`${label} ne répond pas. Voir ${join(home, 'logs')}`);
}

start('comptes-api', comptesDir, join('dist', 'src', 'main.js'), [], comptesEnv);
await waitFor(`${comptesUrl}/health/ready`, 'Service des comptes');
start('rh-api', rhDir, join('dist', 'src', 'main.js'), [], rhEnv);
await waitFor(`${rhUrl}/health/ready`, 'API RH');
start('finance-api', financeDir, join('dist', 'src', 'main.js'), [], financeEnv);
await waitFor(`${financeUrl}/health/ready`, 'API Finance');
if (seed === 'demo') node(rhDir, join('dist', 'src', 'cli', 'demo-organigramme.js'), [], rhEnv, 'organigramme de démonstration');
start('hr-web', hrWebDir, nextCliOf(hrWebDir), ['start', '-H', '127.0.0.1', '-p', String(HR_WEB_PORT)], { ...hrWebEnv, NEXT_DIST_DIR: distDir });
await waitFor(`http://127.0.0.1:${HR_WEB_PORT}/login`, 'Application RH');
start('admin-web', adminWebDir, nextCliOf(adminWebDir), ['start', '-H', '127.0.0.1', '-p', String(ADMIN_WEB_PORT)], { ...adminWebEnv, NEXT_DIST_DIR: distDir });
await waitFor(`http://127.0.0.1:${ADMIN_WEB_PORT}/login`, 'Application Administration');
start('finance-web', financeWebDir, nextCliOf(financeWebDir), ['start', '-H', '127.0.0.1', '-p', String(FINANCE_WEB_PORT)], {
  ...financeWebEnv,
  NEXT_DIST_DIR: distDir,
});
await waitFor(`http://127.0.0.1:${FINANCE_WEB_PORT}/login`, 'Application Finance');

if (seed === 'recette')
  say(`\n▶ Pile de recette (D132) : données réelles. Étapes suivantes :
   1. Administration (${`http://127.0.0.1:${ADMIN_WEB_PORT}`}) avec l'administrateur (${join(home, 'administrateur.json')}) : créer un compte nominatif
      par participant, avec son rôle Finance ; chacun active son compte (lien dans ${join(home, 'logs', 'comptes-api.log')}) et son second facteur.
   2. Écritures du RAF en brouillons : node scripts/plateformes-local.mjs recette charger --fichier=<CSV> --auteur=<e-mail>
   3. Balance : node scripts/plateformes-local.mjs recette comparer --attendu=<CSV> --au=<AAAA-MM-JJ> [--brouillons] --sortie=<rapport CSV>
   4. Après la séance : arrêter la pile, garder le rapport, puis node scripts/plateformes-local.mjs reset (même INVESTALLY_PLATEFORMES_HOME).`);
say(`\n✔ Prêt${seed ? ` (seed ${seed})` : ''}.
   Application RH        http://127.0.0.1:${HR_WEB_PORT}
   Administration        http://127.0.0.1:${ADMIN_WEB_PORT}
   Application Finance   http://127.0.0.1:${FINANCE_WEB_PORT} (plan de comptes du RAF, D116)
   Service des comptes   ${comptesUrl}/api/docs
   API RH                ${rhUrl}/api/docs
   API Finance           ${financeUrl}/api/docs
   Journaux              ${join(home, 'logs')} (liens d'invitation et de réinitialisation dans comptes-api.log)
   Ctrl+C pour tout arrêter ; les données sont conservées.`);
await new Promise(() => {});

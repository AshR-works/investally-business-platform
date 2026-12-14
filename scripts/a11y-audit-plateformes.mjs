// Audit d'accessibilité des applications de la pile des plateformes (CPT-3) : RH (apps/hr-web) et Administration (apps/admin-web).
// axe-core, WCAG 2.0 à 2.2 A et AA + bonnes pratiques, sur chaque écran, sur les fenêtres d'action de l'Administration et sur la fenêtre
// d'avertissement d'inactivité, puis parcours complet de l'échéance.
//
//   node scripts/plateformes-local.mjs --seed=demo        (dans un autre terminal)
//   node scripts/a11y-audit-plateformes.mjs [--application rh|administration] [--base http://127.0.0.1:3002] [--compte <adresse>] [--out docs/accessibilite/resultats]
//
// RH : un compte de démonstration SANS second facteur enrôlé (par défaut direction@demo.investally.test), lu dans
// INVESTALLY_PLATEFORMES_HOME/demo-accounts.json. Administration : par défaut l'administrateur créé par la pile (administrateur.json).
// Le script enrôle le second facteur ; aucun mot de passe n'est affiché. Base jetable uniquement.
// Complète scripts/a11y-audit.mjs (parcours du CRM) ; même limite : ce n'est pas une écoute avec un vrai lecteur d'écran.
import { spawn, spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const axeSource = readFileSync(createRequire(join(root, 'apps/web/package.json')).resolve('axe-core/axe.min.js'), 'utf8');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const APPLICATION = arg('application', 'rh');
const APPS = {
  rh: {
    base: 'http://127.0.0.1:3002',
    compte: 'direction@demo.investally.test',
    protegee: '/employees',
    ecrans: [
      ['/', 'Annuaire'],
      ['/employees', 'Personnel'],
      ['/org-chart', 'Organigramme'],
      ['/leave', 'Mes absences'],
      ['/leave/approvals', 'Absences à valider'],
      ['/leave/calendar', "Calendrier d'équipe"],
      ['/leave/balances', 'Soldes de congé'],
      ['/presences', 'Présences'],
    ],
  },
  administration: {
    base: 'http://127.0.0.1:3003',
    compte: null,
    protegee: '/rights',
    ecrans: [
      ['/', 'Utilisateurs'],
      ['/requests', 'Demandes'],
      ['/rights', 'Droits'],
      ['/exports', 'Exports'],
      // Supervision (D93, CPT-4b) : cinq vues en lecture seule.
      ['/supervision', 'Sessions ouvertes'],
      ['/supervision/connexions', 'Connexions'],
      ['/supervision/refus', 'Refus d’accès'],
      ['/supervision/journal', 'Journal des comptes'],
      ['/supervision/services', 'État des services'],
    ],
  },
};
const APP = APPS[APPLICATION];
if (!APP) throw new Error(`Application inconnue : ${APPLICATION} (rh ou administration).`);
const BASE = arg('base', APP.base);
const OUT = resolve(root, arg('out', 'docs/accessibilite/resultats'));
const home = resolve(process.env.INVESTALLY_PLATEFORMES_HOME ?? join(root, '..', 'investally-plateformes-local'));
// Administration sans --compte : l'administrateur créé par la pile ; sinon un compte de démonstration.
const admin = APPLICATION === 'administration' && !arg('compte', null) ? JSON.parse(readFileSync(join(home, 'administrateur.json'), 'utf8')) : null;
const EMAIL = admin?.email ?? arg('compte', APP.compte ?? 'direction@demo.investally.test');
const account = admin ?? JSON.parse(readFileSync(join(home, 'demo-accounts.json'), 'utf8')).find((a) => a.email === EMAIL);
if (!account) throw new Error(`Compte ${EMAIL} absent de ${join(home, 'demo-accounts.json')} : lancez la pile avec --seed=demo.`);

// ---------------------------------------------------------------- navigateur sans fenêtre (protocole DevTools)
// Sans les options « background », Edge sans fenêtre ralentit les minuteries de la page après deux minutes (mesuré : 13 tics au lieu de 30
// entre 120 et 150 s) et l'échéance d'inactivité serait constatée en retard.
const browserPath = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
]
  .filter(Boolean)
  .find((p) => existsSync(p));
if (!browserPath) throw new Error('Aucun navigateur trouvé : définissez BROWSER_PATH.');
const PORT = 9700 + Math.floor(Math.random() * 200);
const proc = spawn(
  browserPath,
  [
    '--headless=new',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'a11y-rh-'))}`,
    '--no-first-run',
    '--window-size=1280,900',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
process.on('exit', () =>
  process.platform === 'win32' && proc.pid ? spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }) : proc.kill(),
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try {
    wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch {
    /* pas encore prêt */
  }
  if (!wsUrl) await sleep(250);
}
if (!wsUrl) throw new Error('Navigateur injoignable');
const socket = new WebSocket(wsUrl);
await new Promise((r) => socket.addEventListener('open', r, { once: true }));
let nextId = 0;
const pending = new Map();
socket.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    pending.get(d.id)(d);
    pending.delete(d.id);
  }
});
const send = (method, params = {}) =>
  new Promise((ok, ko) => {
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      ko(new Error(`${method} : pas de réponse après 60 s`));
    }, 60_000);
    pending.set(id, (d) => {
      clearTimeout(timer);
      return d.error ? ko(new Error(`${method} : ${d.error.message}`)) : ok(d.result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
await send('Page.enable');
await send('Runtime.enable');
const js = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'Erreur JS');
  return r.result.value;
};
const go = async (path) => {
  await send('Page.navigate', { url: BASE + path });
  await sleep(2000);
};
const waitFor = async (predicate, label, timeout = 15000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await js(`Boolean(${predicate})`)) return;
    await sleep(250);
  }
  const etat = await js('JSON.stringify({ page: location.pathname, texte: document.body.innerText.slice(0, 160) })').catch(() => 'illisible');
  throw new Error(`Délai dépassé : ${label} (état : ${etat})`);
};
const setValue = (selector, value) =>
  js(
    `(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); })()`,
  );
const clickText = (text) =>
  js(
    `(() => { const b = [...document.querySelectorAll('button, a')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(text)})); if (!b) throw new Error('Bouton introuvable : ' + ${JSON.stringify(text)}); b.click(); })()`,
  );
function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/\s+/g, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac('sha1', Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2))))
    .update(counter)
    .digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

// ---------------------------------------------------------------- audit d'un état d'écran
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const results = [];
async function audit(label) {
  await sleep(500);
  await js(`(window.axe || (0, eval)(${JSON.stringify(axeSource)}), true)`);
  const axe = await js(`axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} } }).then((r) => ({
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, exemple: v.nodes[0] && v.nodes[0].target.join(' ') })),
    incomplete: r.incomplete.length, passes: r.passes.length }))`);
  const page = await js(
    '({ url: location.pathname, titre: document.title, langue: document.documentElement.lang, focus: document.activeElement && document.activeElement !== document.body ? document.activeElement.tagName.toLowerCase() + " « " + document.activeElement.textContent.trim().slice(0, 40) + " »" : "aucun" })',
  );
  results.push({ label, ...page, axe });
  console.log(
    `${axe.violations.length ? '✘' : '✔'} ${label} — ${axe.violations.length} violation(s), ${axe.incomplete} à vérifier, ${axe.passes} règles satisfaites`,
  );
  for (const v of axe.violations) console.log(`    ${v.impact} ${v.id} (${v.nodes}) : ${v.help} — ${v.exemple}`);
}
const expectThat = async (label, expression) => {
  if (!(await js(expression))) throw new Error(`Comportement attendu non constaté : ${label}`);
  console.log(`✔ ${label}`);
};

// ---------------------------------------------------------------- parcours
let failed = false;
try {
  await go('/login');
  await audit('Connexion');
  await setValue('input[type=email]', EMAIL);
  await setValue('input[type=password]', account.password);
  await clickText('Se connecter');
  await waitFor("location.pathname === '/mfa'", 'second facteur');
  await audit('Second facteur — présentation');
  await clickText('Commencer');
  await waitFor("document.body.innerText.includes('Clé manuelle')", 'clé manuelle');
  await audit('Second facteur — QR code');
  const secret = await js('document.body.innerText.match(/Clé manuelle : ([A-Z2-7 ]+)/)[1]');
  const code = totp(secret);
  for (let i = 0; i < 6; i++) await setValue(`input[aria-label="Chiffre ${i + 1} sur 6"]`, code[i]);
  await clickText('Confirmer');
  await waitFor("document.body.innerText.includes('codes de secours')", 'codes de secours');
  await audit('Second facteur — codes de secours');
  await js("document.querySelector('input[type=checkbox]').click()");
  await clickText('Continuer');
  await waitFor("location.pathname === '/' && document.querySelector('main h1')", 'annuaire');
  for (const [path, label] of APP.ecrans) {
    await go(path);
    await waitFor("document.querySelector('main h1')", label);
    await audit(label);
  }
  if (APPLICATION === 'rh') {
    const fiche = await js("document.querySelector('main a[href^=\"/employees/\"]')?.getAttribute('href') ?? null");
    if (fiche) {
      await go(fiche);
      await waitFor("document.querySelector('main h1')", 'fiche');
      await audit('Fiche employé');
    }
  } else {
    // Fenêtres d'action de l'Administration, ouvertes puis refermées sans rien envoyer (aucune modification des comptes).
    await go('/');
    await waitFor("document.querySelector('main h1')", 'Utilisateurs');
    await clickText('Inviter');
    await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'invitation");
    await audit('Utilisateurs — inviter');
    await clickText('Annuler');
    await waitFor("!document.querySelector('[role=dialog]')", "fermeture de l'invitation");
    const coupure = await js(
      "(() => { const b = [...document.querySelectorAll('[role=menuitem], button')].find((x) => x.textContent.trim() === 'Couper les sessions'); if (!b) return false; b.click(); return true; })()",
    );
    if (coupure) {
      await waitFor("document.querySelector('[role=dialog] select')", 'fenêtre de coupure des sessions');
      await expectThat(
        'choix de la plateforme, « Toutes les plateformes » par défaut',
        "(() => { const s = document.querySelector('[role=dialog] select'); return s.value === '' && s.options[0].text === 'Toutes les plateformes' && s.options.length === 6 && !!s.closest('label'); })()",
      );
      await audit('Utilisateurs — couper des sessions');
      await clickText('Annuler');
    } else console.log('… aucune autre personne à qui couper les sessions (seed demo absent ?) : fenêtre non auditée');

    // Validation à deux (D93) : SEUL geste qui écrit, sur la pile jetable. Une demande d'attribution du rôle d'administration à un
    // compte métier de démonstration est déposée (202, rien n'est appliqué), puis annulée par son auteur depuis la page Demandes.
    const roles = await js(
      "(() => { const row = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes('@demo.investally.test') && !/Administrateur des comptes|Superviseur|Compte de secours/.test(r.textContent)); const b = row && row.querySelector('summary[aria-label^=Actions]'); if (!b) return false; b.click(); return true; })()",
    );
    if (roles) {
      await waitFor("[...document.querySelectorAll('[role=menuitem], button')].some((x) => x.textContent.trim() === 'Modifier les rôles')", 'menu des actions');
      await js("[...document.querySelectorAll('[role=menuitem], button')].find((x) => x.textContent.trim() === 'Modifier les rôles').click()");
      await waitFor("document.querySelector('[role=dialog] input[type=checkbox]')", 'fenêtre des rôles');
      await js(
        "(() => { const l = [...document.querySelectorAll('[role=dialog] label')].find((x) => x.textContent.includes('Administrateur des comptes')); l.querySelector('input').click(); })()",
      );
      await expectThat(
        'le rôle d’administration remplace les rôles métier et annonce la validation à deux',
        "(() => { const d = document.querySelector('[role=dialog]'); return [...d.querySelectorAll('input[type=checkbox]:checked')].length === 1 && d.textContent.includes('second administrateur'); })()",
      );
      await audit('Utilisateurs — rôles (validation à deux)');
      await clickText('Enregistrer');
      await waitFor("document.querySelector('[role=status].notice')?.textContent.includes('Demande enregistrée')", 'demande enregistrée');
      await go('/requests');
      await waitFor("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Annuler')", 'demande en attente');
      await expectThat(
        'l’auteur peut annuler mais pas approuver',
        "![...document.querySelectorAll('main button')].some((x) => x.textContent.trim() === 'Approuver')",
      );
      await audit('Demandes — une demande en attente');
      await js("[...document.querySelectorAll('main button')].find((x) => x.textContent.trim() === 'Annuler').click()");
      await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'annulation");
      await audit('Demandes — annuler sa demande');
      await clickText('Annuler la demande');
      await waitFor("document.querySelector('[role=status].notice')?.textContent.includes('Demande annulée')", 'demande annulée');
    } else console.log('… aucun compte de démonstration métier affiché (seed demo ?) : parcours de la validation à deux non joué');

    // Compte de secours (D93, CPT-4b) : SECOND geste qui écrit, sur la pile jetable. Une connexion du compte de secours de
    // démonstration (mot de passe seul : l'alerte naît à l'ouverture de la session) fait apparaître le bandeau rouge, que
    // l'administrateur acquitte.
    const secours = JSON.parse(readFileSync(join(home, 'demo-accounts.json'), 'utf8')).find((a) => a.email === 'secours@demo.investally.test');
    if (secours) {
      const res = await fetch(`${BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email: secours.email, password: secours.password }),
      });
      if (res.status !== 200) throw new Error(`connexion du compte de secours : ${res.status}`);
      await go('/supervision');
      await waitFor("document.getElementById('alerte-secours')", 'bandeau du compte de secours', 20_000);
      await expectThat(
        'bandeau annoncé comme une alerte, avec un titre',
        "document.getElementById('alerte-secours').closest('[role=alert]')?.tagName === 'SECTION' && document.getElementById('alerte-secours').tagName === 'H2'",
      );
      await audit('Bandeau du compte de secours');
      await js("[...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Acquitter').click()");
      await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'acquittement");
      await audit('Bandeau — acquitter l’alerte');
      await clickText('Acquitter l’alerte');
      await waitFor("document.body.innerText.includes('Alerte acquittée')", 'alerte acquittée');
    } else console.log('… compte de secours de démonstration absent (seed demo ?) : bandeau non audité');
  }

  // Fenêtre d'inactivité : durée d'essai de 3 minutes (le minimum), l'avertissement s'ouvre après une minute sans geste.
  await js("localStorage.setItem('investally:inactivite:essai-minutes', '3')");
  await go('/');
  console.log('… attente de l’avertissement (1 minute sans geste)');
  await waitFor("document.querySelector('[role=alertdialog]')", "avertissement d'inactivité", 90_000);
  await expectThat(
    'fenêtre modale nommée et décrite',
    "(() => { const d = document.querySelector('[role=alertdialog]'); return d.getAttribute('aria-modal') === 'true' && document.getElementById(d.getAttribute('aria-labelledby'))?.textContent === 'Toujours là ?' && !!document.getElementById(d.getAttribute('aria-describedby')); })()",
  );
  await expectThat('focus sur « Rester connecté »', "document.activeElement?.textContent.trim() === 'Rester connecté'");
  await expectThat('ouverture annoncée', "[...document.querySelectorAll('[role=status]')].some((e) => /déconnecté dans/.test(e.textContent))");
  await audit("Avertissement d'inactivité");
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await expectThat('Tab reste dans la fenêtre', "!!document.activeElement?.closest('[role=alertdialog]')");
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(500);
  await expectThat(
    'Échap prolonge (fenêtre fermée, « Session prolongée » annoncé)',
    "!document.querySelector('[role=alertdialog]') && [...document.querySelectorAll('[role=status]')].some((e) => e.textContent.includes('Session prolongée'))",
  );
  // Échéance : sans geste, l'avertissement revient, puis la session est fermée au bout de la durée d'essai.
  console.log('… attente de l’échéance (3 minutes sans geste)');
  const releve = setInterval(() => {
    js(
      "JSON.stringify({ page: location.pathname, avertissement: !!document.querySelector('[role=alertdialog]'), activiteIlYA: Math.round((Date.now() - Number(Object.entries(localStorage).find(([k]) => k.startsWith('investally:activite:'))?.[1] ?? 0)) / 1000) })",
    )
      .then((etat) => console.log(`  relevé : ${etat}`))
      .catch(() => {});
  }, 20_000);
  try {
    await waitFor("location.pathname === '/login' && document.body.innerText.includes('Session fermée')", 'déconnexion à l’échéance', 220_000);
  } finally {
    clearInterval(releve);
  }
  await expectThat('retour à la connexion avec le motif « Session fermée »', "document.body.innerText.includes('sans activité')");
  await audit('Connexion — après déconnexion pour inactivité');
  await go('/login');
  await expectThat('le motif disparaît au rechargement', "!document.body.innerText.includes('Session fermée')");
  await go(APP.protegee);
  await waitFor("location.pathname === '/login'", 'session bien fermée côté serveur');
  console.log('✔ la session est fermée : une page protégée renvoie à la connexion');
} catch (error) {
  failed = true;
  console.error(`✘ ${error.message}`);
}

mkdirSync(OUT, { recursive: true });
const date = new Date().toISOString().slice(0, 10);
const file = join(OUT, `audit-application-${APPLICATION}-${date}.json`);
writeFileSync(
  file,
  `${JSON.stringify({ date, base: BASE, navigateur: browserPath.split(/[\\/]/).pop(), compte: EMAIL.replace(/@.*/, '@…'), etats: results }, null, 2)}\n`,
);
const total = results.reduce((n, r) => n + r.axe.violations.length, 0);
console.log(`\n${total || failed ? '✘' : '✔'} ${results.length} états audités, ${total} violation(s). Résultats : ${file}`);
process.exit(total || failed ? 1 : 0);

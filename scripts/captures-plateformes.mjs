// Série de captures de référence des plateformes séparées (charte de tests, § 8) : application RH (apps/hr-web) et Administration
// (apps/admin-web), rôle par rôle, sur une pile JETABLE lancée par scripts/plateformes-local.mjs --seed=demo.
//
//   node scripts/captures-plateformes.mjs --partie rh|administration [--rh http://127.0.0.1:3002] [--admin http://127.0.0.1:3003]
//
// Comptes : administrateur.json et demo-accounts.json de INVESTALLY_PLATEFORMES_HOME (jamais affichés). Le second facteur est enrôlé par le
// script ; l'enrôlement (QR code, clé, codes de secours) n'est JAMAIS capturé. Edge sans fenêtre, thème clair, mouvements réduits, 1440 px.
// Le parcours écrit dans la base jetable : une demande d'absence, sa validation, une demande de rôle approuvée, une alerte du compte de secours
// acquittée. Captures dans docs/accessibilite/<lot>-captures/.
import { spawn, spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const PARTIE = arg('partie', 'rh');
// Reprise après un échec, sans rejouer ce qui écrit déjà dans la base : rh = public|collaborateur|manager|direction|rh.
const DEPUIS = arg('depuis', null);
const ETAPES_RH = ['public', 'collaborateur', 'manager', 'direction', 'rh'];
if (DEPUIS && !ETAPES_RH.includes(DEPUIS)) throw new Error(`--depuis : ${ETAPES_RH.join(', ')}`);
const jouer = (etape) => !DEPUIS || ETAPES_RH.indexOf(etape) >= ETAPES_RH.indexOf(DEPUIS);
if (!['rh', 'administration'].includes(PARTIE)) throw new Error('--partie rh ou administration');
const RH = arg('rh', 'http://127.0.0.1:3002');
const ADMIN = arg('admin', 'http://127.0.0.1:3003');
const home = resolve(process.env.INVESTALLY_PLATEFORMES_HOME ?? join(root, '..', 'investally-plateformes-local'));
const comptes = JSON.parse(readFileSync(join(home, 'demo-accounts.json'), 'utf8'));
const administrateur = JSON.parse(readFileSync(join(home, 'administrateur.json'), 'utf8'));
const compte = (prefixe) => {
  if (prefixe === 'admin') return administrateur;
  const c = comptes.find((a) => a.email.startsWith(`${prefixe}@`));
  if (!c) throw new Error(`Compte ${prefixe}@ absent de demo-accounts.json`);
  return c;
};
const OUT = join(root, 'docs', 'accessibilite');
const LARGEUR = 1440;
const HAUTEUR = 900;
const HAUTEUR_MAX = 2600;

// ---------------------------------------------------------------- navigateur sans fenêtre (protocole DevTools)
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
    '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'captures-plateformes-'))}`,
    '--no-first-run',
    `--window-size=${LARGEUR},${HAUTEUR}`,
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
const send = (method, params = {}, delai = 60_000) =>
  new Promise((ok, ko) => {
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      ko(new Error(`${method} : pas de réponse après ${delai / 1000} s`));
    }, delai);
    pending.set(id, (d) => {
      clearTimeout(timer);
      return d.error ? ko(new Error(`${method} : ${d.error.message}`)) : ok(d.result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: LARGEUR, height: HAUTEUR, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setEmulatedMedia', {
  features: [
    { name: 'prefers-color-scheme', value: 'light' },
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ],
});
const js = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'Erreur JS');
  return r.result.value;
};
const go = async (url) => {
  await send('Page.navigate', { url });
  await sleep(1500);
};
const waitFor = async (predicate, label, timeout = 20000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await js(`Boolean(${predicate})`).catch(() => false)) return;
    await sleep(250);
  }
  const etat = await js(
    "JSON.stringify({ page: location.pathname, texte: document.body.innerText.slice(0, 300), boutons: [...document.querySelectorAll('button, a, summary, [role=menuitem]')].map((b) => b.textContent.trim()).filter(Boolean).slice(0, 40) })",
  ).catch(() => 'illisible');
  throw new Error(`Délai dépassé : ${label} (état : ${etat})`);
};
const setValue = (selector, value) =>
  js(
    `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('Champ introuvable : ' + ${JSON.stringify(selector)}); const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`,
  );
/** Clique le premier bouton ou lien dont le texte (ou le nom accessible) commence par `text`, dans `scope` (sélecteur CSS). */
const clickText = (text, scope = 'body') =>
  js(
    `(() => { const s = document.querySelector(${JSON.stringify(scope)}); const b = s && [...s.querySelectorAll('button, a, summary, [role=menuitem]')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(text)}) || (x.getAttribute('aria-label') || '').startsWith(${JSON.stringify(text)})); if (!b) throw new Error('Bouton introuvable : ' + ${JSON.stringify(text)}); b.click(); })()`,
  );
const escape = async () => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
};

// ---------------------------------------------------------------- second facteur (TOTP), sans jamais rien afficher
// Clés enrôlées par ce script, gardées dans le dossier de la pile (jetable, hors du dépôt) pour pouvoir rejouer une partie.
const fichierSecrets = join(home, 'captures-mfa.json');
const secrets = new Map(existsSync(fichierSecrets) ? Object.entries(JSON.parse(readFileSync(fichierSecrets, 'utf8'))) : []);
const garderSecret = (email, secret) => {
  secrets.set(email, secret);
  writeFileSync(fichierSecrets, JSON.stringify(Object.fromEntries(secrets)), { mode: 0o600 });
};
const derniersCompteurs = new Map();
function totp(secret, counterValue) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/\s+/g, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(counterValue));
  const h = createHmac('sha1', Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2))))
    .update(counter)
    .digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
/** Un code neuf : un code déjà utilisé par ce compte est refusé (rejeu), on attend la fenêtre suivante. */
async function codeNeuf(email) {
  let compteur = Math.floor(Date.now() / 30000);
  while (derniersCompteurs.get(email) !== undefined && compteur <= derniersCompteurs.get(email)) {
    await sleep(1000);
    compteur = Math.floor(Date.now() / 30000);
  }
  // Trop près de la fin de la fenêtre : on attend la suivante, pour ne pas envoyer un code qui expire en route.
  if (30 - ((Date.now() / 1000) % 30) < 3) {
    await sleep(3500);
    compteur = Math.floor(Date.now() / 30000);
  }
  derniersCompteurs.set(email, compteur);
  return totp(secrets.get(email), compteur);
}
async function saisirCode(email) {
  const code = await codeNeuf(email);
  for (let i = 0; i < 6; i++) await setValue(`input[aria-label="Chiffre ${i + 1} sur 6"]`, code[i]);
}

/** Ferme la session du navigateur (cookies et stockage), sans toucher au serveur. */
async function oublier() {
  await send('Network.clearBrowserCookies');
  for (const origin of [RH, ADMIN]) await send('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage,session_storage' });
}

/**
 * Connexion complète. Premier passage : enrôlement du second facteur (non capturé). Ensuite : saisie du code ; `avantCode` est appelé
 * sur l'écran de saisie, avant de taper le code (pour le capturer vide).
 */
async function connecter(base, prefixe, { avantCode } = {}) {
  const { email, password } = compte(prefixe);
  await oublier();
  await go(`${base}/login`);
  await waitFor("document.querySelector('input[type=email]')", 'écran de connexion');
  await setValue('input[type=email]', email);
  await setValue('input[type=password]', password);
  await clickText('Se connecter');
  await waitFor("location.pathname === '/mfa'", `second facteur de ${prefixe}`);
  await waitFor("[...document.querySelectorAll('button')].some((b) => /Commencer|Vérifier|Valider|Continuer/.test(b.textContent))", 'écran du second facteur');
  const enrolement = await js("[...document.querySelectorAll('button')].some((b) => b.textContent.trim().startsWith('Commencer'))");
  if (enrolement) {
    await clickText('Commencer');
    await waitFor("document.body.innerText.includes('Clé manuelle')", 'clé manuelle');
    garderSecret(email, await js('document.body.innerText.match(/Clé manuelle : ([A-Z2-7 ]+)/)[1]'));
    await saisirCode(email);
    await clickText('Confirmer');
    await waitFor("document.body.innerText.includes('codes de secours')", 'codes de secours');
    await js("document.querySelector('input[type=checkbox]').click()");
    await clickText('Continuer');
  } else {
    if (!secrets.has(email)) throw new Error(`Second facteur de ${prefixe} déjà enrôlé hors de ce script : relancez sur une pile neuve.`);
    await waitFor('document.querySelector(\'input[aria-label="Chiffre 1 sur 6"]\')', 'saisie du code');
    if (avantCode) await avantCode();
    await saisirCode(email);
    await js("document.querySelector('main form button[type=submit], form button[type=submit]').click()");
  }
  await waitFor("location.pathname !== '/mfa' && location.pathname !== '/login' && document.querySelector('main h1')", `accueil de ${prefixe}`);
  await sleep(800);
}

// ---------------------------------------------------------------- capture
const liste = [];
/** Capture la page entière (jusqu'à 2600 px de haut, depuis le haut), ou la partie visible de l'écran (fenêtre de dialogue, menu). */
async function capture(lot, nom, { pleinePage = true, garderFocus = false } = {}) {
  await sleep(1200);
  if (!garderFocus)
    await js(
      "document.activeElement && document.activeElement !== document.body && !document.querySelector('[role=dialog], [role=alertdialog]') && document.activeElement.blur()",
    );
  let hauteur = HAUTEUR;
  if (pleinePage) {
    hauteur = Math.min(HAUTEUR_MAX, Math.max(HAUTEUR, await js('Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)')));
    await send('Emulation.setDeviceMetricsOverride', { width: LARGEUR, height: hauteur, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
  }
  // Edge sans fenêtre ne répond parfois pas à la première demande de capture (constaté sur l'organigramme) : jusqu'à trois essais.
  let data = null;
  for (let essai = 1; !data; essai++) {
    try {
      ({ data } = await send(
        'Page.captureScreenshot',
        pleinePage ? { format: 'png', clip: { x: 0, y: 0, width: LARGEUR, height: hauteur, scale: 1 } } : { format: 'png' },
        20_000,
      ));
    } catch (e) {
      if (essai >= 3) throw e;
      console.log(`… capture de ${nom} sans réponse, nouvel essai`);
      await sleep(1000);
    }
  }
  if (pleinePage) await send('Emulation.setDeviceMetricsOverride', { width: LARGEUR, height: HAUTEUR, deviceScaleFactor: 1, mobile: false });
  const dossier = join(OUT, `${lot}-captures`);
  mkdirSync(dossier, { recursive: true });
  writeFileSync(join(dossier, `${nom}.png`), Buffer.from(data, 'base64'));
  const page = await js('location.pathname');
  liste.push({ lot, nom, page, hauteur });
  console.log(`✔ ${lot}/${nom}.png  (${page}, ${hauteur} px)`);
}
const ouvrir = async (base, path, label) => {
  await go(base + path);
  await waitFor("document.querySelector('main h1') && !document.body.innerText.includes('Chargement…')", label);
};
const dialogue = (titre) =>
  waitFor(
    `[...document.querySelectorAll('[role=dialog], [role=alertdialog]')].some((d) => d.textContent.includes(${JSON.stringify(titre)}))`,
    `fenêtre « ${titre} »`,
  );

// ---------------------------------------------------------------- parcours de l'application RH (CPT-3a)
async function partieRh() {
  const L = 'cpt-3a';
  if (jouer('public')) {
    // Non connecté.
    await oublier();
    await go(`${RH}/login`);
    await waitFor("document.querySelector('input[type=email]')", 'connexion');
    await capture(L, 'connexion');
    await setValue('input[type=email]', compte('rh').email);
    await setValue('input[type=password]', 'mauvais-mot-de-passe-de-demonstration');
    await clickText('Se connecter');
    await waitFor("document.querySelector('[role=alert]')?.textContent.trim()", 'message de refus');
    await capture(L, 'connexion-identifiants-refuses');
    await go(`${RH}/forgot-password`);
    await waitFor("document.querySelector('h1')", 'mot de passe oublié');
    await capture(L, 'mot-de-passe-oublie');
    await go(`${RH}/reset-password`);
    await waitFor("document.querySelector('h1')", 'nouveau mot de passe');
    await capture(L, 'nouveau-mot-de-passe-lien-invalide');
    await go(`${RH}/invitation`);
    await waitFor("document.querySelector('h1')", 'invitation');
    await capture(L, 'invitation-lien-invalide');
  }
  if (jouer('collaborateur')) {
    // Collaborateur : il dépose la demande d'absence que le manager validera.
    await connecter(RH, 'compte1');
    await capture(L, 'collaborateur-annuaire');
    await ouvrir(RH, '/employees', 'personnel du collaborateur');
    const fiche = await js("document.querySelector('main a[href^=\"/employees/\"]')?.getAttribute('href') ?? null");
    if (fiche) {
      await ouvrir(RH, fiche, 'fiche du collaborateur');
      await capture(L, 'collaborateur-sa-fiche');
    } else console.log('… aucune fiche ouverte au collaborateur');
    await ouvrir(RH, '/leave', 'mes absences');
    await capture(L, 'collaborateur-mes-absences-solde-30-jours');
    await clickText('Demander une absence');
    await dialogue('Demander une absence');
    await js(
      "(() => { const s = document.querySelector('[role=dialog] select'); const o = [...s.options].find((x) => x.value && /cong/i.test(x.text)) ?? [...s.options].find((x) => x.value); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); })()",
    );
    const lundi = new Date();
    lundi.setDate(lundi.getDate() + ((8 - lundi.getDay()) % 7 || 7) + 7);
    const jour = (d) => d.toISOString().slice(0, 10);
    const mercredi = new Date(lundi);
    mercredi.setDate(lundi.getDate() + 2);
    const dates = await js("[...document.querySelectorAll('[role=dialog] input[type=date]')].length");
    if (dates < 2) throw new Error('Champs de dates introuvables');
    await js(
      `(() => { const [a, b] = document.querySelectorAll('[role=dialog] input[type=date]'); const set = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }; set(a, '${jour(lundi)}'); set(b, '${jour(mercredi)}'); })()`,
    );
    await sleep(300);
    await js("[...document.querySelectorAll('[role=dialog] button')].filter((b) => !b.classList.contains('secondary') && !b.disabled).pop().click()");
    await waitFor("!document.querySelector('[role=dialog]')", 'demande envoyée');
    await ouvrir(RH, '/presences', 'présences du collaborateur');
    await capture(L, 'collaborateur-presences');
  }
  if (jouer('manager')) {
    // Manager d'équipe (Responsable commercial, D84).
    await connecter(RH, 'commercial');
    await capture(L, 'manager-annuaire');
    await ouvrir(RH, '/employees', 'personnel du manager');
    await capture(L, 'manager-personnel-equipe');
    await ouvrir(RH, '/org-chart', 'organigramme du manager');
    await capture(L, 'manager-organigramme');
    await ouvrir(RH, '/leave', 'absences du manager');
    await capture(L, 'manager-mes-absences');
    await ouvrir(RH, '/leave/approvals', 'absences à valider');
    await waitFor("[...document.querySelectorAll('main button')].some((b) => b.textContent.trim() === 'Valider')", 'demande à valider');
    await capture(L, 'manager-absences-a-valider');
    await js("[...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Valider').click()");
    await dialogue('Valider la demande');
    await capture(L, 'manager-absences-dialogue-valider', { pleinePage: false, garderFocus: true });
    await js("[...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === 'Valider').click()");
    await waitFor("!document.querySelector('[role=dialog]')", 'demande validée');
    await ouvrir(RH, '/leave/calendar', 'calendrier du manager');
    await capture(L, 'manager-absences-calendrier');
    await go(`${RH}/leave/balances`);
    await waitFor("document.querySelector('main h1') || /refus|réservé/i.test(document.body.innerText)", 'soldes refusés');
    await capture(L, 'manager-soldes-reserves-a-la-rh');
    await ouvrir(RH, '/presences', 'présences du manager');
    await capture(L, 'manager-presences-equipe');
    const cellule = await js(
      "(() => { const b = [...document.querySelectorAll('main tbody button')].find((x) => !x.disabled); if (!b) return false; b.click(); return true; })()",
    );
    if (cellule) {
      await dialogue('Présence du jour');
      await capture(L, 'manager-presences-dialogue-saisie', { pleinePage: false, garderFocus: true });
      await escape();
    } else console.log('… aucune case de présence modifiable : fenêtre non capturée');
  }
  if (jouer('direction')) {
    // Direction : lecture de tout le personnel.
    await connecter(RH, 'direction');
    await ouvrir(RH, '/employees', 'personnel de la direction');
    await capture(L, 'direction-personnel');
    await ouvrir(RH, '/presences', 'présences de la direction');
    await capture(L, 'direction-presences');
  }
  if (jouer('rh')) {
    // RH : tous les écrans, puis le second facteur (seconde connexion) et l'inactivité.
    await connecter(RH, 'rh');
    await oublier();
    await connecter(RH, 'rh', { avantCode: () => capture(L, 'second-facteur-saisie-du-code', { garderFocus: true }) });
    await capture(L, 'rh-annuaire');
    await ouvrir(RH, '/employees', 'personnel');
    await capture(L, 'rh-personnel');
    const ficheRh = await js("document.querySelector('main a[href^=\"/employees/\"]')?.getAttribute('href') ?? null");
    await ouvrir(RH, ficheRh, 'fiche employé');
    await capture(L, 'rh-fiche-employe');
    await ouvrir(RH, '/org-chart', 'organigramme');
    await capture(L, 'rh-organigramme');
    await ouvrir(RH, '/leave', 'absences de la RH');
    await capture(L, 'rh-mes-absences');
    await clickText('Demander une absence');
    await dialogue('Demander une absence');
    await capture(L, 'rh-absence-dialogue-demande', { pleinePage: false, garderFocus: true });
    await escape();
    await ouvrir(RH, '/leave/approvals', 'absences à valider (RH)');
    await capture(L, 'rh-absences-a-valider');
    await ouvrir(RH, '/leave/calendar', 'calendrier (RH)');
    await capture(L, 'rh-absences-calendrier');
    await ouvrir(RH, '/leave/balances', 'soldes');
    await capture(L, 'rh-soldes-de-conge');
    await ouvrir(RH, '/leave/settings', 'paramètres');
    await capture(L, 'rh-parametres-des-conges');
    await ouvrir(RH, '/presences', 'présences (RH)');
    await capture(L, 'rh-presences-tout-le-personnel');

    // Inactivité (fiche 65) : durée d'essai de 3 minutes, l'avertissement s'ouvre après une minute sans geste.
    await js("localStorage.setItem('investally:inactivite:essai-minutes', '3')");
    await ouvrir(RH, '/', 'annuaire');
    console.log('… attente de l’avertissement d’inactivité (1 minute sans geste)');
    await waitFor("document.querySelector('[role=alertdialog]')", "avertissement d'inactivité", 100_000);
    await sleep(4000);
    await capture(L, 'inactivite-dialogue-toujours-la', { pleinePage: false, garderFocus: true });
    console.log('… attente de l’échéance (2 minutes)');
    await waitFor("location.pathname === '/login' && /Session fermée/.test(document.body.innerText)", 'session fermée', 160_000);
    await capture(L, 'connexion-session-fermee-apres-inactivite');
  }
}

// ---------------------------------------------------------------- parcours de l'Administration (CPT-3b, CPT-4a, CPT-4b)
// Les menus de ligne fermés restent dans la page : on cherche toujours dans le menu OUVERT (details[open]). La ligne est amenée à l'écran
// avant l'ouverture, car le menu, en position figée, se referme au défilement et au redimensionnement.
const ouvrirMenu = async (prefixe) => {
  const ok = await js(
    `(() => { document.querySelectorAll('details[open]').forEach((d) => (d.open = false)); const row = [...document.querySelectorAll('tbody tr')].find((r) => r.textContent.includes(${JSON.stringify(`${prefixe}@`)})); const b = row && row.querySelector('summary'); if (!b) return false; row.scrollIntoView({ block: 'center' }); return true; })()`,
  );
  if (!ok) throw new Error(`Menu des actions de ${prefixe}@ introuvable`);
  await sleep(400);
  await js(`[...document.querySelectorAll('tbody tr')].find((r) => r.textContent.includes(${JSON.stringify(`${prefixe}@`)})).querySelector('summary').click()`);
  await waitFor("[...document.querySelectorAll('details[open] button')].some((x) => x.textContent.trim() === 'Modifier les rôles')", 'menu des actions');
};
const choisirAction = (texte) =>
  js(`[...document.querySelectorAll('details[open] button')].find((x) => x.textContent.trim() === ${JSON.stringify(texte)}).click()`);
const cocherRole = (libelle) =>
  js(
    `(() => { const l = [...document.querySelectorAll('[role=dialog] label')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(libelle)})); if (!l) throw new Error('Rôle introuvable : ' + ${JSON.stringify(libelle)}); l.querySelector('input').click(); let c = l.parentElement; while (c && c.scrollHeight <= c.clientHeight + 1) c = c.parentElement; if (c) c.scrollTop += l.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientHeight / 3; })()`,
  );

async function partieAdministration() {
  // CPT-3b : connexion, refus d'un compte métier, écrans de l'administrateur.
  await oublier();
  await go(`${ADMIN}/login`);
  await waitFor("document.querySelector('input[type=email]')", 'connexion');
  await capture('cpt-3b', 'connexion');
  await go(`${ADMIN}/login`);
  await waitFor("document.querySelector('input[type=email]')", 'connexion');
  await setValue('input[type=email]', compte('compte1').email);
  await setValue('input[type=password]', compte('compte1').password);
  await clickText('Se connecter');
  await waitFor("document.querySelector('[role=alert]')?.textContent.trim()", 'refus neutre');
  await capture('cpt-3b', 'connexion-refus-neutre-compte-metier');

  await connecter(ADMIN, 'admin');
  await oublier();
  await connecter(ADMIN, 'admin', { avantCode: () => capture('cpt-3b', 'second-facteur-saisie-du-code', { garderFocus: true }) });
  await ouvrir(ADMIN, '/', 'utilisateurs');
  await capture('cpt-3b', 'utilisateurs');
  await ouvrirMenu('compte2');
  await capture('cpt-3b', 'utilisateurs-menu-des-actions', { pleinePage: false, garderFocus: true });
  await choisirAction('Couper les sessions');
  await waitFor("document.querySelector('[role=dialog] select')", 'fenêtre de coupure');
  await capture('cpt-3b', 'utilisateurs-dialogue-couper-les-sessions', { pleinePage: false, garderFocus: true });
  await escape();
  await ouvrir(ADMIN, '/rights', 'droits');
  await capture('cpt-3b', 'droits');
  await ouvrir(ADMIN, '/exports', 'exports');
  await capture('cpt-3b', 'exports');

  // CPT-4b (préparé ici) : Superviseur exclusif, compte de secours non proposé. Fenêtre refermée sans rien envoyer.
  await ouvrir(ADMIN, '/', 'utilisateurs');
  await ouvrirMenu('compte2');
  await choisirAction('Modifier les rôles');
  await waitFor("document.querySelector('[role=dialog] input[type=checkbox]')", 'fenêtre des rôles');
  await cocherRole('Superviseur');
  await capture('cpt-4b', 'roles-dialogue-superviseur-exclusif-sans-compte-de-secours', { pleinePage: false, garderFocus: true });
  await escape();

  // CPT-4a : validation à deux, sur compte3 (compte métier de démonstration).
  await ouvrir(ADMIN, '/', 'utilisateurs');
  await ouvrirMenu('compte3');
  await choisirAction('Modifier les rôles');
  await waitFor("document.querySelector('[role=dialog] input[type=checkbox]')", 'fenêtre des rôles');
  await cocherRole('Administrateur des comptes');
  await capture('cpt-4a', 'roles-dialogue-administrateur-exclusif-validation-a-deux', { pleinePage: false, garderFocus: true });
  await clickText('Enregistrer', '[role=dialog]');
  await waitFor("document.querySelector('[role=status].notice')?.textContent.includes('Demande enregistrée')", 'demande enregistrée');
  await capture('cpt-4a', 'utilisateurs-demande-enregistree');
  await ouvrir(ADMIN, '/requests', 'demandes');
  await waitFor("[...document.querySelectorAll('main button')].some((x) => x.textContent.trim() === 'Annuler')", 'demande en attente');
  await capture('cpt-4a', 'demandes-vue-de-l-auteur');
  await js("[...document.querySelectorAll('main button')].find((x) => x.textContent.trim() === 'Annuler').click()");
  await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'annulation");
  await capture('cpt-4a', 'demandes-dialogue-annuler', { pleinePage: false, garderFocus: true });
  await escape();

  // Second administrateur : il approuve.
  await connecter(ADMIN, 'admin2');
  await ouvrir(ADMIN, '/requests', 'demandes (admin2)');
  await waitFor("[...document.querySelectorAll('main button')].some((x) => x.textContent.trim() === 'Approuver')", 'bouton Approuver');
  await capture('cpt-4a', 'demandes-vue-du-second-administrateur');
  await js("[...document.querySelectorAll('main button')].find((x) => x.textContent.trim() === 'Approuver').click()");
  await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'approbation");
  await capture('cpt-4a', 'demandes-dialogue-approuver', { pleinePage: false, garderFocus: true });
  await clickText('Approuver et appliquer', '[role=dialog]');
  await waitFor('/Demande approuvée/.test(document.body.innerText)', 'demande approuvée');
  await capture('cpt-4a', 'demandes-approuvee');

  // CPT-4b : superviseur, les cinq vues, avant l'alerte.
  await connecter(ADMIN, 'superviseur');
  await capture('cpt-4b', 'superviseur-accueil-sessions-ouvertes');
  for (const [path, nom] of [
    ['/supervision/connexions', 'superviseur-connexions'],
    ['/supervision/refus', 'superviseur-refus-d-acces'],
    ['/supervision/journal', 'superviseur-journal-des-comptes'],
    ['/supervision/services', 'superviseur-etat-des-services'],
  ]) {
    await ouvrir(ADMIN, path, nom);
    await capture('cpt-4b', nom);
  }

  // Compte de secours : sa connexion déclenche l'alerte.
  await connecter(ADMIN, 'secours');
  await go(`${ADMIN}/supervision`);
  await waitFor("document.getElementById('alerte-secours')", 'bandeau chez le compte de secours', 60_000);
  await capture('cpt-4b', 'secours-bandeau-sans-acquitter');
  await connecter(ADMIN, 'superviseur');
  await waitFor("document.getElementById('alerte-secours')", 'bandeau chez le superviseur', 60_000);
  await capture('cpt-4b', 'superviseur-bandeau-du-compte-de-secours');
  await connecter(ADMIN, 'admin');
  await waitFor("document.getElementById('alerte-secours')", "bandeau chez l'administrateur", 60_000);
  await capture('cpt-4b', 'administrateur-bandeau-avec-acquitter');
  await js("[...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Acquitter').click()");
  await waitFor("document.querySelector('[role=dialog]')", "fenêtre d'acquittement");
  await capture('cpt-4b', 'administrateur-dialogue-acquitter', { pleinePage: false, garderFocus: true });
  await clickText('Acquitter l’alerte', '[role=dialog]');
  await waitFor("document.body.innerText.includes('Alerte acquittée')", 'alerte acquittée');
  await capture('cpt-4b', 'administrateur-alerte-acquittee');
}

let echec = false;
try {
  if (PARTIE === 'rh') await partieRh();
  else await partieAdministration();
} catch (e) {
  echec = true;
  console.error(`✘ ${e.message}`);
  try {
    mkdirSync(join(tmpdir(), 'captures-plateformes'), { recursive: true });
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const f = join(tmpdir(), 'captures-plateformes', `echec-${PARTIE}.png`);
    writeFileSync(f, Buffer.from(data, 'base64'));
    console.error(`  capture de l'écran en échec (hors du dépôt) : ${f}`);
  } catch {
    /* navigateur perdu */
  }
}
console.log(`\n${liste.length} capture(s).`);
socket.close();
process.exit(echec ? 1 : 0);

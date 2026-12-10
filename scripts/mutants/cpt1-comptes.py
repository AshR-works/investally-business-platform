"""Mutants du lot CPT-1 (service des comptes) : plateforme du jeton, révocation par plateforme, durée d'inactivité, jeton de service.

Chaque mutant est injecté seul, la suite indiquée est lancée, puis le fichier est restauré. Un mutant « tué » fait échouer
au moins un test. Suites : `acces` (paquet commun), `unit` (tests unitaires du service), `int` (tests unitaires, puis, si le
mutant survit, l'intégration ciblée sur une base jetable : plateformes-http et rbac-http).
Usage : `python scripts/mutants/cpt1-comptes.py` (tous), `python scripts/mutants/cpt1-comptes.py P1 R2` (quelques-uns),
`DRY=1 python …` (vérifie seulement que chaque motif est unique).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'comptes-api'
ACCES = REPO / 'packages' / 'acces'
IAM = API / 'src' / 'modules' / 'iam'
plateformes = ACCES / 'src' / 'plateformes.ts'
policy = IAM / 'domain' / 'session-policy.ts'
jwt = IAM / 'infrastructure' / 'es256-access-token.service.ts'
tokens = IAM / 'application' / 'session-token.service.ts'
authn = IAM / 'application' / 'authenticate-access-token.use-case.ts'
login = IAM / 'application' / 'login.use-case.ts'
refresh = IAM / 'application' / 'refresh-session.use-case.ts'
authz = IAM / 'application' / 'authorization.service.ts'
guard = IAM / 'presentation' / 'protected.decorator.ts'
admin = IAM / 'presentation' / 'admin.controllers.ts'
mgmt = IAM / 'application' / 'admin' / 'session-management.use-cases.ts'
repo = IAM / 'infrastructure' / 'prisma-session.repository.ts'
interne = IAM / 'presentation' / 'interne.controller.ts'
config = API / 'src' / 'platform' / 'plateformes-config.ts'

M = [
 # --- Plateforme du jeton (D82, LC-2)
 ('P1 droits de toutes les plateformes dans le jeton', plateformes, "if (cible !== plateforme && cible !== null) continue;", "if (false) continue;"),
 ('P2 permissions transverses retirées du jeton', plateformes, "if (cible !== plateforme && cible !== null) continue;", "if (cible !== plateforme) continue;"),
 ('P3 entrée sur une plateforme avec un droit transverse seulement', plateformes, "return grants.some((grant) => plateformeDe(grant.permission) === plateforme);", "return grants.some((grant) => plateformeDe(grant.permission) !== undefined);"),
 ('P4 audience non vérifiée par jose (ÉQUIVALENT : plateformeDeAudience refuse aussi une audience inconnue, défense en profondeur)', jwt, "        audience: PLATEFORMES.map(audienceDe),\n", ""),
 ('P5 plusieurs audiences acceptées', jwt, "typeof aud !== 'string')", "false)"),
 ('P6 droits du jeton non validés', jwt, "if (!plateforme || !droitsValides(droits)) return null;", "if (!plateforme) return null;"),
 ('P7 jeton émis pour la mauvaise plateforme', jwt, ".setAudience(audienceDe(claims.plateforme))", ".setAudience('investally:rh')"),
 ('P8 droits du jeton calculés pour une autre plateforme', tokens, "droitsPourPlateforme(await this.grants.grantsOf(session.userId), session.plateforme)", "droitsPourPlateforme(await this.grants.grantsOf(session.userId), 'RH' as typeof session.plateforme)"),
 ('P9 jeton accepté sur la session d’une autre plateforme', authn, "if (session.plateforme !== claims.plateforme) return null;", ""),
 ('P10 connexion sans droit sur la plateforme', login, "if (!peutEntrer(await this.grants.grantsOf(user.id), command.plateforme)) {", "if (false) {"),
 ('P11 session ouverte sur une autre plateforme', login, "userId: user.id, plateforme: command.plateforme,", "userId: user.id, plateforme: Plateforme.Rh,"),
 ('P12 rafraîchissement accepté depuis une autre plateforme', refresh, "if (session.plateforme !== command.plateforme) return { ok: false };", ""),
 ('P13 accès retiré non relu au rafraîchissement', refresh, "if (!peutEntrer(await this.grants.grantsOf(user.id), session.plateforme)) {", "if (false) {"),
 ('P14 contrôle de plateforme désactivé', authz, "if (attendue === null || attendue === plateformeActeur) return;", "return;"),
 ('P15 plateforme imposée par la route ignorée', authz, "const attendue = requise ?? plateformeDe(permission);", "const attendue = plateformeDe(permission);"),
 ('P16 refus de plateforme non audité', authz, "      action: AuditAction.AccessDenied,\n      newValue: { permission, plateforme: plateformeActeur", "      action: AuditAction.Read,\n      newValue: { permission, plateforme: plateformeActeur"),
 ('P17 le garde ne vérifie pas la plateforme', guard, "    await this.authorization.assertPlateforme(permission, request.actor.plateforme, actorContextFrom(request, request.actor), requise);\n", ""),
 ('P18 utilisateurs administrables depuis toute plateforme', admin, "@PlateformeRequise(Plateforme.Administration)\n@Controller('admin/users')", "@Controller('admin/users')"),
 # --- Révocation par plateforme (IW-4)
 ('R1 la plateforme demandée est ignorée (tout est coupé)', mgmt, "await this.sessions.revokeAllOfUserExcept(command.targetUserId, null, now, reason, command.plateforme);", "await this.sessions.revokeAllOfUserExcept(command.targetUserId, null, now, reason);"),
 ('R2 le dépôt ne filtre pas la plateforme', repo, "        ...(plateforme ? { plateforme } : {}),\n", ""),
 ('R3 révocation d’une plateforme non distinguée dans l’audit', mgmt, "        newValue: command.plateforme\n", "        newValue: false\n"),
 # --- Durée d'inactivité (IW-3)
 ('I1 inactivité de 8 h (ancienne valeur)', policy, "export const IDLE_MS = 3 * HOUR;", "export const IDLE_MS = 8 * HOUR;"),
 ('I2 Finance sans durée réduite', policy, "return plateforme === Plateforme.Finance ? { ...base, idleMs: FINANCE_IDLE_MS } : base;", "return base;"),
 ('I3 durée réduite appliquée partout', policy, "return plateforme === Plateforme.Finance ? { ...base, idleMs: FINANCE_IDLE_MS } : base;", "return { ...base, idleMs: FINANCE_IDLE_MS };"),
 ('I4 Finance à 2 h', policy, "export const FINANCE_IDLE_MS = 1 * HOUR;", "export const FINANCE_IDLE_MS = 2 * HOUR;"),
 ('I5 politique calculée pour la RH au lieu de la plateforme', login, "const policy = sessionPolicyFor(roles, command.plateforme);", "const policy = sessionPolicyFor(roles, Plateforme.Rh);"),
 # --- Jeton de service (interface interne)
 ('S1 requête relayée par l’aiguilleur acceptée', interne, "if (request.headers['x-forwarded-for'] !== undefined || request.headers['x-forwarded-host'] !== undefined) {", "if (false) {"),
 ('S2 X-Forwarded-Host non contrôlé', interne, " || request.headers['x-forwarded-host'] !== undefined) {", ") {"),
 ('S3 jeton de service non vérifié', interne, "if (!appelant) throw new DomainError('UNAUTHENTICATED', 'Jeton de service invalide');", ""),
 ('S4 empreinte comparée au jeton en clair', interne, "this.config.jetonsDeService.get(createHash('sha256').update(jeton).digest('hex'))", "this.config.jetonsDeService.get(jeton)"),
 ('S5 garde de service retiré du contrôleur', interne, "@UseGuards(JetonDeServiceGuard)\n", ""),
 ('S6 jeton en clair accepté dans la configuration', config, "if (!/^[0-9a-f]{64}$/.test(empreinte ?? ''))", "if (!empreinte)"),
 ('S7 deux appelants avec le même jeton', config, "if (map.has(empreinte)) throw", "if (false) throw"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

SUITE = {name: ('acces' if path == plateformes else 'int') for name, path, _, _ in M}


def read(path):
    raw = open(path, 'rb').read()
    return raw, raw.decode('utf8')


if os.environ.get('DRY'):
    bad = 0
    for name, path, a, b in M:
        n = read(path)[1].replace('\r\n', '\n').count(a)
        bad += n != 1
        print(name, 'ok' if n == 1 else f'MOTIF {n}')
    print('MOTIFS INVALIDES' if bad else 'tous les motifs sont uniques', bad)
    sys.exit(0)


def failed(cmd, cwd):
    """Vrai si la commande signale au moins un test rouge ou une suite qui ne compile plus (faute détectée)."""
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
    out = proc.stdout
    assert 'Tests:' in out or 'Test Suites:' in out, 'exécution non concluante : ' + out[-400:]
    return any((l.startswith('Tests:') or l.startswith('Test Suites:')) and ' failed' in l for l in out.splitlines())


def killed(name):
    if SUITE[name] == 'acces':
        return failed('pnpm exec jest --silent', ACCES)
    if failed('pnpm exec jest --silent --testPathIgnorePatterns integration', API):
        return True
    return failed('node scripts/test-db.mjs "--tests=plateformes-http|rbac-http"', API)


res = []
for name, path, a, b in M:
    raw, s = read(path)
    crlf = '\r\n' in s
    text = s.replace('\r\n', '\n')
    if text.count(a) != 1:
        print(name, 'MOTIF', text.count(a), flush=True)
        res.append((name, None))
        continue
    mutated = text.replace(a, b)
    open(path, 'wb').write((mutated.replace('\n', '\r\n') if crlf else mutated).encode('utf8'))
    try:
        k = killed(name)
    finally:
        open(path, 'wb').write(raw)
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
    res.append((name, k))
survivors = [n for n, k in res if k is not True]
print(f'\n{len(res) - len(survivors)} / {len(res)} tués')
for n in survivors:
    print('  survivant :', n)

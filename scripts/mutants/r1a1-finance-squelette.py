"""Mutants du lot R1a-1 (squelette de la plateforme Finance, D100) : jeton vérifié par la clé publique et réservé à la
Finance, état de session (60 s), droits du jeton, second facteur, refus audités dans le journal de la Finance, configuration
sans clé privée, et rôles Finance du catalogue commun (seuls les huit rôles FIN_* entrent, ils n'ouvrent que la Finance).

Chaque mutant est injecté seul, la suite indiquée est lancée, puis le fichier est restauré. Un mutant « tué » fait échouer
au moins un test : tests unitaires d'abord, puis, si le mutant survit, l'intégration de l'API Finance sur une base jetable.
Les mutants du catalogue (C*) sont jugés par les tests du paquet `@investally/acces`.
Usage : `python scripts/mutants/r1a1-finance-squelette.py` (tous), `python scripts/mutants/r1a1-finance-squelette.py J1 S3`
(quelques-uns), `DRY=1 python …` (vérifie seulement que chaque motif est unique).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
ACCES = REPO / 'packages' / 'acces'
ID = FIN / 'src' / 'modules' / 'identite'
verif = ID / 'infrastructure' / 'es256-verificateur.ts'
etat_http = ID / 'infrastructure' / 'http-etat-de-session.ts'
etats = ID / 'application' / 'etat-des-sessions.service.ts'
authn = ID / 'application' / 'authentifier-requete.use-case.ts'
authz = ID / 'application' / 'autorisation.service.ts'
guard = ID / 'presentation' / 'protected.decorator.ts'
espace = FIN / 'src' / 'modules' / 'espace' / 'presentation' / 'espace.controller.ts'
client = FIN / 'src' / 'platform' / 'comptes-internes.client.ts'
config = FIN / 'src' / 'platform' / 'app-config.loader.ts'
roles = ACCES / 'src' / 'roles.ts'

M = [
 # --- Jeton (clé publique, audience Finance, émetteur, droits)
 ('J1 jeton d’une autre plateforme accepté (les deux contrôles d’audience retirés)', verif, "        audience: audienceDe(Plateforme.Finance),\n        currentDate: now,\n        clockTolerance: TOLERANCE_HORLOGE_SECONDES,\n        requiredClaims: ['sub', 'exp', 'iat', 'aud'],\n      });\n      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };\n      // jose accepte un tableau d'audiences qui CONTIENT la Finance : seule une audience unique, égale à la Finance, est admise.\n      if (typeof sub !== 'string' || typeof sid !== 'string' || aud !== audienceDe(Plateforme.Finance)) return null;", "        currentDate: now,\n        clockTolerance: TOLERANCE_HORLOGE_SECONDES,\n        requiredClaims: ['sub', 'exp', 'iat', 'aud'],\n      });\n      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };\n      void aud;\n      if (typeof sub !== 'string' || typeof sid !== 'string') return null;"),
 ('J2 audience contrôlée par jose seulement (jeton à plusieurs audiences dont la Finance accepté)', verif, " || aud !== audienceDe(Plateforme.Finance)) return null;", ") return null;"),
 ('J3 émetteur non vérifié', verif, "        issuer: EMETTEUR_DES_JETONS,\n", ""),
 ('J4 droits hors Finance conservés', verif, "return plateforme === Plateforme.Finance || plateforme === null;", "return true;"),
 ('J5 portée inconnue acceptée', verif, "if (!entrees.every(([, portee]) => typeof portee === 'string' && PORTEES.has(portee))) return null;", ""),
 ('J6 second facteur supposé vérifié', authn, "mfaVerified: claims.amr.includes('otp')", "mfaVerified: true"),
 ('J7 production sans clé publique tolérée', verif, "if (config.env === 'production') throw new Error('Clé publique des jetons absente en production');", ""),
 ('J8 clé privée acceptée dans la configuration', config, "if (env.JWT_PRIVATE_KEY_PEM?.trim()) {", "if (false) {"),
 ('J9 audience RH attendue par la configuration', config, "audience: audienceDe(Plateforme.Finance) }", "audience: audienceDe(Plateforme.Rh) }"),
 # --- État de session (LC-1 = C)
 ('S1 session non vérifiée', authn, "    if (!(await this.sessions.accepte(claims.sid, claims.sub))) return null;\n", ""),
 ('S2 cache d’une heure au lieu de 60 s', config, "cacheSessionMs: 60_000", "cacheSessionMs: 3_600_000"),
 ('S3 panne = session vue révoquée rouverte', etats, "if (connu) return this.conforme(connu, userId);", "if (connu) return true;"),
 ('S4 session d’une autre plateforme (RH, CRM) acceptée', etats, " && etat.plateforme === Plateforme.Finance", ""),
 ('S5 session d’un autre compte acceptée', etats, "etat.utilisateur === userId && ", ""),
 ('S6 session inactive lue comme panne', etat_http, "if (corps?.active === false) return { active: false };", "if (corps?.active === false) return 'indisponible';"),
 ('S7 jeton de service non envoyé', client, "authorization: `Bearer ${this.config.jetonDeService}`, ", ""),
 # --- Droits (LC-2), second facteur, audit
 ('A1 permission non contrôlée', authz, "if (granted !== null && (minScope === undefined || scopeCovers(granted, minScope as Scope))) return;", "return;"),
 ('A2 refus non audité', authz, "action: AuditAction.AccessDenied,", "action: AuditAction.Read,"),
 ('A3 refus audité sous un autre module', authz, "module: 'finance',", "module: 'hr',"),
 ('A4 second facteur non exigé', guard, "UseGuards(AccessTokenGuard, RequireMfaGuard, PermissionGuard)", "UseGuards(AccessTokenGuard, PermissionGuard)"),
 ('E1 entrée protégée par un droit transverse (tout compte entre)', espace, "@Protected('finance.workspace.read')", "@Protected('iam.session.read')"),
 # --- Catalogue commun : rôles Finance (D98, D100)
 ('C1 le rôle FINANCE du CRM entre dans la Finance', roles, "    g('training.enrollment.read', All), g('training.session.read', All),\n    g('reporting.kpi.read', All),", "    g('training.enrollment.read', All), g('training.session.read', All),\n    g('reporting.kpi.read', All), g('finance.workspace.read', All),"),
 ('C2 un rôle Finance ouvre aussi la RH', roles, "  [RoleCode.FinViewer]: [g('finance.workspace.read', All),", "  [RoleCode.FinViewer]: [g('finance.workspace.read', All), g('hr.directory.read', All),"),
 ('C3 le Super administrateur du CRM entre dans la Finance', roles, "    g('reporting.*', All),\n  ],", "    g('reporting.*', All),\n    g('finance.*', All),\n  ],"),
 ('C4 un rôle Finance sans droit d’entrée', roles, "  [RoleCode.FinController]: [g('finance.workspace.read', All),", "  [RoleCode.FinController]: ["),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

SUITE = {name: ('acces' if str(path).startswith(str(ACCES)) else 'finance') for name, path, _, _ in M}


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
    if failed('pnpm exec jest --silent --testPathIgnorePatterns integration', FIN):
        return True
    return failed('node scripts/test-db.mjs', FIN)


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

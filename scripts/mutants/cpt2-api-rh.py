"""Mutants du lot CPT-2 (API RH séparée) : jeton vérifié par la clé publique, état de session (60 s), droits du jeton,
équipe de l'organigramme (LC-3), lecture des comptes par l'interface interne (LC-4), configuration sans clé privée.

Chaque mutant est injecté seul, la suite indiquée est lancée, puis le fichier est restauré. Un mutant « tué » fait échouer
au moins un test : tests unitaires d'abord, puis, si le mutant survit, l'intégration sur une base jetable (toute la suite
de l'API RH, ou `plateformes-http` pour le service des comptes).
Usage : `python scripts/mutants/cpt2-api-rh.py` (tous), `python scripts/mutants/cpt2-api-rh.py J1 S3` (quelques-uns),
`DRY=1 python …` (vérifie seulement que chaque motif est unique).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
RH = REPO / 'apps' / 'rh-api'
COMPTES = REPO / 'apps' / 'comptes-api'
ID = RH / 'src' / 'modules' / 'identite'
HR = RH / 'src' / 'modules' / 'hr'
verif = ID / 'infrastructure' / 'es256-verificateur.ts'
etat_http = ID / 'infrastructure' / 'http-etat-de-session.ts'
etats = ID / 'application' / 'etat-des-sessions.service.ts'
authn = ID / 'application' / 'authentifier-requete.use-case.ts'
authz = ID / 'application' / 'autorisation.service.ts'
guard = ID / 'presentation' / 'protected.decorator.ts'
equipe = HR / 'infrastructure' / 'prisma-equipe.ts'
annuaire = HR / 'infrastructure' / 'http-user-directory.ts'
cas = HR / 'application' / 'employee-use-cases.ts'
client = RH / 'src' / 'platform' / 'comptes-internes.client.ts'
config = RH / 'src' / 'platform' / 'app-config.loader.ts'
users_repo = COMPTES / 'src' / 'modules' / 'iam' / 'infrastructure' / 'prisma-user.repository.ts'

M = [
 # --- Jeton (clé publique, audience RH, émetteur, droits)
 ('J1 jeton d’une autre plateforme accepté (les deux contrôles d’audience retirés)', verif, "        audience: audienceDe(Plateforme.Rh),\n        currentDate: now,\n        clockTolerance: TOLERANCE_HORLOGE_SECONDES,\n        requiredClaims: ['sub', 'exp', 'iat', 'aud'],\n      });\n      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };\n      // jose accepte un tableau d'audiences qui CONTIENT la RH : seule une audience unique, égale à la RH, est admise.\n      if (typeof sub !== 'string' || typeof sid !== 'string' || aud !== audienceDe(Plateforme.Rh)) return null;", "        currentDate: now,\n        clockTolerance: TOLERANCE_HORLOGE_SECONDES,\n        requiredClaims: ['sub', 'exp', 'iat', 'aud'],\n      });\n      const { sub, sid, amr, aud, droits } = payload as { sub?: unknown; sid?: unknown; amr?: unknown; aud?: unknown; droits?: unknown };\n      // jose accepte un tableau d'audiences qui CONTIENT la RH : seule une audience unique, égale à la RH, est admise.\n      if (typeof sub !== 'string' || typeof sid !== 'string') return null;"),
 ('J2 audience contrôlée par jose seulement (jeton à plusieurs audiences dont la RH accepté)', verif, " || aud !== audienceDe(Plateforme.Rh)) return null;", ") return null;"),
 ('J3 émetteur non vérifié', verif, "        issuer: EMETTEUR_DES_JETONS,\n", ""),
 ('J4 droits hors RH conservés', verif, "return plateforme === Plateforme.Rh || plateforme === null;", "return true;"),
 ('J5 portée inconnue acceptée', verif, "if (!entrees.every(([, portee]) => typeof portee === 'string' && PORTEES.has(portee))) return null;", ""),
 ('J6 second facteur supposé vérifié', authn, "mfaVerified: claims.amr.includes('otp')", "mfaVerified: true"),
 ('J7 production sans clé publique tolérée', verif, "if (config.env === 'production') throw new Error('Clé publique des jetons absente en production');", ""),
 ('J8 clé privée acceptée dans la configuration', config, "if (env.JWT_PRIVATE_KEY_PEM?.trim()) {", "if (false) {"),
 ('J9 production sans clé publique (configuration)', config, "if (production && !publicKeyPem) throw", "if (false) throw"),
 # --- État de session (LC-1 = C)
 ('S1 session non vérifiée', authn, "    if (!(await this.sessions.accepte(claims.sid, claims.sub))) return null;\n", ""),
 ('S2 cache d’une heure au lieu de 60 s', config, "cacheSessionMs: 60_000", "cacheSessionMs: 3_600_000"),
 ('S3 panne du service des comptes = refus', etats, "jeton accepté sur sa seule signature (LC-1)');\n      return true;", "jeton accepté sur sa seule signature (LC-1)');\n      return false;"),
 ('S4 panne = session vue révoquée rouverte', etats, "if (connu) return this.conforme(connu, userId);", "if (connu) return true;"),
 ('S5 session d’une autre plateforme acceptée', etats, " && etat.plateforme === 'RH'", ""),
 ('S6 session d’un autre compte acceptée', etats, "etat.utilisateur === userId && ", ""),
 ('S7 session inactive lue comme panne', etat_http, "if (corps?.active === false) return { active: false };", "if (corps?.active === false) return 'indisponible';"),
 ('S8 jeton de service non envoyé', client, "authorization: `Bearer ${this.config.jetonDeService}`, ", ""),
 # --- Droits et équipe (LC-2, LC-3)
 ('A1 permission non contrôlée', authz, "if (granted !== null && (minScope === undefined || scopeCovers(granted, minScope as Scope))) return;", "return;"),
 ('A2 refus non audité', authz, "action: AuditAction.AccessDenied,", "action: AuditAction.Read,"),
 ('A3 second facteur non exigé', guard, "UseGuards(AccessTokenGuard, RequireMfaGuard, PermissionGuard)", "UseGuards(AccessTokenGuard, PermissionGuard)"),
 ('A4 équipe vide', equipe, "    return membres.flatMap((m) => (m.userId ? [m.userId] : []));", "    return [];"),
 ('A5 équipe = toutes les fiches liées', equipe, "where: { managerEmployeeId: moi.id, userId: { not: null } }", "where: { userId: { not: null } }"),
 # --- Comptes lus par l'interface interne (LC-4)
 ('U1 panne lue comme « compte introuvable »', annuaire, "if (reponse === 'indisponible') throw indisponible();", "if (reponse === 'indisponible') return null;"),
 ('U2 panne = aucun compte à lier', annuaire, "const reponse = await this.client.lire('/interne/v1/comptes/assignables');\n    if (reponse === 'indisponible' || reponse.statut !== 200) throw indisponible();", "const reponse = await this.client.lire('/interne/v1/comptes/assignables');\n    if (reponse === 'indisponible' || reponse.statut !== 200) return [];"),
 ('U3 lecture bloquée par une panne des comptes', cas, "if (e instanceof DomainError && e.code === 'UNAVAILABLE') return siIndisponible;", ""),
 ('U4 comptes désactivés proposés à la liaison', users_repo, "where: { deletedAt: null, status: { in: ['ACTIVE', 'PENDING'] } },", "where: { deletedAt: null },"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

SUITE = {name: ('comptes' if str(path).startswith(str(COMPTES)) else 'rh') for name, path, _, _ in M}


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
    if SUITE[name] == 'comptes':
        if failed('pnpm exec jest --silent --testPathIgnorePatterns integration', COMPTES):
            return True
        return failed('node scripts/test-db.mjs "--tests=plateformes-http"', COMPTES)
    if failed('pnpm exec jest --silent --testPathIgnorePatterns integration', RH):
        return True
    return failed('node scripts/test-db.mjs', RH)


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

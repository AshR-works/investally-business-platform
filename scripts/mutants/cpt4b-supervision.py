"""Mutants du lot CPT-4b (supervision et compte de secours, D93) : superviseur en lecture seule, écrans de supervision
réservés à l'Administration, alerte à chaque connexion du compte de secours (bandeau, audit, e-mail), acquittement par un
administrateur seulement, rôle de secours créé sur le serveur seulement, invariant du dernier administrateur.

Même méthode que les autres lots : chaque mutant est injecté seul, la suite indiquée est lancée, puis le fichier est
restauré. Tests unitaires d'abord, puis l'intégration sur une base jetable (supervision, matrice des droits, validation à
deux, administration). Les mutants du catalogue commun (`packages/acces`) sont jugés par ses propres tests.
Usage : `python scripts/mutants/cpt4b-supervision.py` (tous), `python scripts/mutants/cpt4b-supervision.py A1 S2`
(quelques-uns), `DRY=1 python …` (vérifie seulement que chaque motif est unique).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
COMPTES = REPO / 'apps' / 'comptes-api'
ACCES = REPO / 'packages' / 'acces'
IAM = COMPTES / 'src' / 'modules' / 'iam'
roles = ACCES / 'src' / 'roles.ts'
administration = ACCES / 'src' / 'administration.ts'
connexion = IAM / 'application' / 'login.use-case.ts'
alerte = IAM / 'domain' / 'emergency-alert.ts'
alertes = IAM / 'infrastructure' / 'prisma-emergency-alert.repository.ts'
supervision = IAM / 'presentation' / 'supervision.controller.ts'
invitations = IAM / 'application' / 'admin' / 'invitations.use-cases.ts'
lecteur = IAM / 'infrastructure' / 'prisma-supervision.reader.ts'
requetes = IAM / 'application' / 'admin' / 'supervision.queries.ts'

M = [
 # --- Superviseur : lecture seule, rôle exclusif, ne compte pas comme administrateur (catalogue commun)
 ('R1 le superviseur coupe les sessions des autres', roles, "g('iam.session.revoke', Own), g('audit.log.read', All)],", "g('iam.session.revoke', All), g('audit.log.read', All)],"),
 ('R2 le superviseur désactive des comptes', roles, "[RoleCode.Supervisor]: [g('iam.session.read', All),", "[RoleCode.Supervisor]: [g('iam.user.disable', All), g('iam.session.read', All),"),
 ('R3 le superviseur compte comme administrateur (dernier administrateur)', administration, "new Set([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin]);", "new Set([RoleCode.AccountsAdmin, RoleCode.EmergencyAdmin, RoleCode.Supervisor]);"),
 ('R4 deux rôles d’administration cumulés', administration, "return roles.some(estRoleDAdministration) && new Set(roles).size > 1;", "return roles.some(estRoleDAdministration) && roles.some((role) => !estRoleDAdministration(role));"),
 ('R5 le compte de secours n’ouvre pas l’Administration', administration, "new Set([RoleCode.AccountsAdmin, RoleCode.Supervisor, RoleCode.EmergencyAdmin]);", "new Set([RoleCode.AccountsAdmin, RoleCode.Supervisor]);"),
 # --- Écrans de supervision
 ('S1 supervision lisible depuis une plateforme métier', supervision, "@PlateformeRequise(Plateforme.Administration)\n@Controller('admin/supervision')", "@Controller('admin/supervision')"),
 ('S2 le journal des comptes mêle les connexions', requetes, "  journal: [\n    AuditAction.Create,", "  journal: [\n    AuditAction.Login, AuditAction.Create,"),
 ('S3 sessions ouvertes : les sessions fermées restent listées', lecteur, "where: { loggedOutAt: null, revokedAt: null, expiresAt: { gt: now }, absoluteExpiresAt: { gt: now } },", "where: {},"),
 # --- Compte de secours
 ('A1 connexion du compte de secours sans alerte', connexion, "const alert = roles.includes(RoleCode.EmergencyAdmin)", "const alert = false"),
 ('A2 alerte sans e-mail', connexion, "    if (result.alert) await this.emergency.notify(result.alert, command.actor);\n", ""),
 ('A3 le compte de secours acquitte sa propre alerte', alerte, "if (by === this.props.userId) throw", "if (false) throw"),
 ('A4 le superviseur acquitte une alerte', supervision, "@Protected('iam.user.update', { minScope: 'ALL' })", "@Protected('audit.log.read', { minScope: 'ALL' })"),
 ('A5 e-mail aux seuls administrateurs (superviseurs oubliés)', alertes, "roles: { some: { role: { code: { in: [...ROLES_D_ADMINISTRATION] } } } },", "roles: { some: { role: { code: { in: ['ACCOUNTS_ADMIN'] } } } },"),
 ('A6 alerte acquittée deux fois', alerte, "if (this.acknowledged) throw", "if (false) throw"),
 ('A7 rôle de secours attribuable depuis l’Administration', invitations, "if (roles.includes(RoleCode.EmergencyAdmin)) {", "if (false) {"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

SUITE = {name: ('acces' if str(path).startswith(str(ACCES)) else 'comptes') for name, path, _, _ in M}
INTEGRATION = 'supervision|rbac-http|admin-requests|admin-flows'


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
    if failed('pnpm exec jest --silent --testPathIgnorePatterns integration', COMPTES):
        return True
    return failed(f'node scripts/test-db.mjs "--tests={INTEGRATION}"', COMPTES)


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

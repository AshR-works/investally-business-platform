"""Mutants du lot CPT-4a (administration séparée, D93) : rôles d'administration exclusifs, entrée réservée à
l'Administration, validation à deux (porte, auteur, droit de l'opération, second facteur récent, expiration, doublon),
dernier administrateur.

Chaque mutant est injecté seul, la suite indiquée est lancée, puis le fichier est restauré. Un mutant « tué » fait échouer
au moins un test : tests unitaires d'abord, puis, si le mutant survit, l'intégration sur une base jetable (fichiers de la
validation à deux, de l'administration, des droits HTTP et des plateformes). Les mutants du catalogue commun
(`packages/acces`) sont jugés par ses propres tests (les services lisent sa version compilée).
Usage : `python scripts/mutants/cpt4a-administration-separee.py` (tous), `python scripts/mutants/cpt4a-administration-separee.py G1 D3`
(quelques-uns), `DRY=1 python …` (vérifie seulement que chaque motif est unique).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
COMPTES = REPO / 'apps' / 'comptes-api'
ACCES = REPO / 'packages' / 'acces'
IAM = COMPTES / 'src' / 'modules' / 'iam'
gestion = IAM / 'application' / 'admin' / 'user-management.use-cases.ts'
invitations = IAM / 'application' / 'admin' / 'invitations.use-cases.ts'
mdp = IAM / 'application' / 'admin' / 'password-reset.use-cases.ts'
mfa = IAM / 'application' / 'mfa-management.use-cases.ts'
creation = IAM / 'application' / 'create-user.use-case.ts'
connexion = IAM / 'application' / 'login.use-case.ts'
demande = IAM / 'domain' / 'admin-request.ts'
porte = IAM / 'application' / 'admin' / 'admin-request-gate.ts'
decisions = IAM / 'application' / 'admin' / 'admin-requests.use-cases.ts'
controleurs = IAM / 'presentation' / 'admin.controllers.ts'
utilisateurs = IAM / 'infrastructure' / 'prisma-user.repository.ts'
administration = ACCES / 'src' / 'administration.ts'

M = [
 # --- Porte de la validation à deux : chaque opération sensible sur un compte d'administration attend un second administrateur
 ('G1 rôle d’administration attribué ou retiré sans approbation', gestion, "if (!unchanged && (porteUnRoleDAdministration(before) || porteUnRoleDAdministration(roles)) && !command.viaRequest) {", "if (false) {"),
 ('G2 administrateur réactivé sans approbation', gestion, "if (user.status !== UserStatus.Active && porteUnRoleDAdministration(roles) && !command.viaRequest) {", "if (false) {"),
 ('G3 administrateur invité sans approbation', invitations, "if (porteUnRoleDAdministration(roles) && !command.viaRequest) {", "if (false) {"),
 ('G4 second facteur d’un administrateur réinitialisé sans approbation', mfa, "if (!command.viaRequest && porteUnRoleDAdministration(await this.users.roleCodesOf(user.id))) {", "if (false) {"),
 ('G5 mot de passe d’un administrateur réinitialisé sans approbation', mdp, "if (!command.viaRequest && porteUnRoleDAdministration(await this.users.roleCodesOf(found.id))) {", "if (false) {"),
 # --- Décision
 ('D1 l’auteur approuve sa propre demande', demande, "if (approverId === this.props.requestedBy) {", "if (false) {"),
 ('D2 droit de l’opération non vérifié à l’approbation', decisions, "    assertMayDecide(command.access, preview.kind);\n", ""),
 ('D3 approbation sans second facteur récent', controleurs, "  @Protected('iam.user.read', { stepUp: true })\n  approve(", "  @Protected('iam.user.read')\n  approve("),
 ('D4 demande jamais expirée', demande, "now.getTime() >= this.props.expiresAt.getTime()) return AdminRequestStatus.Expired;", "false) return AdminRequestStatus.Expired;"),
 ('D5 deux demandes identiques en attente', porte, "if (existing?.isOpen(now)) {", "if (false) {"),
 # --- Rôles exclusifs (CPT4-1)
 ('C1 cumul d’un rôle d’administration et d’un rôle métier (invitation, attribution)', invitations, "if (cumulInterdit(roles)) {", "if (false) {"),
 ('C2 Super administrateur encore attribuable', invitations, "if (roles.includes(RoleCode.SuperAdmin)) {", "if (false) {"),
 ('C3 cumul à la création en ligne de commande', creation, "if (cumulInterdit(command.roles)) {", "if (false) {"),
 # --- Entrée réservée (CPT4-6)
 ('E1 un compte métier entre dans l’Administration (connexion)', connexion, "peutEntrerAvecRoles(roles, await this.grants.grantsOf(user.id), command.plateforme)", "peutEntrerAvecRoles([...roles, 'ACCOUNTS_ADMIN' as never], await this.grants.grantsOf(user.id), command.plateforme)"),
 ('E2 entrée dans l’Administration selon les seuls droits (catalogue commun)', administration, "  if (plateforme === Plateforme.Administration && !porteUnRoleDAdministration(roles)) return false;\n", ""),
 # --- Dernier administrateur
 ('I1 administrateurs actifs mal comptés', utilisateurs, "roles: { some: { role: { code: { in: [...ROLES_D_ADMINISTRATION] } } } } },", "roles: { some: { role: { code: { in: ['SUPER_ADMIN'] } } } } },"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

SUITE = {name: ('acces' if str(path).startswith(str(ACCES)) else 'comptes') for name, path, _, _ in M}
INTEGRATION = 'admin-requests|admin-flows|rbac-http|plateformes-http|mfa-flows|password-reset'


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

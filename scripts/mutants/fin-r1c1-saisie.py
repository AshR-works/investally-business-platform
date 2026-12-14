"""Mutants du lot R1c-1 (journaux et brouillons d'écriture, D111).

E* : règles de saisie (domaine, Jest). S* : service et routes (intégration sur base jetable, plus lent). A* : droits (rôles, menu,
écran). W* : logique web. Usage : `python scripts/mutants/fin-r1c1-saisie.py [E1 S1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
MOD = FIN / 'src' / 'modules' / 'ecritures'
DOM = MOD / 'domain' / 'piece.ts'
SRV = MOD / 'application' / 'ecritures.service.ts'
REP = MOD / 'infrastructure' / 'prisma-ecritures.repository.ts'
CTL = MOD / 'presentation' / 'ecritures.controller.ts'
LOG = FIN / 'src' / 'cli' / 'journaux.logic.ts'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
WEB = REPO / 'apps' / 'finance-web'
NAV = WEB / 'lib' / 'nav.ts'
LIB = WEB / 'lib' / 'ecritures.ts'
PAGE = WEB / 'app' / '(app)' / 'ecritures' / 'page.tsx'
JEST = ('npx jest src/modules/ecritures src/cli/journaux', FIN)
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=ecritures.integration', REPO)
ACCES = ('npx jest src/roles.spec.ts', REPO / 'packages' / 'acces')
VITEST = ('npx vitest run', WEB)

M = [
 ('E1 exercice clos accepté', DOM, "else if (exercice.statut !== 'OUVERT') erreurs.push", "else if (false) erreurs.push", JEST),
 ('E2 compte collectif sans tiers', DOM, 'else if (compte.collectif) erreurs.push', 'else if (false) erreurs.push', JEST),
 ('E3 débit et crédit sur une ligne', DOM, 'else if ((l.debit > 0) === (l.credit > 0)) erreurs.push', 'else if (l.debit < 0) erreurs.push', JEST),
 ('E4 journal des à-nouveaux saisi', DOM, "else if (j.type === 'A_NOUVEAUX') erreurs.push", "else if (false) erreurs.push", JEST),
 ('E5 contrepartie non signalée', DOM, 'if (journal.compteContrepartieId && !lignes.some', 'if (false && !lignes.some', JEST),
 ('E6 montant décimal', DOM, 'Number.isSafeInteger(m) && m >= 0', "typeof m === 'number' && m >= 0", JEST),
 ('E7 caisse sans le compte 571000', LOG, "{ code: 'CA', libelle: 'Caisse', type: 'CAISSE', contrepartie: '571000' }", "{ code: 'CA', libelle: 'Caisse', type: 'CAISSE', contrepartie: null }", JEST),
 ('S1 version ignorée', SRV, "if (etat.version !== version) throw", "if (false) throw", INTEG),
 ('S2 pièce validée modifiable', SRV, "if (etat.statut !== 'BROUILLON') throw", "if (false) throw", INTEG),
 ('S3 saisie sans audit', SRV, "        entityId: id,\n        action: AuditAction.Create,", "        entityId: id,\n        action: AuditAction.View,", INTEG),
 ('S4 pièce d’un autre dossier', REP, "where: { id: pieceId, dossierId },", "where: { id: pieceId },", INTEG),
 ('S5 compte d’un autre dossier', REP, "where: { dossierId, id: { in: [...compteIds] } }", "where: { id: { in: [...compteIds] } }", INTEG),
 ('S6 saisie au droit de lecture', CTL, "  @Post('pieces')\n  @Protected('finance.entry.create')", "  @Post('pieces')\n  @Protected('finance.entry.read')", INTEG),
 ('A1 saisie retirée à l’agent de saisie', ROLES, "  [RoleCode.FinClerk]: [\n    g('finance.entry.create', All),\n", "  [RoleCode.FinClerk]: [\n", ACCES),
 ('A2 menu sans droit propre', NAV, "icon: 'edit', permission: 'finance.entry.read'", "icon: 'edit', permission: 'finance.workspace.read'", VITEST),
 ('A3 saisie pour tous à l’écran', PAGE, 'const peutSaisir = can(profile, DROIT_SAISIR);', 'const peutSaisir = !!profile;', VITEST),
 ('W1 montant décimal accepté', LIB, "if (!/^\\d{1,14}$/.test(net)) return null;", "if (!/^[\\d,.-]{1,14}$/.test(net)) return null;", VITEST),
 ('W2 contrepartie au mauvais sens', LIB, "debit: b.ecart < 0 ? String(-b.ecart) : '', credit: b.ecart > 0 ? String(b.ecart) : ''", "debit: b.ecart > 0 ? String(b.ecart) : '', credit: b.ecart < 0 ? String(-b.ecart) : ''", VITEST),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=1200, shell=True)
    assert ('Tests:' in proc.stdout or 'Tests ' in proc.stdout), 'exécution non concluante : ' + proc.stdout[-600:]
    return proc.returncode != 0

only = sys.argv[1:]
dry = os.environ.get('DRY') == '1'
retenus = [m for m in M if not only or m[0].split()[0] in only]
tues = 0
for name, path, pattern, replacement, (cmd, cwd) in retenus:
    original = path.read_text(encoding='utf-8')
    n = original.count(pattern)
    if dry:
        print(name, 'ok' if n == 1 else f'MOTIF TROUVÉ {n} FOIS')
        continue
    assert n == 1, f'{name} : motif trouvé {n} fois'
    path.write_text(original.replace(pattern, replacement), encoding='utf-8', newline='')
    try:
        k = killed(cmd, cwd)
    finally:
        path.write_text(original, encoding='utf-8', newline='')
    tues += k
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
if not dry:
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

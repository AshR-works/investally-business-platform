"""Mutants du lot R1d (éditions comptables : balance, grand livre, journal, export CSV).

E* : domaine (Jest). S* : requêtes et service (intégration sur base jetable). A* : droits et écran.
Usage : `python scripts/mutants/fin-r1d-editions.py [E1 S1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
MOD = FIN / 'src' / 'modules' / 'editions'
DOM = MOD / 'domain' / 'editions.ts'
SRV = MOD / 'application' / 'editions.service.ts'
REP = MOD / 'infrastructure' / 'prisma-editions.repository.ts'
CTL = MOD / 'presentation' / 'editions.controller.ts'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
NOYAU = REPO / 'packages' / 'noyau' / 'src' / 'csv.ts'
WEB = REPO / 'apps' / 'finance-web'
PAGE = WEB / 'app' / '(app)' / 'editions' / 'page.tsx'
LIB = WEB / 'lib' / 'editions.ts'
JEST = ('npx jest src/modules/editions', FIN)
INTEG = ('pnpm build:packages >NUL 2>&1 & node apps/finance-api/scripts/test-db.mjs --tests=editions.integration', REPO)
ACCES = ('npx jest src/roles.spec.ts', REPO / 'packages' / 'acces')
VITEST = ('npx vitest run', WEB)

M = [
 ('E1 solde des deux côtés', DOM, "return { debiteur: net > 0 ? net : 0, crediteur: net < 0 ? -net : 0 };", "return { debiteur: Math.max(m.debit, 0), crediteur: Math.max(m.credit, 0) };", JEST),
 ('E2 équilibre non vérifié', DOM, "equilibree: anterieur.debit === anterieur.credit && periode.debit === periode.credit && soldesDebiteurs === soldesCrediteurs,", "equilibree: true,", JEST),
 ('E3 report oublié dans le solde progressif', DOM, "let courant = report.debit - report.credit;", "let courant = 0;", JEST),
 ('E4 période hors exercice acceptée', DOM, "if (du < exercice.debut || au > exercice.fin) erreurs.push", "if (false) erreurs.push", JEST),
 ('S1 brouillons dans les éditions', REP, "AND p.statut = 'VALIDEE' AND p.date_piece <= $3::date`;", "AND p.date_piece <= $3::date`;", INTEG),
 ('S2 antérieur compté dans la période', REP, "coalesce(sum(l.debit)  FILTER (WHERE p.date_piece >= $4::date), 0)::text AS pd", "coalesce(sum(l.debit), 0)::text AS pd", INTEG),
 ('S3 exercice d’un autre dossier', REP, "where: { id: exerciceId, dossierId }", "where: { id: exerciceId }", INTEG),
 ('S4 export sans audit', SRV, "      action: AuditAction.Export,", "      action: AuditAction.View,", INTEG),
 ('S5 export au droit de lecture', CTL, "  @Protected('finance.report.export')", "  @Protected('finance.report.read')", INTEG),
 ('S6 formules non neutralisées', NOYAU, "return FORMULA_START.test(text) ? `'${text}` : text;", "return text;", INTEG),
 ('A1 export donné à l’agent de saisie', ROLES, "  [RoleCode.FinClerk]: [\n", "  [RoleCode.FinClerk]: [\n    g('finance.report.export', All),\n", ACCES),
 ('A2 écran : export pour tous', PAGE, "const peutExporter = can(profile, DROIT_EXPORTER);", "const peutExporter = true;", VITEST),
 ('A3 écran : filtre d’une autre édition envoyé', LIB, "if (nom === 'balance' && f.classe) q.set('classe', f.classe);", "if (f.classe) q.set('classe', f.classe);", VITEST),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=1500, shell=True)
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
    # Le paquet commun compilé ne doit pas garder un mutant (S6) : recompilation sur le code restauré.
    subprocess.run('pnpm build:packages', cwd=str(REPO), shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

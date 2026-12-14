"""Mutants du lot R1b-1 (plan de comptes provisoire, D109).

P* : lecture du CSV (domaine). D* : différence avec le plan du dossier (domaine). C* : commande d'import. A* : droit de consultation
(catalogue des rôles, menu web). Usage : `python scripts/mutants/fin-r1b1-plan-provisoire.py [P1 D1 …]`, `DRY=1 python …` (motifs uniques).
La garde de la route (`@Protected('finance.accounts.read')`) est couverte par le test d'intégration (403 sans rôle Finance), hors de ce script.
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
CSV = FIN / 'src' / 'modules' / 'plan-comptable' / 'domain' / 'plan-csv.ts'
DIF = FIN / 'src' / 'modules' / 'plan-comptable' / 'domain' / 'difference-plan.ts'
CLI = FIN / 'src' / 'cli' / 'plan-comptable.logic.ts'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
NAV = REPO / 'apps' / 'finance-web' / 'lib' / 'nav.ts'
JEST = ('npx jest src/modules/plan-comptable src/cli/plan-comptable', FIN)
ACCES = ('npx jest src/roles.spec.ts', REPO / 'packages' / 'acces')
WEB = ('npx vitest run', REPO / 'apps' / 'finance-web')

M = [
 ('P1 longueur des numéros ignorée', CSV, 'else if (numero.length !== longueurComptes) erreurs', 'else if (false) erreurs', JEST),
 ('P2 doublons acceptés', CSV, 'const deja = vus.get(numero);', 'const deja = undefined as number | undefined;', JEST),
 ('P3 import partiel', CSV, 'return { comptes: erreurs.length ? [] : comptes, erreurs };', 'return { comptes, erreurs };', JEST),
 ('P4 libellé trop long accepté', CSV, 'else if (libelle.length > LIBELLE_MAX) erreurs', 'else if (false) erreurs', JEST),
 ('P5 plafond de comptes retiré', CSV, 'if (comptes.length > COMPTES_MAX) erreurs', 'if (false) erreurs', JEST),
 ('D1 compte mouvementé modifiable', DIF, 'if (existant.mouvemente && existant.collectif !== ligne.collectif) {', 'if (false) {', JEST),
 ('D2 absents non signalés', DIF, '.filter((c) => !dansFichier.has(c.numero))', '.filter(() => false)', JEST),
 ('C1 import sans --provisoire', CLI, 'if (!provisoire) {', 'if (false) {', JEST),
 ('A1 droit retiré au lecteur', ROLES, "[RoleCode.FinViewer]: [g('finance.workspace.read', All), g('finance.accounts.read', All),", "[RoleCode.FinViewer]: [g('finance.workspace.read', All),", ACCES),
 ('A2 menu sans droit propre', NAV, "icon: 'doc', permission: 'finance.accounts.read'", "icon: 'doc', permission: 'finance.workspace.read'", WEB),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=600, shell=True)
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

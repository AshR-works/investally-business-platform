"""Mutants du lot R1b-2 (dossier et exercices).

E* : règle d'ouverture (domaine, tests Jest). S* : service et route (test d'intégration sur base jetable, plus lent). A* : droits
(catalogue des rôles, menu, écran). Usage : `python scripts/mutants/fin-r1b2-exercices.py [E1 S1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
DOM = FIN / 'src' / 'modules' / 'exercices' / 'domain' / 'exercice.ts'
SRV = FIN / 'src' / 'modules' / 'exercices' / 'application' / 'exercices.service.ts'
CTL = FIN / 'src' / 'modules' / 'exercices' / 'presentation' / 'exercices.controller.ts'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
NAV = REPO / 'apps' / 'finance-web' / 'lib' / 'nav.ts'
PAGE = REPO / 'apps' / 'finance-web' / 'app' / '(app)' / 'exercices' / 'page.tsx'
JEST = ('npx jest src/modules/exercices', FIN)
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=exercices.integration', REPO)
ACCES = ('npx jest src/roles.spec.ts', REPO / 'packages' / 'acces')
WEB = ('npx vitest run', REPO / 'apps' / 'finance-web')

M = [
 ('E1 trois exercices ouverts', DOM, "if (exercices.filter((e) => e.statut === 'OUVERT').length >= OUVERTS_MAX) {", 'if (false) {', JEST),
 ('E2 début libre pour le suivant', DOM, 'if (impose !== null && demande.debut !== undefined && demande.debut !== impose) {', 'if (false) {', JEST),
 ('E3 fin avant le début', DOM, 'if (demande.fin <= debut) return', 'if (false) return', JEST),
 ('E4 premier exercice sans début', DOM, 'if (impose === null && demande.debut === undefined) return', 'if (false) return', JEST),
 ('E5 date hors calendrier', DOM, ' && d.toISOString().slice(0, 10) === texte', '', JEST),
 ('E6 chevauchement d’un jour', DOM, 'return ajouterJours(derniereFin, 1);', 'return ajouterJours(derniereFin, 0);', JEST),
 ('S1 ouverture sans audit', SRV, '      await this.audit.record({', '      void ({', INTEG),
 ('S2 ouverture au droit de lecture', CTL, "@Protected('finance.fiscalyear.open')", "@Protected('finance.fiscalyear.read')", INTEG),
 ('A1 droit d’ouvrir au manager retiré', ROLES, "    g('finance.fiscalyear.open', All),\n", '', ACCES),
 ('A2 menu sans droit propre', NAV, "icon: 'cal', permission: 'finance.fiscalyear.read'", "icon: 'cal', permission: 'finance.workspace.read'", WEB),
 ('A3 bouton d’ouverture pour tous', PAGE, 'const peutOuvrir = can(profile, DROIT_OUVRIR);', 'const peutOuvrir = !!profile;', WEB),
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

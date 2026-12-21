"""Mutants du lot R1h, tableau de bord (D134).

A* : API (domaine, service, route). W* : écran.
Usage : `python scripts/mutants/fin-r1h-tableau-de-bord.py [A1 W1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
ED = API / 'src' / 'modules' / 'editions'
DOM = ED / 'domain' / 'tableau-de-bord.ts'
SVC = ED / 'application' / 'editions.service.ts'
CTRL = ED / 'presentation' / 'editions.controller.ts'
LIB = WEB / 'lib' / 'tableau-de-bord.ts'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=editions', REPO)
UNIT = ('npx jest src/modules/editions', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('A1 TVA cumulée au lieu du mois', DOM, "reduce((s, c) => s + net(c.periode), 0);\n  const deductible", "reduce((s, c) => s + net(cumul(c)), 0);\n  const deductible", UNIT),
 ('A2 banque créditrice signalée comme une caisse', DOM, "c.numero.startsWith(RACINES_TABLEAU.caisse) && c.solde < 0", "c.solde < 0", UNIT),
 ('A3 compte d’attente soldé signalé', DOM, ".filter((c) => c.solde !== 0)\n      .map((compte) => ({ genre: 'attente-non-soldee'", ".map((compte) => ({ genre: 'attente-non-soldee'", UNIT),
 ('A4 produits de signe inversé', DOM, "tri.filter(commencePar(RACINES_TABLEAU.produits)), -1)", "tri.filter(commencePar(RACINES_TABLEAU.produits)), 1)", UNIT),
 ('A5 date hors exercice acceptée', SVC, "    const erreurs = controlerPeriode(exercice, du, au);\n    if (erreurs.length) throw new DomainError('VALIDATION', erreurs.join(' '));\n    const periode", "    const periode", INTEG),
 ('A6 exercice d’un autre dossier accepté', SVC, "    const exercice = await this.repo.exercice(dossierId, exerciceId);\n    if (!exercice) throw new DomainError('NOT_FOUND', 'Exercice introuvable');\n    const du", "    const exercice = (await this.repo.exercice(dossierId, exerciceId)) ?? { id: exerciceId, debut: '2026-01-01', fin: '2026-12-31' };\n    const du", INTEG),
 ('A7 tableau de bord sans contrôle de droit', CTRL, "  @Get('tableau-de-bord')\n  @Protected('finance.report.read')\n", "  @Get('tableau-de-bord')\n", INTEG),
 ('W1 crédit de TVA annoncé à payer', LIB, "if (solde < 0) return `Crédit de TVA de ${format(-solde)}`;", "if (solde < 0) return `${format(-solde)} à payer`;", VITEST),
]


def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=1200, shell=True)
    assert ('Tests:' in proc.stdout or 'Tests ' in proc.stdout or 'Test Files' in proc.stdout), 'exécution non concluante : ' + proc.stdout[-600:]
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

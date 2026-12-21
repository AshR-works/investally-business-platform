"""Mutants du lot R1g, compléments d'éditions (D133).

A* : API (domaine, service, base). W* : écran.
Usage : `python scripts/mutants/fin-r1g-editions.py [A1 W1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
ED = API / 'src' / 'modules' / 'editions'
DOM = ED / 'domain' / 'editions.ts'
SVC = ED / 'application' / 'editions.service.ts'
DEPOT = ED / 'infrastructure' / 'prisma-editions.repository.ts'
TAB = ED / 'application' / 'tableaux.ts'
LIB = WEB / 'lib' / 'editions.ts'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=editions', REPO)
UNIT = ('npx jest src/modules/editions', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('A1 sous-total compensé', DOM, "  soldeCrediteur: lignes.reduce((t, l) => t + l.soldeCrediteur, 0),\n});", "  soldeCrediteur: 0,\n});", UNIT),
 ('A2 comptes sans mouvement toujours montrés', DOM, "options.sansMouvement || c.anterieur", "true || c.anterieur", UNIT),
 ('A3 comptes fermés montrés', DEPOT, "where: { dossierId, actif: true, ", "where: { dossierId, ", INTEG),
 ('A4 racine et plage acceptées ensemble', SVC, "if (f.racine && (f.compteDe || f.compteA))", "if (false)", INTEG),
 ('A5 niveau absent de l’audit', SVC, "niveau: f.niveau && f.niveau !== 'comptes' ? f.niveau : undefined,", "niveau: undefined,", INTEG),
 ('A6 regroupement à deux chiffres quelle que soit la longueur', DOM, "lignes: parRacine(b.lignes, longueur).map(", "lignes: parRacine(b.lignes, 2).map(", UNIT),
 ('A7 sous-total compté dans le report de page', TAB, "          l.genre !== 'sous-total',\n", "          true,\n", UNIT),
 ('W1 racine non envoyée', LIB, "  if (nom === 'grand-livre' && f.racine) q.set('racine', f.racine);\n", "", VITEST),
 ('W2 plage envoyée avec la racine', LIB, "if (nom === 'grand-livre' && !f.racine && f.compteDe)", "if (nom === 'grand-livre' && f.compteDe)", VITEST),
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

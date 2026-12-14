"""Mutants de la correction de la pile locale des plateformes (compilation périmée, rôles de démonstration manquants).

E* : empreinte du code (scripts/lib/empreinte-sources.mjs, tests node). R* : rôles manquants des comptes de démonstration
(apps/comptes-api/src/cli/demo-users.logic.ts, tests Jest). Usage : `python scripts/mutants/pile-locale-a-jour.py [E1 R1 …]`,
`DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
EMP = REPO / 'scripts' / 'lib' / 'empreinte-sources.mjs'
LOG = REPO / 'apps' / 'comptes-api' / 'src' / 'cli' / 'demo-users.logic.ts'
NODE = ('node --test scripts/lib/empreinte-sources.test.mjs', REPO)
JEST = ('npx jest src/cli/demo-users.logic.spec.ts', REPO / 'apps' / 'comptes-api')

M = [
 ('E1 contenu ignoré', EMP, '    hash.update(readFileSync(join(racine, fichier)));\n', '', NODE),
 ('E2 dist compté', EMP, "'node_modules', 'dist', ", "'node_modules', ", NODE),
 ('E3 construction Next.js comptée', EMP, " || name.startsWith('.next')", '', NODE),
 ('R1 rôles supplémentaires oubliés', LOG, '[demo.role, ...(demo.extraRoles ?? [])].filter(', '[demo.role].filter(', JEST),
 ('R2 rôles existants non filtrés', LOG, '.filter((role) => !actuels.includes(role))', '', JEST),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=600, shell=True)
    assert ('# pass' in proc.stdout or 'Tests:' in proc.stdout), 'exécution non concluante : ' + proc.stdout[-600:]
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

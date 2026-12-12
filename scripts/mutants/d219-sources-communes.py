"""Mutants de la correction D219 (styles et en-têtes de sécurité communs dans @investally/ui).

Chaque mutant affaiblit UNE règle des en-têtes ou du branchement d'une application, puis rejoue les tests de l'application CRM
(`d219-sources-communes`) et de l'application concernée. Usage : `python scripts/mutants/d219-sources-communes.py` (tous),
`… H1 C2` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
SH = REPO / 'packages' / 'ui' / 'lib' / 'security-headers.ts'
CSS = REPO / 'packages' / 'ui' / 'styles' / 'ecrans-communs.css'
cfg = lambda app: REPO / 'apps' / app / 'next.config.ts'

M = [
 ('H1 cadre tiers autorisé', SH, '    "frame-ancestors \'none\'",\n', '', 'web'),
 ('H2 unsafe-eval en production', SH, '${isDev ? " \'unsafe-eval\'" : \'\'}', " 'unsafe-eval'", 'web'),
 ('H3 connexions sortantes', SH, "`connect-src 'self'${", "`connect-src *${", 'web'),
 ('H4 sans X-Frame-Options', SH, "    { key: 'X-Frame-Options', value: 'DENY' },\n", '', 'web'),
 ('C1 Finance sans en-têtes', cfg('finance-web'), 'headers: enTetes }', 'headers: [] }', 'finance-web'),
 ('C2 RH sur le port du CRM', cfg('hr-web'), 'devPort: 3002', 'devPort: 3000', 'hr-web'),
 ('S1 styles communs hors couche', CSS, '@layer legacy {', '@layer components {', 'web'),
]

def killed(app):
    out = ''
    for a in sorted({'web', app}):
        proc = subprocess.run(f'pnpm --filter ./apps/{a} test', cwd=str(REPO), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
        assert 'Tests' in proc.stdout, 'exécution non concluante : ' + proc.stdout[-600:]
        if proc.returncode != 0:
            return True
    return False

only = sys.argv[1:]
dry = os.environ.get('DRY') == '1'
tues = 0
retenus = [m for m in M if not only or m[0].split()[0] in only]
for name, path, pattern, replacement, app in retenus:
    original = path.read_text(encoding='utf-8')
    n = original.count(pattern)
    if dry:
        print(name, 'ok' if n == 1 else f'MOTIF TROUVÉ {n} FOIS')
        continue
    assert n == 1, f'{name} : motif trouvé {n} fois'
    path.write_text(original.replace(pattern, replacement), encoding='utf-8', newline='')
    try:
        k = killed(app)
    finally:
        path.write_text(original, encoding='utf-8', newline='')
    tues += k
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
if dry:
    print('tous les motifs sont uniques', sum(1 for m in retenus if m[1].read_text(encoding='utf-8').count(m[2]) != 1))
else:
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

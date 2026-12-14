"""Mutants de la correction D208 (zones défilantes atteignables au clavier, WCAG 2.1.1).

Chaque mutant retire l'accès clavier d'une zone corrigée, ou ajoute une zone défilante sans accès clavier, puis rejoue les tests de
l'application CRM (`d208-defilement-clavier`, qui lit aussi l'application RH). Usage : `python scripts/mutants/d208-defilement-clavier.py`
(tous), `… Z1 G1` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
web = lambda p: REPO / 'apps' / 'web' / p
TAB = ' tabIndex={0} role="region"'

M = [
 ('Z1 calendrier des absences', web('app/(app)/hr/leave/calendar/page.tsx'), '<div className="overflow-x-auto"' + TAB, '<div className="overflow-x-auto" role="region"'),
 ('Z2 matrice des droits', web('app/(app)/admin/rights/page.tsx'), '<div className="table-wrap"' + TAB, '<div className="table-wrap" role="region"'),
 ('Z3 présences du CRM', web('app/(app)/hr/presences/page.tsx'), '<div className="overflow-x-auto"' + TAB, '<div className="overflow-x-auto"'),
 ('Z4 présences de la RH', REPO / 'apps' / 'hr-web' / 'app' / '(app)' / 'presences' / 'page.tsx', '<div className="overflow-x-auto"' + TAB, '<div className="overflow-x-auto" tabIndex={-1} role="region"'),
 ('Z5 versions d’un document', web('components/documents/documents-panel.tsx'), '<div className="overflow-x-auto"' + TAB, '<div className="overflow-x-auto"'),
 ('Z6 rendez-vous d’une entreprise', web('components/appointments/appointments-panel.tsx'), 'aria-label={`Rendez-vous avec ${company.name}, défilement horizontal`}', ''),
 ('G1 nouvelle zone sans accès clavier', web('components/documents/documents-panel.tsx'), '    <Modal title={`Versions de « ${document.title} »`}',
  '    <div className="overflow-x-auto"><span /></div>,\n    <Modal title={`Versions de « ${document.title} »`}'),
]

def killed():
    proc = subprocess.run('pnpm --filter ./apps/web exec vitest run test/d208-defilement-clavier.test.ts', cwd=str(REPO), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=600, shell=True)
    assert 'Tests' in proc.stdout, 'exécution non concluante : ' + proc.stdout[-600:]
    return proc.returncode != 0

only = sys.argv[1:]
dry = os.environ.get('DRY') == '1'
tues = 0
retenus = [m for m in M if not only or m[0].split()[0] in only]
for name, path, pattern, replacement in retenus:
    original = path.read_text(encoding='utf-8')
    n = original.count(pattern)
    if dry:
        print(name, 'ok' if n == 1 else f'MOTIF TROUVÉ {n} FOIS')
        continue
    assert n == 1, f'{name} : motif trouvé {n} fois'
    path.write_text(original.replace(pattern, replacement), encoding='utf-8', newline='')
    try:
        k = killed()
    finally:
        path.write_text(original, encoding='utf-8', newline='')
    tues += k
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
if dry:
    print('motifs non uniques', sum(1 for m in retenus if m[1].read_text(encoding='utf-8').count(m[2]) != 1))
else:
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

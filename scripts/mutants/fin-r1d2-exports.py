"""Mutants du lot R1d-2 (exports PDF et Excel des éditions, D112).

M* : mise en page et générateurs (Jest). S* : service (intégration sur base jetable). W* : écran (Vitest).
Usage : `python scripts/mutants/fin-r1d2-exports.py [M1 S1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
MOD = FIN / 'src' / 'modules' / 'editions'
PAGE_PDF = MOD / 'infrastructure' / 'documents' / 'mise-en-page.ts'
GEN = MOD / 'infrastructure' / 'documents' / 'generateur-bureautique.ts'
SRV = MOD / 'application' / 'editions.service.ts'
WEB = REPO / 'apps' / 'finance-web'
LIB = WEB / 'lib' / 'editions.ts'
JEST = ('npx jest src/modules/editions', FIN)
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=editions.integration', REPO)
VITEST = ('npx vitest run', WEB)

M = [
 ('M1 pas de report de page', PAGE_PDF, "      if (avecReport) page.aReporter = instantane();", "", JEST),
 ('M2 report et totaux comptés dans le cumul', PAGE_PDF, "    if (ligne.cumulee) for (const i of cumulees)", "    for (const i of cumulees)", JEST),
 ('M3 total final seul sur sa page', PAGE_PDF, "const besoin = h + (rang === finale - 1 ? hauteurFinale : 0);", "const besoin = h;", JEST),
 ('M4 PDF non compressé', GEN, "constructor(private readonly compresser = true) {}", "constructor(private readonly compresser = false) {}", JEST),
 ('M5 texte écrit en formule dans Excel', GEN, "          cellule.value = String(v);", "          cellule.value = String(v).startsWith('=') ? { formula: String(v).slice(1), result: '' } : String(v);", JEST),
 ('M6 filtres absents de l’en-tête', GEN, "`montants en ${e.devise}`, ...e.precisions]", "`montants en ${e.devise}`]", JEST),
 ('S1 audit sans le format', SRV, "newValue: { edition, format: format.toUpperCase(),", "newValue: { edition, format: 'CSV',", INTEG),
 ('S2 PDF servi au lieu du classeur', SRV, ": format === 'pdf' ? await this.generateur.pdf(document) : await this.generateur.excel(document);", ": await this.generateur.pdf(document);", INTEG),
 ('W1 écran : pas de bouton PDF', LIB, "  { value: 'pdf', label: 'PDF', type: 'application/pdf' },\n", "", VITEST),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=1500, shell=True)
    assert ('Tests:' in proc.stdout or 'Tests ' in proc.stdout or 'Test suite failed' in proc.stdout), 'exécution non concluante : ' + proc.stdout[-600:]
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

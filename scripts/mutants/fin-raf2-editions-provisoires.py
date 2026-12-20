"""Mutants du lot RAF-2 (éditions provisoires avec les brouillons ; D128, points 6 et 7).

P* : brouillons dans les éditions (base, domaine, contrôleur). E* : exports marqués « Provisoire ». W* : écran.
Vérifiés par l'intégration (base jetable), les tests unitaires de l'API ou Vitest.
Usage : `python scripts/mutants/fin-raf2-editions-provisoires.py [P1 E1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
ED = API / 'src' / 'modules' / 'editions'
DEPOT = ED / 'infrastructure' / 'prisma-editions.repository.ts'
DOM = ED / 'domain' / 'editions.ts'
SVC = ED / 'application' / 'editions.service.ts'
CTRL = ED / 'presentation' / 'editions.controller.ts'
GEN = ED / 'infrastructure' / 'documents' / 'generateur-bureautique.ts'
WLIB = WEB / 'lib' / 'editions.ts'
PAGE = WEB / 'app' / '(app)' / 'editions' / 'page.tsx'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=editions', REPO)
UNIT = ('npx jest src/modules/editions', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('P1 brouillons jamais compris', DEPOT, """p.statut ${provisoire ? "IN ('VALIDEE', 'BROUILLON')" : "= 'VALIDEE'"}""", "p.statut = 'VALIDEE'", INTEG),
 ('P2 brouillons toujours compris', DEPOT, """p.statut ${provisoire ? "IN ('VALIDEE', 'BROUILLON')" : "= 'VALIDEE'"}""", "p.statut IN ('VALIDEE', 'BROUILLON')", INTEG),
 # Retirer le filtre du dossier dans le comptage serait un mutant équivalent : un exercice n'appartient qu'à un dossier (filtre gardé par prudence).
 ('P3 pièces validées comptées comme brouillons', DEPOT, "        statut: 'BROUILLON',\n        datePiece", "        datePiece", INTEG),
 ('P4 brouillons mêlés aux pièces validées du journal', DOM, "        a.journal.localeCompare(b.journal) ||\n        Number(!!a.brouillon) - Number(!!b.brouillon) ||\n        (a.brouillon", "        a.journal.localeCompare(b.journal) ||\n        (a.brouillon", UNIT),
 ('P5 « provisoire=false » lu comme provisoire', CTRL, "provisoire: q.provisoire === 'true',", "provisoire: !!q.provisoire,", INTEG),
 ('E1 fichier sans « provisoire » dans son nom', SVC, "`finance-${edition}${provisoire ? '-provisoire' : ''}-${f.du}-au-${f.au}.${format}`", "`finance-${edition}-${f.du}-au-${f.au}.${format}`", INTEG),
 ('E2 PDF sans la mention sur chaque page', GEN, "      if (entete.provisoire) doc.font", "      if (false) doc.font", UNIT),
 ('E3 classeur sans la mention', GEN, "      feuille.getCell('A4').value = MENTION_PROVISOIRE;", "      feuille.getCell('A4').value = '';", INTEG),
 ('E4 audit sans « provisoire »', SVC, "        ...(portee.provisoire ? { provisoire: true, brouillons: portee.brouillons } : {}),\n      },", "      },", INTEG),
 ('E5 titre sans « provisoire »', SVC, "titre: portee.provisoire ? `${TITRES[edition]} provisoire` : TITRES[edition],", "titre: TITRES[edition],", INTEG),
 ('W1 écran : la case n’atteint pas le serveur', WLIB, "  if (f.provisoire) q.set('provisoire', 'true');\n", "", VITEST),
 ('W2 écran : portée lue dans le formulaire', PAGE, "const provisoire = !!resultat?.donnees.provisoire;", "const provisoire = !!filtre.provisoire;", VITEST),
 ('W3 écran : case cochée par défaut', PAGE, "useState<FiltreEdition>({ exercice: '', du: '', au: '' })", "useState<FiltreEdition>({ exercice: '', du: '', au: '', provisoire: true })", VITEST),
 ('W4 écran : fichier enregistré sans « provisoire »', WLIB, "`finance-${nom}${f.provisoire ? '-provisoire' : ''}-${f.du}-au-${f.au}.${format}`", "`finance-${nom}-${f.du}-au-${f.au}.${format}`", VITEST),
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

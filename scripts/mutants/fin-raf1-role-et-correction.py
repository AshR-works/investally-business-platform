"""Mutants du lot RAF-1 (rôle du RAF et « Corriger la pièce » ; D128).

R* : droits du RAF. C* : correction d'une pièce validée. D* : pas de doublon et libellés. W* : écran.
Vérifiés par l'intégration (base jetable) ou par Vitest. Le catalogue des droits est recompilé avant chaque intégration, puis une
dernière fois à la fin. Usage : `python scripts/mutants/fin-raf1-role-et-correction.py [R1 C1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
SVC = API / 'src' / 'modules' / 'ecritures' / 'application' / 'ecritures.service.ts'
CTRL = API / 'src' / 'modules' / 'ecritures' / 'presentation' / 'ecritures.controller.ts'
WLIB = WEB / 'lib' / 'ecritures.ts'
PAGE = WEB / 'app' / '(app)' / 'ecritures' / 'page.tsx'
DOM = API / 'src' / 'modules' / 'ecritures' / 'domain' / 'piece.ts'
DEPOT_E = API / 'src' / 'modules' / 'ecritures' / 'infrastructure' / 'prisma-ecritures.repository.ts'
SQL = API / 'prisma' / 'migrations' / '20261223000000_raf1_correction' / 'migration.sql'
BUILD = 'pnpm --filter @investally/acces build'
INTEG = (BUILD + ' && node apps/finance-api/scripts/test-db.mjs --tests="ecritures|plan-comptable"', REPO)
VITEST = ('npx vitest run', WEB)
DROITS = "    g('finance.entry.create', All),\n    g('finance.accounts.create', All),"
CORRIGER = "corriger: !brouillon && droits.saisir && piece.contrepassation === null,"

M = [
 ('R1 RAF sans la saisie', ROLES, DROITS, "    g('finance.accounts.create', All),", INTEG),
 ('R2 RAF sans la création de comptes', ROLES, DROITS, "    g('finance.entry.create', All),", INTEG),
 ('C1 pièce corrigée aux lignes inversées', SVC, "          debit: l.debit,\n          credit: l.credit,\n          taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,\n        })),\n      });", "          debit: l.credit,\n          credit: l.debit,\n          taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,\n        })),\n      });", INTEG),
 ('C2 justificatif d’origine perdu', SVC, "referenceJustificatif: origine.referenceJustificatif ?? origine.numero,", "referenceJustificatif: origine.numero,", INTEG),
 ('C3 correction d’un brouillon ou d’une pièce déjà contrepassée', SVC, "const origine = await this.contrepassable(dossierId, pieceId);\n      const inverse", "const origine = await this.piece(dossierId, pieceId);\n      const inverse", INTEG),
 ('C4 audit sans la pièce corrigée', SVC, "pieceCorrigeeId: origine.id, ", "", INTEG),
 ('C5 correction ouverte aux lecteurs', CTRL, "  @Post('pieces/:pieceId/correction')\n  @Protected('finance.entry.create')", "  @Post('pieces/:pieceId/correction')\n  @Protected('finance.entry.read')", INTEG),
 ('D1 API : pièce corrigée validée avant sa contrepassation', DOM, "  if (piece.pieceCorrigee && !piece.pieceCorrigee.contrepassationValidee)\n", "  if (false)\n", INTEG),
 ('D2 base : pièce corrigée validée avant sa contrepassation (C2)', SQL, "SELECT 1 FROM comptabilite.piece WHERE piece_contrepassee_id = NEW.piece_corrigee_id AND statut = 'VALIDEE') THEN", "SELECT 1) THEN", INTEG),
 ('D3 API : contrepassation supprimée avant la pièce corrigée', DOM, "  return piece.correctionEnAttente\n    ?", "  return false\n    ?", INTEG),
 ('D4 base : contrepassation supprimée avant la pièce corrigée (C3)', SQL, "    IF OLD.piece_contrepassee_id IS NOT NULL AND EXISTS (", "    IF false AND EXISTS (", INTEG),
 ('D5 base : correction sans contrepassation (C1)', SQL, "    IF NOT EXISTS (SELECT 1 FROM comptabilite.piece WHERE piece_contrepassee_id = NEW.piece_corrigee_id) THEN", "    IF false THEN", INTEG),
 ('D6 liste : « Contrepassée » dès le brouillon', DEPOT_E, "contrepassee: p.contrepassations.some((c) => c.statut === 'VALIDEE'),", "contrepassee: p.contrepassations.length > 0,", INTEG),
 ('W4 écran : validation proposée avant la contrepassation', WLIB, "piece.anomalies.length === 0 && !attendContrepassation,", "piece.anomalies.length === 0,", VITEST),
 ('W1 bouton malgré une contrepassation en cours', WLIB, CORRIGER, "corriger: !brouillon && droits.saisir,", VITEST),
 ('W2 bouton sans le droit de saisir', WLIB, CORRIGER, "corriger: !brouillon && piece.contrepassation === null,", VITEST),
 ('W3 écran : la contrepassation ouverte au lieu de la pièce corrigée', PAGE, "setEdition({ piece: correction })", "setEdition({ piece: contrepassation })", VITEST),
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
    subprocess.run(BUILD, cwd=str(REPO), shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)  # catalogue des droits restauré
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

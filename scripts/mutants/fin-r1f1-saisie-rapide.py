"""Mutants du lot R1f-1 (saisie rapide, D114, défauts D123).

C* : analyseur des calculs dans les montants. R* : recherche de compte. W* : solde, duplication, TTC, libellé reporté. A* : droits et
clavier à l'écran. Tout est vérifié par Vitest (apps/finance-web). Usage : `python scripts/mutants/fin-r1f1-saisie-rapide.py [C1 R1 …]`,
`DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
WEB = REPO / 'apps' / 'finance-web'
CALC = WEB / 'lib' / 'montant-saisi.ts'
RAPIDE = WEB / 'lib' / 'saisie-rapide.ts'
LIB = WEB / 'lib' / 'ecritures.ts'
COQUE = WEB / 'components' / 'finance-shell.tsx'
PAGE = WEB / 'app' / '(app)' / 'ecritures' / 'page.tsx'
VITEST = ('npx vitest run', WEB)

M = [
 ('C1 arrondi tronqué', CALC, 'const arrondi = (2n * valeur.n + valeur.d) / (2n * valeur.d);', 'const arrondi = valeur.n / valeur.d;', VITEST),
 ('C2 montant négatif accepté', CALC, 'if (valeur.n < 0n) return', 'if (false) return', VITEST),
 ('C3 division par zéro non contrôlée', CALC, "if (droite.n === 0n) throw new ErreurCalcul('Division par zéro.');", '', VITEST),
 ('C4 pourcentage ignoré', CALC, 'valeur = fois(valeur, fraction(1n, 100n));', 'valeur = fois(valeur, fraction(1n));', VITEST),
 ('C5 « m » lu comme millier', CALC, 'valeur = fois(valeur, fraction(1_000_000n));', 'valeur = fois(valeur, fraction(1_000n));', VITEST),
 ('C6 longueur illimitée', CALC, 'if (source.length > LONGUEUR_MAX_CALCUL) return', 'if (false) return', VITEST),
 ('C7 imbrication illimitée', CALC, 'if (++profondeur > 10) throw', 'if (++profondeur > 1000) throw', VITEST),
 ('R1 numéro cherché partout', RAPIDE, 'tries.filter((c) => c.numero.startsWith(q))', 'tries.filter((c) => c.numero.includes(q))', VITEST),
 ('R2 un seul mot suffit', RAPIDE, 'mots.every((m) =>', 'mots.some((m) =>', VITEST),
 ('R3 première proposition retenue', RAPIDE, 'return proposes.length === 1 ? proposes[0] : null;', 'return proposes[0] ?? null;', VITEST),
 ('W1 solde du mauvais côté', RAPIDE, "const manque = cote === 'debit' ? b.credit - b.debit : b.debit - b.credit;", "const manque = cote === 'debit' ? b.debit - b.credit : b.credit - b.debit;", VITEST),
 ('W2 contrepassation duplicable', RAPIDE, '!!piece && peutSaisir && !piece.pieceContrepassee', '!!piece && peutSaisir', VITEST),
 ('W3 TTC divisé par le taux seul', RAPIDE, 'const diviseur = d + BigInt(t);', 'const diviseur = d;', VITEST),
 ('W4 libellé non reporté', LIB, 'libelle: l.libelle.trim() || s.libelle.trim(),', "libelle: l.libelle.trim() || null,", VITEST),
 ('A1 F2 pour qui ne peut pas saisir', COQUE, 'if (!peutSaisir) return;', 'if (false) return;', VITEST),
 ('A2 calcul non lu avant l’envoi', PAGE, '// un calcul encore affiché', '// calcul', VITEST),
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

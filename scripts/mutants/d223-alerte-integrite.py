"""Mutants de la correction D223 (alerte d'intégrité, option B, D104) : règle d'alerte (domaine), route de lecture, bandeau.

Chaque mutant affaiblit UNE règle, puis la suite `controle-integrite` (base jetable neuve) et les tests unitaires `alerte-integrite`
de l'API Finance sont rejoués. Les mutants du bandeau (W*) rejouent les tests de l'application Finance.
Usage : `python scripts/mutants/d223-alerte-integrite.py` (tous), `… A1 W2` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
DOM = FIN / 'src' / 'modules' / 'integrite' / 'domain' / 'alerte-integrite.ts'
CTL = FIN / 'src' / 'modules' / 'integrite' / 'presentation' / 'controles-chaine.controller.ts'
REP = FIN / 'src' / 'modules' / 'integrite' / 'infrastructure' / 'prisma-controles-chaine.repository.ts'
LIB = WEB / 'lib' / 'integrite.ts'

M = [
 ('A1 défaut ignoré', DOM, "if (d?.resultat === 'DEFAUT') {", "if (d?.resultat === 'AUTRE') {"),
 ('A2 retard ignoré', DOM, "} else if ((d ? d.lanceLe.getTime() : etat.creeLe.getTime()) < limite) {", "} else if (false) {"),
 ('A3 délai compté depuis la création', DOM, "(d ? d.lanceLe.getTime() : etat.creeLe.getTime()) < limite", "etat.creeLe.getTime() < limite"),
 ('A4 limite incluse', DOM, "etat.creeLe.getTime()) < limite", "etat.creeLe.getTime()) <= limite"),
 ('A5 délai de 480 h', DOM, "export const DELAI_SANS_CONTROLE_H = 48;", "export const DELAI_SANS_CONTROLE_H = 480;"),
 ('A6 premier contrôle au lieu du dernier', REP, "ORDER BY dossier_id, lance_le DESC, id DESC", "ORDER BY dossier_id, lance_le ASC, id ASC"),
 ('A7 alertes ouvertes à l espace', CTL, "  @Get('alertes')\n  @Protected('finance.integrity.read')", "  @Get('alertes')\n  @Protected('finance.workspace.read')"),
 ('W1 bandeau pour tous', LIB, "export const DROIT_ALERTES = 'finance.integrity.read';", "export const DROIT_ALERTES = 'finance.workspace.read';"),
 ('W2 retard présenté comme défaut', LIB, "  if (defauts > 0) return", "  if (defauts >= 0) return"),
 ('W3 consigne de défaut perdue', LIB, "return alertes.some((a) => a.raison === 'DEFAUT')", "return alertes.every((a) => a.raison === 'DEFAUT')"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]


def read(path):
    raw = open(path, 'rb').read()
    return raw, raw.decode('utf8')


if os.environ.get('DRY'):
    bad = 0
    for name, path, a, b in M:
        n = read(path)[1].replace('\r\n', '\n').count(a)
        bad += n != 1
        print(name, 'ok' if n == 1 else f'MOTIF {n}')
    print('MOTIFS INVALIDES' if bad else 'tous les motifs sont uniques', bad)
    sys.exit(0)


def killed(name):
    """Vrai si au moins un test échoue. Un fichier muté qui ne compile plus n'est pas un mutant valable : on s'arrête."""
    if name.startswith('W'):
        proc = subprocess.run('pnpm --filter @investally/finance-web test', cwd=str(REPO), stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=600, shell=True)
        assert 'Tests' in proc.stdout, 'exécution non concluante : ' + proc.stdout[-600:]
        return proc.returncode != 0
    proc = subprocess.run('node scripts/test-db.mjs --tests=controle-integrite && node node_modules/jest/bin/jest.js alerte-integrite', cwd=str(FIN), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
    out = proc.stdout
    assert 'Tests:' in out, 'exécution non concluante (fichier muté invalide ?) : ' + out[-600:]
    return proc.returncode != 0 or any(l.startswith('Tests:') and ' failed' in l for l in out.splitlines())


res = []
for name, path, a, b in M:
    raw, s = read(path)
    crlf = '\r\n' in s
    text = s.replace('\r\n', '\n')
    if text.count(a) != 1:
        print(name, 'MOTIF', text.count(a), flush=True)
        res.append((name, None))
        continue
    mutated = text.replace(a, b)
    open(path, 'wb').write((mutated.replace('\n', '\r\n') if crlf else mutated).encode('utf8'))
    try:
        k = killed(name)
    finally:
        open(path, 'wb').write(raw)
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
    res.append((name, k))
survivors = [n for n, k in res if k is not True]
print(f'\n{len(res) - len(survivors)} / {len(res)} tués')
for n in survivors:
    print('  survivant :', n)

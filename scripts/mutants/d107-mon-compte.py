"""Mutants de « Mon compte » des plateformes séparées (D107, MC-1 à MC-3).

Chaque mutant affaiblit UNE règle de l'écran commun, de sa logique ou de son montage, puis rejoue les tests de l'application RH
(`mon-compte`, qui lit aussi l'Administration et la Finance) et de l'application touchée. Usage :
`python scripts/mutants/d107-mon-compte.py` (tous), `… S1 L2` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
ECRAN = REPO / 'packages' / 'ui' / 'screens' / 'account-screen.tsx'
LIB = REPO / 'packages' / 'ui' / 'lib' / 'mon-compte.ts'
PLAT = REPO / 'packages' / 'ui' / 'lib' / 'plateformes.ts'
shell = lambda app, name: REPO / 'apps' / app / 'components' / f'{name}.tsx'

M = [
 ('S1 sessions de la seule plateforme courante', ECRAN, "setSessions(ordonnerSessions(await api<MaSession[]>('/auth/sessions')));",
  "setSessions(ordonnerSessions((await api<MaSession[]>('/auth/sessions')).filter((s) => s.plateforme === 'RH')));", 'hr-web'),
 ('S2 colonne Plateforme retirée', ECRAN, "    { id: 'plateforme', weight: 2.2, header: 'Plateforme', cell: (s) => plateformeLabel(s.plateforme) },\n", '', 'hr-web'),
 ('S3 avertissement du mot de passe retiré', ECRAN, '      <p className="hint">{AVERTISSEMENT_MOT_DE_PASSE}</p>\n', '', 'hr-web'),
 ('S4 codes remplacés sans confirmation', ECRAN, 'onClick={() => setConfirming(true)}', 'onClick={() => void regenerate()}', 'hr-web'),
 ('S5 tout déconnecter sans confirmation', ECRAN, "onClick={() => setPending({ kind: 'others', count: others.length })}",
  "onClick={() => void api('/auth/sessions/revoke-others', { method: 'POST' })}", 'hr-web'),
 ('L1 session courante noyée dans la liste', LIB, 'Number(b.current) - Number(a.current) || ', '', 'hr-web'),
 ('L2 message de révocation faux', LIB, "revoked === 1 ? '1 autre session révoquée.'", "revoked === 1 ? '1 autres sessions révoquées.'", 'hr-web'),
 ('L3 avertissement sans les autres plateformes', LIB, 'ferme toutes vos autres sessions, sur toutes les plateformes', 'ferme vos autres sessions', 'hr-web'),
 ('P1 libellé de plateforme faux', PLAT, "{ code: 'FINANCE', label: 'Finance' }", "{ code: 'FINANCE', label: 'FINANCE' }", 'hr-web'),
 ('M1 Finance sans lien Mon compte', shell('finance-web', 'finance-shell'),
  '          <NavLink href={ACCOUNT_PATH} icon="user" label="Mon compte" current={pathname === ACCOUNT_PATH} />\n', '', 'finance-web'),
 ('M2 Administration sans page Mon compte', REPO / 'apps' / 'admin-web' / 'app' / '(app)' / 'compte' / 'page.tsx', '  return <AccountScreen />;', '  return null;', 'admin-web'),
]

def killed(app):
    for a in sorted({'hr-web', app}):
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
    print('motifs non uniques', sum(1 for m in retenus if m[1].read_text(encoding='utf-8').count(m[2]) != 1))
else:
    print(f'\n{tues} / {len(retenus)} tués')
    sys.exit(0 if tues == len(retenus) else 1)

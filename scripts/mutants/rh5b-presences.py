from pathlib import Path
import os, subprocess, sys
# Mutants du lot RH-5b (présences dans l'application RH, D84) : chaque faute ouvre ou ferme une saisie, ou retire l'écran ; un test Vitest doit échouer.
#   py -3.12 -I scripts/mutants/rh5b-presences.py          tous les mutants
#   py -3.12 -I scripts/mutants/rh5b-presences.py W1 N1    quelques-uns
#   DRY=1 py -3.12 -I scripts/mutants/rh5b-presences.py    vérifie seulement que chaque motif est unique
# Le serveur reste juge (mutants de RH-5a) : ceux-ci protègent ce que l'écran propose.
REPO = Path(__file__).resolve().parents[2]
web = REPO / 'apps' / 'hr-web'
lib = str(web / 'lib' / 'presences.ts')
nav = str(web / 'lib' / 'nav.ts')
M = [
 ('W1 le manager ne peut plus saisir pour son équipe', lib, "if (!mine && !board.canDeclareForAll && !board.canDeclareForTeam) return false;", "if (!mine && !board.canDeclareForAll) return false;"),
 ('W2 tout le monde saisit pour les autres', lib, "if (!mine && !board.canDeclareForAll && !board.canDeclareForTeam) return false;", "if (!mine && false) return false;"),
 ('W3 le manager reçoit la fenêtre de la RH', lib, "return inWindow(day, today, board.canDeclareForAll);", "return inWindow(day, today, board.canDeclareForAll || board.canDeclareForTeam);"),
 ('W4 saisie possible un jour d’absence validée', lib, "  if (row.leaveDays.includes(day)) return false;\n  return inWindow", "  return inWindow"),
 ('W5 la fenêtre de l’employé s’allonge', lib, "export const SELF_WINDOW = { past: 7, future: 30 } as const;", "export const SELF_WINDOW = { past: 8, future: 31 } as const;"),
 ('N1 l’écran des présences disparaît du menu', nav, "  { id: 'presences', label: 'Présences', href: '/presences', icon: 'grid', permission: 'hr.presence.read', allScope: false },\n", ""),
 ('N2 le menu montre les présences sans le droit', nav, "permission: 'hr.presence.read', allScope: false }", "permission: 'hr.directory.read', allScope: false }"),
]
only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]

bad = 0
for name, path, a, b in M:
    raw = open(path, 'rb').read()
    text = raw.decode('utf8').replace('\r\n', '\n')
    if text.count(a) != 1:
        print(name, 'MOTIF', text.count(a)); bad += 1
if os.environ.get('DRY') or bad:
    print('MOTIFS INVALIDES' if bad else 'tous les motifs sont uniques', bad)
    sys.exit(1 if bad else 0)

survivors = []
pnpm = 'pnpm.cmd' if os.name == 'nt' else 'pnpm'
for name, path, a, b in M:
    raw = open(path, 'rb').read()
    try:
        open(path, 'wb').write(raw.decode('utf8').replace('\r\n', '\n').replace(a, b).encode('utf8'))
        r = subprocess.run([pnpm, 'exec', 'vitest', 'run'], cwd=str(web), capture_output=True, encoding='utf-8', errors='replace')
        killed = r.returncode != 0
        print(name, ':', 'TUÉ' if killed else 'SURVIVANT')
        if not killed:
            survivors.append(name)
    finally:
        open(path, 'wb').write(raw)
print(f'{len(M) - len(survivors)} sur {len(M)} tués')
sys.exit(1 if survivors else 0)

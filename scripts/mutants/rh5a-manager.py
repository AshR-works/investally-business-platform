from pathlib import Path
# Racine du dépôt : ce script se trouve dans scripts/mutants/.
REPO = Path(__file__).resolve().parents[2]
import subprocess, os, sys
# Mutants du lot RH-5a (manager d'équipe, D84) : chaque faute retire ou élargit un contrôle de droit ; un test doit échouer.
#   py -3.12 -I scripts/mutants/rh5a-manager.py            tous les mutants
#   py -3.12 -I scripts/mutants/rh5a-manager.py L1 P3     quelques-uns
#   DRY=1 py -3.12 -I scripts/mutants/rh5a-manager.py     vérifie seulement que chaque motif est unique
# Si le dépôt est sous un dossier caché (`.claude/worktrees/...`), Jest ne trouve pas les tests avec sa configuration : définir JEST_CONFIG vers une
# configuration qui fixe `rootDir` et `testRegex` (aucun effet sur le reste).
api = str(REPO / 'apps' / 'api')
hr = os.path.join(api, 'src', 'modules', 'hr')
luc = os.path.join(hr, 'application', 'leave-use-cases.ts')
puc = os.path.join(hr, 'application', 'presence-use-cases.ts')
roles = os.path.join(api, 'src', 'modules', 'iam', 'domain', 'roles.ts')
M = [
 # --- Absences : valider (MGR-1, MGR-2, MGR-4)
 ('L1 le responsable de l’organigramme valide sans le rôle', luc, "return scopeOf(access, 'hr.leave.approve') === Scope.Team && actorEmployee !== null && employee.managerEmployeeId === actorEmployee.id;", "return actorEmployee !== null && employee.managerEmployeeId === actorEmployee.id;", 'unit'),
 ('L2 le manager valide hors de son équipe directe', luc, "return scopeOf(access, 'hr.leave.approve') === Scope.Team && actorEmployee !== null && employee.managerEmployeeId === actorEmployee.id;", "return scopeOf(access, 'hr.leave.approve') === Scope.Team && actorEmployee !== null;", 'unit'),
 ('L3 la liste « team » est ouverte sans le droit de valider', luc, "if (approve !== Scope.Team && approve !== Scope.All) throw", "if (false) throw", 'unit'),
 ('L4 le manager ne valide plus son équipe', luc, "if (scopeOf(access, 'hr.leave.approve') === Scope.All) return true;\n  return isTeamMemberForApproval(access, employee, actorEmployee);", "if (scopeOf(access, 'hr.leave.approve') === Scope.All) return true;\n  return false;", 'unit'),
 ('L5 le manager valide sa propre demande', luc, "if (employee.userId === access.actorId) return false;\n  if (scopeOf(access, 'hr.leave.approve') === Scope.All)", "if (scopeOf(access, 'hr.leave.approve') === Scope.All)", 'unit'),
 # --- Présences : déclarer, retirer, lire (MGR-3, MGR-4)
 ('P1 le manager ne déclare plus pour son équipe', puc, "employee.userId === access.actorId || inTeam)) throw", "employee.userId === access.actorId)) throw", 'unit'),
 ('P2 le manager déclare hors de son équipe directe', puc, "mine !== null && employee.managerEmployeeId === mine.id;", "mine !== null;", 'unit'),
 ('P3 le manager reçoit la fenêtre de la RH', puc, "const window = declare === Scope.All ? HR_WINDOW : SELF_WINDOW;", "const window = declare !== Scope.Own ? HR_WINDOW : SELF_WINDOW;", 'unit'),
 ('P4 le tableau montre l’équipe sans le rôle', puc, "(read === Scope.Team && e.managerEmployeeId === mine!.id)", "e.managerEmployeeId === mine!.id", 'unit'),
 ('P5 le tableau ne dit plus que le manager peut saisir', puc, "canDeclareForTeam: declare === Scope.Team", "canDeclareForTeam: false", 'unit'),
 # --- Matrice des rôles
 ('R1 le manager valide pour tout le monde', roles, "g('hr.leave.create', Own), g('hr.leave.approve', Team),", "g('hr.leave.create', Own), g('hr.leave.approve', All),", 'unit'),
 ('R2 le manager ne déclare plus que pour lui', roles, "g('hr.presence.read', Team), g('hr.presence.declare', Team),", "g('hr.presence.read', Team), g('hr.presence.declare', Own),", 'unit'),
 ('R3 le rôle de manager se passe du second facteur', roles, "S'ajoute au rôle métier de la personne.\", mfaRequired: true", "S'ajoute au rôle métier de la personne.\", mfaRequired: false", 'unit'),
 ('R4 la Direction retrouve la validation en portée Propre', roles, "g('hr.leave.create', Own),\n    g('bd.company.read', All), g('bd.company.export', All),", "g('hr.leave.create', Own), g('hr.leave.approve', Own),\n    g('bd.company.read', All), g('bd.company.export', All),", 'unit'),
]
only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]
SPECS = {
    luc: 'src/modules/hr/application/leave-use-cases.spec.ts',
    puc: 'src/modules/hr/application/presence-use-cases.spec.ts',
    roles: 'src/modules/iam/domain/roles.spec.ts src/modules/hr/application/leave-use-cases.spec.ts src/modules/hr/application/presence-use-cases.spec.ts',
}


def read(path):
    raw = open(path, 'rb').read()
    return raw, raw.decode('utf8')


if os.environ.get('DRY'):
    bad = 0
    for name, path, a, b, kind in M:
        text = read(path)[1].replace('\r\n', '\n')
        n = text.count(a)
        if n != 1 or a == b:
            bad += 1
        print(name, 'ok' if n == 1 else f'MOTIF {n}')
    print('MOTIFS INVALIDES' if bad else 'tous les motifs sont uniques', bad)
    sys.exit(0)


def run(path):
    config = f' --config "{os.environ["JEST_CONFIG"]}"' if os.environ.get('JEST_CONFIG') else ''
    specs = SPECS[path] if not config else ' '.join(s.replace('/', '[\\\\/]') for s in SPECS[path].split())
    out = subprocess.run('pnpm exec jest --runInBand --silent' + config + ' ' + specs, cwd=api, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', timeout=900, shell=True, env=dict(os.environ, API_ROOT=api)).stdout
    lines = [l for l in out.splitlines() if l.startswith('Tests:')]
    assert lines, 'run inconclusive: ' + out[-300:]
    # Une suite qui ne compile plus (le vérificateur de types refuse la faute) est aussi une faute détectée.
    return ' failed' in lines[-1] or any(l.startswith('Test Suites:') and ' failed' in l for l in out.splitlines())


res = []
for name, path, a, b, kind in M:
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
        killed = run(path)
    except AssertionError as e:
        print(name, 'INCONCLUANT', str(e)[:200], flush=True)
        killed = None
    finally:
        open(path, 'wb').write(raw)
    res.append((name, killed))
    print(name, {True: 'TUÉ', False: 'SURVIVANT', None: 'INCONCLUANT'}[killed], flush=True)
print('BILAN', sum(1 for _, k in res if k), '/', len(res), 'tués ;', [n for n, k in res if k is False], 'survivants ;', [n for n, k in res if k is None], 'inconcluants')

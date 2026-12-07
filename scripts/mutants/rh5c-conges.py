from pathlib import Path
import os, re, subprocess, sys, time
# Mutants du lot RH-5c (congés de 30 jours ouvrés par an, D83) : chaque faute ramène l'ancien réglage ; un test doit échouer.
#   py -3.12 -I scripts/mutants/rh5c-conges.py         D1 (tests unitaires)
#   py -3.12 -I scripts/mutants/rh5c-conges.py M1      M1 : crée une base JETABLE neuve (apps/api/scripts/test-db.mjs) avec la migration fautive, puis lance
#                                                       le test d'intégration des congés. Jamais sur une vraie base.
# Si le dépôt est sous un dossier caché (`.claude/worktrees/...`), définir JEST_CONFIG vers une configuration Jest qui fixe `rootDir` et `testRegex`.
REPO = Path(__file__).resolve().parents[2]
api = str(REPO / 'apps' / 'api')
config_ts = os.path.join(api, 'src', 'modules', 'hr', 'domain', 'leave-config.ts')
migration = os.path.join(api, 'prisma', 'migrations', '20261207000000_rh_5c_conges_30_jours', 'migration.sql')
M = [
    ('D1 la valeur de départ revient à 1,5 jour par mois', config_ts, 'DEFAULT_LEAVE_SETTINGS: LeaveSettings = { accrualDaysPerMonth: 2.5,', 'DEFAULT_LEAVE_SETTINGS: LeaveSettings = { accrualDaysPerMonth: 1.5,', 'src/modules/hr/domain/leave-config.spec.ts'),
    ('M1 la migration ne met plus à jour la valeur existante', migration, 'WHERE "id" = 1 AND', 'WHERE false AND "id" = 1 AND', 'hr-leave-http'),
]
only = sys.argv[1:] or ['D1']
M = [m for m in M if m[0].split(' ')[0] in only]
JEST = 'pnpm exec jest --runInBand --silent' + (f' --config "{os.environ["JEST_CONFIG"]}"' if os.environ.get('JEST_CONFIG') else '')


def jest(target, env):
    out = subprocess.run(f'{JEST} {target}', cwd=api, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', timeout=1800, shell=True, env=dict(os.environ, API_ROOT=api, **env)).stdout
    lines = [l for l in out.splitlines() if l.startswith('Tests:')]
    assert lines, 'run inconclusive: ' + out[-300:]
    return ' failed' in lines[-1]


def with_fresh_db(target):
    """Base jetable neuve : les migrations (dont la fautive) s'appliquent à sa création."""
    log = os.path.join(api, '.mutant-db.log')
    db = subprocess.Popen('node scripts/test-db.mjs --keep', cwd=api, shell=True, stdout=open(log, 'w', encoding='utf-8'), stderr=subprocess.STDOUT)
    try:
        for _ in range(300):
            text = open(log, encoding='utf-8', errors='replace').read()
            if 'Base prête' in text or 'rror' in text:
                break
            time.sleep(1)
        url = re.search(r'DATABASE_URL=(\S+)', text)
        assert url, 'base jetable non démarrée : ' + text[-300:]
        return jest(f'--forceExit --testTimeout=60000 -- {target}', {'DATABASE_URL': url.group(1), 'RUN_DB_TESTS': '1'})
    finally:
        subprocess.run(f'taskkill /PID {db.pid} /T /F' if os.name == 'nt' else f'kill {db.pid}', shell=True, capture_output=True)
        os.remove(log) if os.path.exists(log) else None


res = []
for name, path, a, b, target in M:
    raw = open(path, 'rb').read()
    text = raw.decode('utf8').replace('\r\n', '\n')
    if text.count(a) != 1:
        print(name, 'MOTIF', text.count(a), flush=True)
        res.append((name, None))
        continue
    open(path, 'wb').write(text.replace(a, b).encode('utf8'))
    try:
        killed = with_fresh_db(target) if name.startswith('M') else jest(target, {})
    except AssertionError as e:
        print(name, 'INCONCLUANT', str(e)[:200], flush=True)
        killed = None
    finally:
        open(path, 'wb').write(raw)
    res.append((name, killed))
    print(name, {True: 'TUÉ', False: 'SURVIVANT', None: 'INCONCLUANT'}[killed], flush=True)
print('BILAN', sum(1 for _, k in res if k), '/', len(res), 'tués ;', [n for n, k in res if k is False], 'survivants ;', [n for n, k in res if k is None], 'inconcluants')

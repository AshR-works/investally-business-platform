from pathlib import Path
import subprocess, sys
# Mutants du sous-lot CPT-0 (socle commun, D88) : chaque mutant ajoute un import interdit ; `pnpm arch` doit échouer sur la règle attendue.
#   py -3.12 -I -X utf8 scripts/mutants/cpt0-architecture.py
# Aucun fichier n'est laissé modifié : chaque mutant est retiré dans un bloc finally.
REPO = Path(__file__).resolve().parents[2]
ARCH = 'npx depcruise apps/api/src apps/web apps/hr-web packages --config .dependency-cruiser.cjs'
M = [
    ('A1 le domaine d\'accès importe NestJS', 'packages/acces/src/roles.ts', "import '@nestjs/common';", 'acces-pur'),
    ('A2 le noyau importe Prisma', 'packages/noyau/src/index.ts', "import '@prisma/client';", 'noyau-pur'),
    ('A3 le paquet d\'audit importe le pilote PostgreSQL', 'packages/audit/src/index.ts', "import 'pg';", 'audit-sans-stockage'),
    ('A4 un paquet importe une application', 'packages/audit/src/index.ts', "import '../../../apps/api/src/main';", 'paquet-sans-application'),
    ('A5 l\'application RH importe le code du CRM', 'apps/hr-web/lib/nav.ts', "import '../../web/lib/api';", 'application-isolee'),
    ('A6 l\'API contourne le point d\'entrée d\'un module', 'apps/api/src/modules/hr/hr.module.ts', "import '../iam/application/authorization.service';", 'frontiere-de-module'),
]
res = []
for name, rel, line, rule in M:
    path = REPO / rel
    raw = path.read_bytes()
    try:
        path.write_bytes(raw + ('\n' + line + '\n').encode('utf8'))
        out = subprocess.run(ARCH, cwd=REPO, shell=True, capture_output=True, text=True, encoding='utf-8', errors='replace')
        killed = out.returncode != 0 and f'error {rule}:' in out.stdout + out.stderr
    finally:
        path.write_bytes(raw)
    res.append((name, killed))
    print(name, 'TUÉ' if killed else 'SURVIVANT', flush=True)
print('BILAN', sum(1 for _, k in res if k), '/', len(res), 'tués ;', [n for n, k in res if not k], 'survivants')
sys.exit(0 if all(k for _, k in res) else 1)

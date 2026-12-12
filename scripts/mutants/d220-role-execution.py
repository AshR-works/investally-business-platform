"""Mutants de la correction D220 (rôle d'exécution des API) : le script `deploy/plateformes/commun/postgres/role-api.sql`
crée un rôle sans attribut privilégié, qui lit et écrit des lignes sans pouvoir vider une table ni toucher un déclencheur.

Chaque mutant affaiblit UNE règle du script, puis la suite `role-execution` de l'API Finance est rejouée sur une base jetable
neuve. Un mutant « tué » fait échouer au moins un test ; le fichier est toujours restauré.
Usage : `python scripts/mutants/d220-role-execution.py` (tous), `… R1 R4` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
sql = REPO / 'deploy' / 'plateformes' / 'commun' / 'postgres' / 'role-api.sql'

M = [
 ('R1 TRUNCATE et déclencheurs permis sur les tables existantes', "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA", "GRANT ALL ON ALL TABLES IN SCHEMA"),
 ('R2 TRUNCATE et déclencheurs permis sur les tables à venir', "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO", "GRANT ALL ON TABLES TO"),
 ('R3 aucun privilège sur les tables à venir', "  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I', proprietaire, nom);\n", ""),
 ('R4 rôle super-utilisateur', "    EXECUTE format('ALTER ROLE %I LOGIN NOSUPERUSER", "    EXECUTE format('ALTER ROLE %I LOGIN SUPERUSER"),
 ('R5 rôle qui hérite', "NOBYPASSRLS NOINHERIT PASSWORD %L', nom, mot_de_passe);\n  ELSE", "NOBYPASSRLS INHERIT PASSWORD %L', nom, mot_de_passe);\n  ELSE"),
 ('R6 mot de passe court accepté', "  IF length(mot_de_passe) < 20 THEN", "  IF false THEN"),
 ('R7 nom non contrôlé', "  IF nom !~ '^[a-z][a-z0-9_]{2,62}$' THEN", "  IF false THEN"),
 ('R8 schémas existants inaccessibles', "    EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I', schema_nom, nom);\n", ""),
 ('R9 droit de créer dans les schémas', "GRANT USAGE ON SCHEMAS TO %I', proprietaire, nom);", "GRANT USAGE, CREATE ON SCHEMAS TO %I', proprietaire, nom);"),
 ('R10 rôle créé avec le droit de créer des rôles (corrigé seulement à la seconde passe)', "    EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER", "    EXECUTE format('CREATE ROLE %I LOGIN CREATEROLE"),
]

only = sys.argv[1:]
if only:
    M = [m for m in M if m[0].split(' ')[0] in only]


def read():
    raw = open(sql, 'rb').read()
    return raw, raw.decode('utf8')


if os.environ.get('DRY'):
    bad = 0
    text = read()[1].replace('\r\n', '\n')
    for name, a, b in M:
        n = text.count(a)
        bad += n != 1
        print(name, 'ok' if n == 1 else f'MOTIF {n}')
    print('MOTIFS INVALIDES' if bad else 'tous les motifs sont uniques', bad)
    sys.exit(0)


def killed():
    """Vrai si au moins un test échoue. Une migration qui ne s'applique plus n'est pas un mutant valable : on s'arrête."""
    proc = subprocess.run('node scripts/test-db.mjs --tests=role-execution', cwd=str(FIN), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
    out = proc.stdout
    assert 'Tests:' in out, 'exécution non concluante (script muté invalide ?) : ' + out[-600:]
    return any(l.startswith('Tests:') and ' failed' in l for l in out.splitlines())


res = []
for name, a, b in M:
    raw, s = read()
    crlf = '\r\n' in s
    text = s.replace('\r\n', '\n')
    if text.count(a) != 1:
        print(name, 'MOTIF', text.count(a), flush=True)
        res.append((name, None))
        continue
    mutated = text.replace(a, b)
    open(sql, 'wb').write((mutated.replace('\n', '\r\n') if crlf else mutated).encode('utf8'))
    try:
        k = killed()
    finally:
        open(sql, 'wb').write(raw)
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
    res.append((name, k))
survivors = [n for n, k in res if k is not True]
print(f'\n{len(res) - len(survivors)} / {len(res)} tués')
for n in survivors:
    print('  survivant :', n)

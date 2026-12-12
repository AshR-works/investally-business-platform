"""Mutants de la correction D221 (contrôle d'intégrité de la chaîne, option B, D103) : trace calculée par la base et en ajout seul
(migration `20261213000000_d221_controle_chaine`), service de lancement, route protégée.

Chaque mutant affaiblit UNE règle, puis la suite `controle-integrite` de l'API Finance est rejouée sur une base jetable neuve.
Un mutant « tué » fait échouer au moins un test ; le fichier est toujours restauré.
Usage : `python scripts/mutants/d221-controle-chaine.py` (tous), `… C1 S2` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
MIG = FIN / 'prisma' / 'migrations' / '20261213000000_d221_controle_chaine' / 'migration.sql'
SRV = FIN / 'src' / 'modules' / 'integrite' / 'application' / 'controle-integrite.service.ts'
CTL = FIN / 'src' / 'modules' / 'integrite' / 'presentation' / 'controles-chaine.controller.ts'

M = [
 ('C1 chaîne non rejouée', MIG, "FROM comptabilite.verifier_chaine(NEW.dossier_id) LIMIT 1;", "FROM comptabilite.verifier_chaine(NULL) LIMIT 1;"),
 ('C2 chaîne raccourcie non vue', MIG, "IF precedent IS NOT NULL AND NEW.pieces_controlees < precedent THEN", "IF false THEN"),
 ('C3 chaîne inchangée vue comme raccourcie', MIG, "NEW.pieces_controlees < precedent THEN", "NEW.pieces_controlees <= precedent THEN"),
 ('C4 résultat fourni par l application conservé', MIG, "  NEW.resultat := 'CONFORME';\n  NEW.piece_en_defaut := NULL;", "  NEW.resultat := coalesce(NEW.resultat, 'CONFORME');\n  NEW.piece_en_defaut := NULL;"),
 ('C5 nombre de pièces fourni par l application', MIG, "SELECT count(*) INTO NEW.pieces_controlees FROM", "SELECT NEW.pieces_controlees INTO NEW.pieces_controlees FROM"),
 ('C6 date fournie par l application', MIG, "  NEW.lance_le := now();\n", ""),
 ('C7 trace modifiable', MIG, "controle_chaine_ajout_seul BEFORE UPDATE OR DELETE ON", "controle_chaine_ajout_seul BEFORE DELETE ON"),
 ('C8 trace supprimable', MIG, "controle_chaine_ajout_seul BEFORE UPDATE OR DELETE ON", "controle_chaine_ajout_seul BEFORE UPDATE ON"),
 ('C9 TRUNCATE permis', MIG, "BEFORE TRUNCATE ON comptabilite.controle_chaine", "BEFORE TRUNCATE ON comptabilite.dossier"),
 ('C10 auteur non contrôlé', MIG, "CHECK ((origine = 'MANUEL') = (lance_par IS NOT NULL))", "CHECK (true)"),
 ('S1 contrôle non audité', SRV, "      await this.audit.record({\n        actor: acteur,", "      void ({\n        actor: acteur,"),
 ('S2 dossier inconnu non refusé', SRV, "if (!(await this.controles.dossierExiste(dossierId))) throw", "if (Math.random() > 2) throw"),
 ('S3 lancement ouvert au droit de lecture', CTL, "@Protected('finance.integrity.run')", "@Protected('finance.integrity.read')"),
 ('S4 contrôle de nuit présenté comme manuel', SRV, "lancePar ? 'MANUEL' : 'PLANIFIE'", "'MANUEL'"),
 ('S5 un dossier en échec arrête la tâche', SRV, "      } catch {\n        echecs.push(dossierId);\n      }", "      } finally {\n        void echecs;\n      }"),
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


def killed():
    """Vrai si au moins un test échoue. Une migration qui ne s'applique plus n'est pas un mutant valable : on s'arrête."""
    proc = subprocess.run('node scripts/test-db.mjs --tests=controle-integrite', cwd=str(FIN), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
    out = proc.stdout
    assert 'Tests:' in out, 'exécution non concluante (fichier muté invalide ?) : ' + out[-600:]
    return any(l.startswith('Tests:') and ' failed' in l for l in out.splitlines())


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
        k = killed()
    finally:
        open(path, 'wb').write(raw)
    print(name, 'TUÉ' if k else 'SURVIVANT', flush=True)
    res.append((name, k))
survivors = [n for n, k in res if k is not True]
print(f'\n{len(res) - len(survivors)} / {len(res)} tués')
for n in survivors:
    print('  survivant :', n)

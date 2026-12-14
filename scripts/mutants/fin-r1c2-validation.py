"""Mutants du lot R1c-2 (validation, séparation saisie et validation, contrepassation, D111).

E* : domaine (Jest). B* : garanties en base (intégration sur base jetable : la migration est rejouée). S* : service et routes
(intégration). A* : droits et écran. Usage : `python scripts/mutants/fin-r1c2-validation.py [E1 B1 …]`, `DRY=1 python …`.
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
MOD = FIN / 'src' / 'modules' / 'ecritures'
DOM = MOD / 'domain' / 'piece.ts'
SRV = MOD / 'application' / 'ecritures.service.ts'
CTL = MOD / 'presentation' / 'ecritures.controller.ts'
SQL = FIN / 'prisma' / 'migrations' / '20261214000000_r1c2_validation' / 'migration.sql'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
WEB = REPO / 'apps' / 'finance-web'
LIB = WEB / 'lib' / 'ecritures.ts'
PAGE = WEB / 'app' / '(app)' / 'ecritures' / 'page.tsx'
JEST = ('npx jest src/modules/ecritures', FIN)
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=ecritures.integration', REPO)
ACCES = ('npx jest src/roles.spec.ts', REPO / 'packages' / 'acces')
VITEST = ('npx vitest run', WEB)

M = [
 ('E1 l’auteur valide sa pièce', DOM, "if (auteurs(piece).includes(validateur)) erreurs.push", "if (false) erreurs.push", JEST),
 ('E2 anomalies ignorées', DOM, "if (piece.anomalies.length) erreurs.push(`Pièce non validable", "if (false) erreurs.push(`Pièce non validable", JEST),
 ('E3 modificateur oublié', DOM, "return acteur === p.creePar || p.modifieePar.includes(acteur) ? [...p.modifieePar] : [...p.modifieePar, acteur];", "return [...p.modifieePar];", JEST),
 ('E4 contrepassation aux lignes non inversées', DOM, "debit: l.credit, credit: l.debit }));", "debit: l.debit, credit: l.credit }));", JEST),
 ('E5 deux contrepassations', DOM, "  if (piece.contrepassation)\n    return [", "  if (false)\n    return [", JEST),
 ('B1 base : l’auteur valide', SQL, "IF NEW.valide_par = NEW.cree_par OR NEW.valide_par = ANY (NEW.modifiee_par) THEN", "IF NEW.valide_par = ANY (NEW.modifiee_par) THEN", INTEG),
 ('B2 base : liste des modificateurs réduite', SQL, "IF NOT (OLD.modifiee_par <@ NEW.modifiee_par) THEN", "IF false THEN", INTEG),
 ('B3 base : lignes de contrepassation libres', SQL, "      IF EXISTS (\n           (SELECT compte_id", "      IF false AND EXISTS (\n           (SELECT compte_id", INTEG),
 ('B4 base : contrepassation dans un autre journal', SQL, "IF origine.journal_id <> NEW.journal_id THEN", "IF false THEN", INTEG),
 ('B5 base : deux contrepassations', SQL, "CREATE UNIQUE INDEX piece_contrepassee_unique", "CREATE INDEX piece_contrepassee_unique", INTEG),
 ('S1 validation sans contrôle de version', SRV, "    const validateur = this.auteur(acteur);\n    return this.uow.run(async () => {\n      await this.brouillonVerrouille(dossierId, pieceId, version);", "    const validateur = this.auteur(acteur);\n    return this.uow.run(async () => {\n      await this.brouillonVerrouille(dossierId, pieceId, (await this.piece(dossierId, pieceId)).version);", INTEG),
 ('S2 modificateur non enregistré', SRV, "await this.repo.remplacer(pieceId, donnees, apresModification(avant, auteur));", "await this.repo.remplacer(pieceId, donnees, avant.modifieePar);", INTEG),
 ('S3 lignes de contrepassation modifiables', SRV, "if (avant.pieceContrepassee && (donnees.journalId", "if (false && (donnees.journalId", INTEG),
 ('S4 validation au droit de saisie', CTL, "  @Protected('finance.entry.validate')", "  @Protected('finance.entry.create')", INTEG),
 ('A1 validation donnée à l’agent de saisie', ROLES, "  [RoleCode.FinClerk]: [\n", "  [RoleCode.FinClerk]: [\n    g('finance.entry.validate', All),\n", ACCES),
 ('A2 écran : l’auteur voit « Valider »', LIB, "valider: brouillon && droits.valider && !auteur && piece.anomalies.length === 0,", "valider: brouillon && droits.valider && piece.anomalies.length === 0,", VITEST),
 ('A3 écran : contrepasser deux fois', LIB, "contrepasser: !brouillon && droits.saisir && piece.contrepassation === null,", "contrepasser: !brouillon && droits.saisir,", VITEST),
 ('A4 écran : validation sans confirmation', PAGE, 'onClick={() => setValidation(true)}', 'onClick={() => void executer(onValider, "")}', VITEST),
]

def killed(cmd, cwd):
    proc = subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8',
                          errors='replace', timeout=1500, shell=True)
    assert ('Tests:' in proc.stdout or 'Tests ' in proc.stdout), 'exécution non concluante : ' + proc.stdout[-600:]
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

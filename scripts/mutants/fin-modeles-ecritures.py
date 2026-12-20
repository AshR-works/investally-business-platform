"""Mutants du lot des modèles d'écritures (D130 ; défauts D131).

A* : API (droits, règles, copie, audit). B* : garanties en base (migration rejouée sur la base jetable). W* : écran.
Usage : `python scripts/mutants/fin-modeles-ecritures.py [A1 W1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
MO = API / 'src' / 'modules' / 'modeles'
DOM = MO / 'domain' / 'modele.ts'
SVC = MO / 'application' / 'modeles.service.ts'
DEPOT = MO / 'infrastructure' / 'prisma-modeles.repository.ts'
CTRL = MO / 'presentation' / 'modeles.controller.ts'
COPIE = API / 'src' / 'modules' / 'societes' / 'infrastructure' / 'prisma-societes.repository.ts'
MIG = API / 'prisma' / 'migrations' / '20261224000000_modeles_ecritures' / 'migration.sql'
LIB = WEB / 'lib' / 'modeles.ts'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=modeles', REPO)
UNIT = ('npx jest src/modules/modeles', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('A1 tenue ouverte à qui saisit', CTRL, "  @Post(':dossierId/modeles')\n  @Protected('finance.templates.manage')", "  @Post(':dossierId/modeles')\n  @Protected('finance.entry.create')", INTEG),
 ('A2 lecture ouverte à tous les rôles Finance', CTRL, "  @Get(':dossierId/modeles')\n  @Protected('finance.entry.create')", "  @Get(':dossierId/modeles')\n  @Protected('finance.workspace.read')", INTEG),
 ('A3 compte d’une autre société accepté', DOM, "    if (!compte) erreurs.push(`Ligne ${n} : compte introuvable dans cette société.`);\n    else if", "    if (false) erreurs.push('');\n    else if (compte) if", INTEG),
 ('A4 nom unique avec la casse', DOM, 'autresNoms.some((n) => nomCle(n) === nomCle(nom))', 'autresNoms.some((n) => n === nom)', INTEG),
 ('A5 équilibre non contrôlé', DOM, "    if (total('D') !== total('C'))", "    if (false)", UNIT),
 ('A6 liste ordinaire avec les inactifs', DEPOT, "...(inactifs ? {} : { actif: true })", "...{}", INTEG),
 ('A7 modèles inactifs copiés', COPIE, "where: { dossierId: demande.sourceId, actif: true },", "where: { dossierId: demande.sourceId },", INTEG),
 ('A8 copie avec les comptes de la source', COPIE, "          compteId: correspondant(l.compteId) as string,\n", "", INTEG),
 ('A9 modification sans ancienne valeur auditée', SVC, "        oldValue: audite(avant),", "        oldValue: null,", INTEG),
 ('A10 ligne de taxe avec montant acceptée', DOM, "      if (avecMontant) erreurs.push(`Ligne ${n} : le montant d’une ligne de taxe", "      if (false) erreurs.push(`Ligne ${n} : le montant d’une ligne de taxe", UNIT),
 ('B1 modèle supprimable', MIG, "    RAISE EXCEPTION 'modèle « % » : il ne se supprime pas, il se désactive', OLD.nom USING ERRCODE = 'check_violation';", "    RETURN OLD;", INTEG),
 ('B2 compte étranger en base', MIG, "  CONSTRAINT ligne_modele_compte_fk FOREIGN KEY (compte_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),\n", "", INTEG),
 ('B3 taxe avec montant en base', MIG, "OR (code_taxe_id IS NOT NULL AND base_taxe IS NOT NULL AND montant IS NULL)", "OR (code_taxe_id IS NOT NULL AND base_taxe IS NOT NULL)", INTEG),
 ('B4 version libre', MIG, "  IF NEW.version <> OLD.version + 1 THEN", "  IF false THEN", INTEG),
 ('W1 taxe non calculée', LIB, "      const montant = taux === null ? null : montantTaxe(l.base, taux);", "      const montant = taux === null ? null : l.base;", VITEST),
 ('W2 sens inversé', LIB, "return l.sens === 'D' ? { debit: texte, credit: '' } : { debit: '', credit: texte };", "return l.sens === 'C' ? { debit: texte, credit: '' } : { debit: '', credit: texte };", VITEST),
 ('W3 journal fermé gardé', LIB, "journalId: journalOuvert ? m.journal.id : (ouverts[0]?.id ?? ''),", "journalId: m.journal.id,", VITEST),
 ('W4 montant nul accepté', LIB, "if (!taxe && l.montant.trim() !== '' && !montant)", "if (!taxe && l.montant.trim() !== '' && montant === null)", VITEST),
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

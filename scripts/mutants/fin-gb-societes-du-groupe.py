"""Mutants du lot G-b (sociétés du groupe : création, copie du paramétrage, fiche d'identité, noms des personnes ; D124, D127).

S* : création et copie. F* : fiche d'identité. P* : périmètre de qui gère les sociétés. N* : noms des personnes. W* : écran.
Vérifiés par l'intégration (base jetable), par Jest ou par Vitest. Usage : `python scripts/mutants/fin-gb-societes-du-groupe.py [S1 F1 …]`,
`DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
SOC = API / 'src' / 'modules' / 'societes'
SQL = API / 'prisma' / 'migrations' / '20261222000000_gb_societes_identite' / 'migration.sql'
DOM = SOC / 'domain' / 'societe.ts'
SVC = SOC / 'application' / 'societes.service.ts'
HSVC = SOC / 'application' / 'habilitations.service.ts'
REPO_S = SOC / 'infrastructure' / 'prisma-societes.repository.ts'
CTRL = SOC / 'presentation' / 'societes.controller.ts'
PERIM = API / 'src' / 'modules' / 'identite' / 'application' / 'perimetre.service.ts'
GARDE = API / 'src' / 'modules' / 'identite' / 'presentation' / 'protected.decorator.ts'
NAV = WEB / 'lib' / 'nav.ts'
WLIB = WEB / 'lib' / 'societes.ts'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests="societes-groupe|groupe-habilitations"', REPO)
JEST = ('npx jest --runInBand --testPathIgnorePatterns integration', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('S1 copie : contrepartie non reportée sur la nouvelle société', REPO_S, "compteContrepartieId: correspondant(j.compteContrepartieId) }))", "compteContrepartieId: j.compteContrepartieId }))", INTEG),
 ('S2 copie : versions de taxe oubliées', REPO_S, "versions: { create: versions },", "versions: { create: [] },", INTEG),
 ('S3 copie : comptes inactifs réactivés', REPO_S, "({ ...c, dossierId: id })", "({ ...c, actif: true, dossierId: id })", INTEG),
 ('S4 copie : tolérance de la taxe non reprise', REPO_S, "longueurComptes: true, toleranceTaxe: true },", "longueurComptes: true },", INTEG),
 ('S5 exercice par défaut : le jour ignoré', DOM, "recents.find((e) => e.debut <= aujourdhui && aujourdhui <= e.fin) ?? ", "", JEST),
 ('S6 mère rattachée acceptée', SVC, "if (mere.societeMereId !== null) throw", "if (false) throw", INTEG),
 ('S7 raison sociale en double acceptée', SVC, "      if (societes.some((s) => memeNom(s.raisonSociale, identite.raisonSociale))) {", "      if (false) {", INTEG),
 ('S8 dates d’exercice incohérentes acceptées', DOM, "  if (fin <= debut) return", "  if (false) return", INTEG),
 ('S9 base : raison sociale vide', SQL, "CHECK (btrim(raison_sociale) <> '')", "CHECK (true)", INTEG),
 ('S10 création ouverte aux rôles Finance', CTRL, "  @Protected('finance.companies.manage')\n  creer(", "  @Protected('finance.workspace.read')\n  creer(", INTEG),
 ('F1 fiche : audit même sans changement', SVC, "      if (Object.keys(nouveau).length === 0) return avant;\n", "", INTEG),
 ('F2 fiche : raison sociale vide acceptée', DOM, "  if (fiche.raisonSociale.length < 2)", "  if (false)", JEST),
 ('F3 fiche : nom déjà pris accepté', SVC, "if (nouveau.raisonSociale !== undefined && (await", "if (false && (await", INTEG),
 ('F4 fiche : tout l’ancien enregistré au lieu des différences', SVC, "        oldValue: ancien,", "        oldValue: avant,", INTEG),
 ('P1 gestionnaire limité à Investally', PERIM, "    if (Object.hasOwn(droits, DROIT_GESTION_DES_SOCIETES)) return perimetreDe([], [], true);\n", "", INTEG),
 ('P2 garde : droits non transmis', GARDE, "this.perimetres.pour(request.actor.userId, request.actor.droits)", "this.perimetres.pour(request.actor.userId)", INTEG),
 ('P3 liste des sociétés non filtrée', CTRL, "return dansLePerimetre(perimetre, await this.service.lister(), (s) => s.id);", "return this.service.lister();", INTEG),
 ('N1 noms annoncés disponibles sans le service des comptes', HSVC, "personneNom: null })), nomsDisponibles: false };", "personneNom: null })), nomsDisponibles: true };", INTEG),
 ('N2 recherche sans longueur minimale', HSVC, "if (t.length < 2) throw", "if (false) throw", INTEG),
 ('W1 menu ouvert à toute la Finance', NAV, "href: '/societes', icon: 'building', permission: 'finance.companies.manage'", "href: '/societes', icon: 'building', permission: 'finance.workspace.read'", VITEST),
 ('W2 écran : raison sociale vide envoyée', WLIB, "  if (corps.raisonSociale.length < 2)", "  if (false)", VITEST),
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

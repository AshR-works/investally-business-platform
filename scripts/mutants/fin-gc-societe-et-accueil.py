"""Mutants du lot G-c (choix de la société et accueil Finance ; D124 G-9, D125).

A* : accueil de l'API (périmètre, droits, compteurs, intégrité). S* : société choisie à l'écran. W* : accueil à l'écran.
Vérifiés par l'intégration (base jetable), les tests unitaires de l'API ou Vitest.
Usage : `python scripts/mutants/fin-gc-societe-et-accueil.py [A1 S1 …]`, `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
WEB = REPO / 'apps' / 'finance-web'
AC = API / 'src' / 'modules' / 'accueil'
SVC = AC / 'application' / 'accueil.service.ts'
DOM = AC / 'domain' / 'accueil.ts'
DEPOT = AC / 'infrastructure' / 'prisma-accueil.repository.ts'
CTRL = AC / 'presentation' / 'accueil.controller.ts'
ALERTE = API / 'src' / 'modules' / 'integrite' / 'domain' / 'alerte-integrite.ts'
SOC = WEB / 'lib' / 'societe.ts'
ACC = WEB / 'lib' / 'accueil.ts'
NAV = WEB / 'lib' / 'nav.ts'
COQUE = WEB / 'components' / 'finance-shell.tsx'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=accueil', REPO)
UNIT = ('npx jest src/modules/accueil src/modules/integrite', API)
VITEST = ('npx vitest run', WEB)

M = [
 ('A1 sociétés hors périmètre montrées', SVC, '      societes: societes.filter((s) => couvre(perimetre, s.id)),', '      societes,', INTEG),
 ('A2 portée groupe toujours fausse', SVC, '      groupe: perimetre.groupe,', '      groupe: false,', INTEG),
 ('A3 brouillons montrés sans le droit de saisir', DOM, 'mesBrouillons: droits.has(DROIT_SAISIR) ?', 'mesBrouillons: true ?', INTEG),
 ('A4 pièces à valider montrées sans le droit de valider', DOM, 'aValider: droits.has(DROIT_VALIDER) ?', 'aValider: true ?', INTEG),
 ('A5 intégrité montrée sans le droit de la lire', DOM, 'integrite: droits.has(DROIT_INTEGRITE) ?', 'integrite: true ?', INTEG),
 ('A6 brouillons modifiés par moi comptés comme ceux des autres', DEPOT, 'WHERE cree_par = ${utilisateur}::uuid OR ${utilisateur}::uuid = ANY (modifiee_par)', 'WHERE cree_par = ${utilisateur}::uuid', INTEG),
 ('A7 pièces validées comptées', DEPOT, "       WHERE statut = 'BROUILLON'\n", '', INTEG),
 ('A8 tête de groupe pas en premier', DOM, '    .sort((a, b) => Number(a.societeMereId !== null) - Number(b.societeMereId !== null) || ', '    .sort((a, b) => ', UNIT),
 ('A9 société récente jamais contrôlée dite conforme', ALERTE, "etat: enAlerte.get(e.dossierId) ?? (e.dernier ? 'CONFORME' : 'EN_ATTENTE'),", "etat: enAlerte.get(e.dossierId) ?? 'CONFORME',", UNIT),
 # Tous les rôles Finance ont aussi finance.report.read : ce remplacement-là serait un mutant équivalent ; on prend un droit de trois rôles.
 ('A10 route réservée à un droit plus étroit', CTRL, "  @Protected('finance.workspace.read')", "  @Protected('finance.integrity.read')", INTEG),
 ('S1 groupe offert sans la portée groupe', SOC, '  if (memorise === CHOIX_GROUPE && accueil.groupe && accueil.societes.length > 1) return CHOIX_GROUPE;', '  if (memorise === CHOIX_GROUPE) return CHOIX_GROUPE;', VITEST),
 ('S2 choix affiché pour une seule société', SOC, '  if (accueil.societes.length < 2) return [];\n', '', VITEST),
 ('S3 vue groupe sur un écran d’une société', COQUE, '{demandeUneSociete(choix, pathname) ? <ChoixSocieteRequis /> : children}', '{children}', VITEST),
 ('S4 écran d’une société permis en vue groupe', SOC, "export const ECRANS_DU_GROUPE: readonly string[] = ['/', '/compte', '/societes'];", "export const ECRANS_DU_GROUPE: readonly string[] = ['/', '/compte', '/societes', '/ecritures'];", VITEST),
 ('W1 carte « À faire » sans lien vers la liste', ACC, "      href: '/ecritures?statut=BROUILLON',\n      ton:", "      ton:", VITEST),
 ('W2 intégrité en défaut sans alerte', ACC, "ton: etat === 'DEFAUT' || etat === 'SANS_CONTROLE' ? 'alerte'", "ton: etat === 'SANS_CONTROLE' ? 'alerte'", VITEST),
 ('W3 rôle principal mal choisi', NAV, '  const tries = [...roles].sort((a, b) => rang(a) - rang(b));', '  const tries = [...roles];', VITEST),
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

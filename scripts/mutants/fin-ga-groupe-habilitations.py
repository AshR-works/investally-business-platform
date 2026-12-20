"""Mutants du lot G-a (groupe Investally : rattachement et habilitations, D124, ADR-0025).

B* : garanties en base (G1, G2, H1 à H4). P* : périmètre et garde des routes. L* : listes filtrées. H* : gestion des habilitations.
Vérifiés par l'intégration (base jetable) ou par Jest. Usage : `python scripts/mutants/fin-ga-groupe-habilitations.py [B1 P1 …]`,
`DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
API = REPO / 'apps' / 'finance-api'
SQL = API / 'prisma' / 'migrations' / '20261221000000_ga_groupe_habilitations' / 'migration.sql'
REGLE = API / 'src' / 'modules' / 'identite' / 'domain' / 'perimetre.ts'
GARDE = API / 'src' / 'modules' / 'identite' / 'presentation' / 'protected.decorator.ts'
SERVICE_P = API / 'src' / 'modules' / 'identite' / 'application' / 'perimetre.service.ts'
PLAN = API / 'src' / 'modules' / 'plan-comptable' / 'presentation' / 'plan-comptable.controller.ts'
CTRL = API / 'src' / 'modules' / 'integrite' / 'presentation' / 'controles-chaine.controller.ts'
HAB = API / 'src' / 'modules' / 'societes' / 'domain' / 'habilitation.ts'
HREPO = API / 'src' / 'modules' / 'societes' / 'infrastructure' / 'prisma-habilitations.repository.ts'
ROLES = REPO / 'packages' / 'acces' / 'src' / 'roles.ts'
INTEG = ('node apps/finance-api/scripts/test-db.mjs --tests=groupe-habilitations.integration', REPO)
JEST = ('npx jest --runInBand --testPathIgnorePatterns integration', API)
ACCES = ('npx jest --runInBand', REPO / 'packages' / 'acces')

M = [
 ('B1 base : sa propre mère', SQL, "ADD CONSTRAINT dossier_pas_sa_propre_mere CHECK (societe_mere_id IS NULL OR societe_mere_id <> id);", "ADD CONSTRAINT dossier_pas_sa_propre_mere CHECK (true);", INTEG),
 ('B2 base : second niveau', SQL, "  IF mere_de_la_mere IS NOT NULL THEN", "  IF false THEN", INTEG),
 ('B3 base : mère rattachée à son tour', SQL, "  IF EXISTS (SELECT 1 FROM comptabilite.dossier d WHERE d.societe_mere_id = NEW.id) THEN", "  IF false THEN", INTEG),
 ('B4 base : portée incohérente', SQL, "CONSTRAINT habilitation_portee_societe CHECK ((portee = 'GROUPE') = (dossier_id IS NULL)),", "CONSTRAINT habilitation_portee_societe CHECK (true),", INTEG),
 ('B5 base : doublon actif', SQL, "CREATE UNIQUE INDEX habilitation_active_societe", "CREATE INDEX habilitation_active_societe", INTEG),
 ('B6 base : suppression', SQL, "  IF TG_OP = 'DELETE' THEN\n    RAISE", "  IF TG_OP = 'DELETE' THEN\n    RETURN OLD;\n    RAISE", INTEG),
 ('B7 base : retrait annulé', SQL, "  IF OLD.retiree_le IS NOT NULL THEN", "  IF false THEN", INTEG),
 ('P1 garde : société non vérifiée', GARDE, "UUID.test(dossierId) && !this.perimetres.couvre(perimetre, dossierId)", "UUID.test(dossierId) && false", INTEG),
 ('P2 règle : groupe pour tous', REGLE, "if (gereLeGroupe || habilitations.some((h) => h.portee === 'GROUPE')) return { groupe: true };", "return { groupe: true };", JEST),
 ('P3 règle : tête de groupe toujours ajoutée', REGLE, "new Set(societes.length > 0 ? societes : tetesDeGroupe)", "new Set([...societes, ...tetesDeGroupe])", JEST),
 ('P4 service : têtes de groupe oubliées sans habilitation', SERVICE_P, "habilitations.length > 0 ? [] : await this.source.tetesDeGroupe()", "[]", INTEG),
 ('P5 garde : identifiant mal formé jugé par le périmètre', GARDE, "dossierId !== undefined && UUID.test(dossierId) &&", "dossierId !== undefined &&", INTEG),
 ('L1 liste des sociétés non filtrée', PLAN, "return dansLePerimetre(perimetre, await this.service.dossiers(), (d) => d.id);", "return perimetre && (await this.service.dossiers());", INTEG),
 ('L2 contrôle lancé hors périmètre', CTRL, "if (!couvre(perimetre, dto.dossierId)) throw new DomainError('NOT_FOUND', 'Dossier introuvable');", "", INTEG),
 ('L3 alertes non filtrées', CTRL, "return dansLePerimetre(perimetre, await this.service.alertes(), (a) => a.dossierId);", "return perimetre && (await this.service.alertes());", INTEG),
 ('L4 liste des contrôles non filtrée', CTRL, "...(perimetre.groupe ? {} : { dossierIds: [...perimetre.societes] })", "...{}", INTEG),
 ('H1 auto-habilitation', HAB, "if (auteurId !== null && demande.personneId.toLowerCase() === auteurId.toLowerCase())", "if (false)", JEST),
 ('H2 doublon non détecté', HREPO, "    if (existante > 0) return null;\n", "", INTEG),
 ('H3 droit donné au responsable financier', ROLES, "    g('finance.taxes.manage', All),", "    g('finance.taxes.manage', All),\n    g('finance.companies.manage', All),", ACCES),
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

"""Mutants du lot R1a-2 (schéma comptable et garanties en base, D100) : montants, pièce validée intangible, équilibre,
numérotation sans trou, périodes et exercices, chaînage et contrôle d'intégrité, plan de comptes et journaux.

Les garanties vivent dans la migration SQL `r1a2_schema_comptable` : chaque mutant affaiblit UNE règle de cette migration,
puis la suite `comptabilite-garanties` est rejouée sur une base jetable neuve (la migration est appliquée telle que mutée).
Un mutant « tué » fait échouer au moins un test ; le fichier est toujours restauré.
Usage : `python scripts/mutants/r1a2-schema-comptable.py` (tous), `… G1 E2` (quelques-uns), `DRY=1 python …` (motifs uniques).
"""
from pathlib import Path
import os, subprocess, sys

REPO = Path(__file__).resolve().parents[2]
FIN = REPO / 'apps' / 'finance-api'
sql = FIN / 'prisma' / 'migrations' / '20261212000000_r1a2_schema_comptable' / 'migration.sql'

M = [
 # --- G1 montants
 ('G1 montant négatif ou débit et crédit sur une même ligne', "CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))", "CHECK (debit <> 0 OR credit <> 0)"),
 # --- G3 équilibre, validation par la base seulement
 ('E1 pièce déséquilibrée validée', "  IF total_debit <> total_credit THEN", "  IF false THEN"),
 ('E2 pièce d’une seule ligne validée', "IF nb_lignes < 2 THEN", "IF nb_lignes < 1 THEN"),
 ('E3 pièce insérée directement validée', "    IF NEW.statut <> 'BROUILLON' THEN\n      RAISE EXCEPTION 'pièce : une pièce naît", "    IF false THEN\n      RAISE EXCEPTION 'pièce : une pièce naît"),
 # --- G2 pièce validée intangible
 ('I1 pièce validée modifiable', "  IF OLD.statut = 'VALIDEE' THEN\n    RAISE EXCEPTION 'pièce validée intangible : modification", "  IF false THEN\n    RAISE EXCEPTION 'pièce validée intangible : modification"),
 ('I2 pièce validée supprimable', "    IF OLD.statut = 'VALIDEE' THEN\n      RAISE EXCEPTION 'pièce validée intangible : suppression", "    IF false THEN\n      RAISE EXCEPTION 'pièce validée intangible : suppression"),
 ('I3 lignes d’une pièce validée modifiables', "    IF statut_piece = 'VALIDEE' THEN", "    IF false THEN"),
 ('I4 ligne sortie d’une pièce validée (seule la pièce d’arrivée contrôlée)', "ELSE ARRAY[OLD.piece_id, NEW.piece_id] END LOOP", "ELSE ARRAY[NEW.piece_id] END LOOP"),
 ('I5 TRUNCATE des lignes permis', "CREATE TRIGGER ligne_sans_truncate BEFORE TRUNCATE ON comptabilite.ligne\n  FOR EACH STATEMENT EXECUTE FUNCTION comptabilite.refuser_truncate();\n", ""),
 # --- G4 numérotation
 ('N1 compteur réglable à volonté', " OR NEW.dernier_numero <> OLD.dernier_numero + 1) THEN", ") THEN"),
 ('N2 validations d’un dossier non sérialisées', "  PERFORM 1 FROM comptabilite.dossier WHERE id = NEW.dossier_id FOR UPDATE;\n  IF NEW.valide_par", "  IF NEW.valide_par"),
 ('N3 compteur supprimable', "  IF TG_OP = 'DELETE' THEN\n    RAISE EXCEPTION 'compteur de pièces : suppression", "  IF false THEN\n    RAISE EXCEPTION 'compteur de pièces : suppression"),
 ('N4 compteur qui démarre où l’on veut', "  IF TG_OP = 'INSERT' AND NEW.dernier_numero <> 1 THEN", "  IF false THEN"),
 # --- G5 périodes et exercices clos
 ('P1 validation dans une période close', "IF per.id IS NULL OR per.statut <> 'OUVERTE' THEN", "IF per.id IS NULL THEN"),
 ('P2 période close rouverte', "  IF OLD.statut = 'CLOSE' AND NEW.statut <> 'CLOSE' THEN", "  IF false THEN"),
 ('P3 exercice clos avec des périodes ouvertes', "    IF OLD.statut = 'OUVERT' AND NEW.statut = 'CLOS'\n       AND EXISTS", "    IF false\n       AND EXISTS"),
 ('P4 exercice clos rouvert', "    IF OLD.statut = 'CLOS' AND NEW.statut <> 'CLOS' THEN", "    IF false THEN"),
 ('P5 périodes non créées avec l’exercice', "CREATE TRIGGER exercice_periodes AFTER INSERT ON comptabilite.exercice\n  FOR EACH ROW EXECUTE FUNCTION comptabilite.creer_periodes();\n", ""),
 # --- G6 chaînage et contrôle d'intégrité
 ('H1 débit hors de l’empreinte', "concat_ws(':', l.rang::text, c.numero, coalesce(l.tiers_id::text, ''), l.debit::text, l.credit::text)", "concat_ws(':', l.rang::text, c.numero, coalesce(l.tiers_id::text, ''), l.credit::text)"),
 ('H2 empreinte non chaînée à la précédente', "      coalesce(encode(p_precedente, 'hex'), '')),\n    'UTF8'))", "      ''),\n    'UTF8'))"),
 ('H3 libellé hors de l’empreinte', "      p_date::text, p_libelle,\n", "      p_date::text,\n"),
 ('H4 empreinte calculée sur l’ancien libellé', "NEW.date_piece, NEW.libelle, NEW.empreinte_precedente);", "NEW.date_piece, OLD.libelle, NEW.empreinte_precedente);"),
 ('H5 chaînage sur la première pièce au lieu de la dernière', "ORDER BY rang_chaine DESC LIMIT 1;", "ORDER BY rang_chaine ASC LIMIT 1;"),
 ('H6 contrôle qui ignore le contenu', "    IF p.empreinte <> comptabilite.empreinte_piece(", "    IF false AND p.empreinte <> comptabilite.empreinte_piece("),
 ('H7 contrôle qui ignore le lien à la précédente', "    IF p.empreinte_precedente IS DISTINCT FROM precedente THEN", "    IF false THEN"),
 ('H8 contrôle qui ignore les trous de numérotation', "    IF p.nb <> p.dernier_numero OR p.maxi IS DISTINCT FROM p.dernier_numero THEN", "    IF false THEN"),
 # --- G7 exercices
 ('X1 trou permis entre deux exercices', "    IF derniere_fin IS NOT NULL AND NEW.debut <> derniere_fin + 1 THEN", "    IF derniere_fin IS NOT NULL AND NEW.debut <= derniere_fin THEN"),
 ('X2 trois exercices ouverts', "  IF NEW.statut = 'OUVERT' AND ouverts >= 2 THEN", "  IF NEW.statut = 'OUVERT' AND ouverts >= 3 THEN"),
 ('X3 dates d’un exercice modifiables', "    IF NEW.dossier_id <> OLD.dossier_id OR NEW.debut <> OLD.debut OR NEW.fin <> OLD.fin THEN", "    IF NEW.dossier_id <> OLD.dossier_id THEN"),
 ('X4 exercice qui naît clos', "    IF NEW.statut <> 'OUVERT' THEN\n      RAISE EXCEPTION 'exercice : un exercice naît", "    IF false THEN\n      RAISE EXCEPTION 'exercice : un exercice naît"),
 ('X5 pièce datée hors de son exercice', "  IF p.date_piece NOT BETWEEN e.debut AND e.fin THEN", "  IF false THEN"),
 # --- G8 plan de comptes, journaux, dossier
 ('K1 numéro de compte plus court que le dossier', "  IF length(NEW.numero) <> longueur THEN", "  IF length(NEW.numero) > longueur THEN"),
 ('K2 numéro de compte modifiable après mouvement', "  IF TG_OP = 'UPDATE' AND (NEW.numero <> OLD.numero OR NEW.dossier_id", "  IF TG_OP = 'UPDATE' AND (NEW.dossier_id"),
 ('K3 compte collectif sans tiers', "  IF c.collectif AND NEW.tiers_id IS NULL THEN", "  IF false THEN"),
 ('K4 compte d’un autre dossier', "  IF c.dossier_id <> dossier_piece THEN", "  IF false THEN"),
 ('K5 exercice d’un autre dossier', "  IF j.dossier_id <> p.dossier_id OR e.dossier_id <> p.dossier_id THEN", "  IF j.dossier_id <> p.dossier_id THEN"),
 ('K6 à-nouveaux saisis à la main', "  IF j.type = 'A_NOUVEAUX' AND p.origine NOT IN ('CLOTURE', 'REPRISE') THEN", "  IF false THEN"),
 ('K7 devise modifiable après la première écriture', "  IF (NEW.devise <> OLD.devise OR NEW.zone <> OLD.zone)\n     AND EXISTS", "  IF false\n     AND EXISTS"),
 ('K8 longueur des comptes modifiable', "  IF NEW.longueur_comptes <> OLD.longueur_comptes AND EXISTS", "  IF false AND EXISTS"),
 ('K9 compte inactif mouvementé', "              WHERE l.piece_id = NEW.id AND NOT c.actif) THEN", "              WHERE l.piece_id = NEW.id AND false) THEN"),
 ('K10 journal inactif mouvementé', "  IF NOT j.actif THEN", "  IF false THEN"),
 ('K11 contrepassation d’un brouillon', "AND dossier_id = NEW.dossier_id AND statut = 'VALIDEE') THEN", "AND dossier_id = NEW.dossier_id) THEN"),
 ('K12 devise sans rapport avec la zone', "(zone = 'CEMAC' AND devise = 'XAF') OR (zone = 'UEMOA' AND devise = 'XOF') OR zone = 'AUTRE'", "true"),
 ('K13 journal de trésorerie sans contrepartie', "CHECK (type NOT IN ('BANQUE', 'MOBILE_MONEY', 'CAISSE') OR compte_contrepartie_id IS NOT NULL)", "CHECK (true)"),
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
    proc = subprocess.run('node scripts/test-db.mjs --tests=comptabilite-garanties', cwd=str(FIN), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace', timeout=900, shell=True)
    out = proc.stdout
    assert 'Tests:' in out, 'exécution non concluante (migration mutée invalide ?) : ' + out[-600:]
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

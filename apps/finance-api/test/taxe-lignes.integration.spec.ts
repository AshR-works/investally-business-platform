import { Pool, PoolClient } from 'pg';
import { RoleCode } from '@investally/acces';
import { PlanComptableService } from '../src/modules/plan-comptable';
import { TaxesService } from '../src/modules/taxes';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const ACTEUR = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'test' };
/** Plan et classeur FICTIFS : jamais les fichiers du RAF dans le dépôt (D111). */
const PLAN = [
  'Numéro;Libellé',
  '443100;TVA facturée',
  '443200;TVA sur prestations',
  '445400;TVA sur services',
  '447200;AIR',
  '571000;Caisse',
  '604000;Prestations',
  '701000;Ventes',
].join('\n');
const CLASSEUR = [
  'Code;Libellé;Sens;Compte de taxe;Compte miroir;Taux principal;Centimes additionnels;Valable du;Valable au;Actif',
  'TVAC;TVA collectée;Vente;443100;;"18,5";0;01/01/2025;31/12/2025;Oui',
  'TVAC;TVA collectée;Vente;443100;;17,5;10;01/01/2026;;Oui',
  'TVAA;TVA autoliquidée;Pour compte;445400;443200;17,5;10;01/01/2026;;Oui',
  'AIR;Acompte sur impôt;Retenue;447200;;"5,5";0;01/01/2026;;Oui',
  'ANC;Ancien code;Vente;443100;;10;0;01/01/2020;;Non',
].join('\r\n');

/**
 * R1e-2a (D118, D120) : la taxe portée par les lignes d'écriture. Saisie et validation par l'API, garanties en base T6 à T8,
 * empreinte des pièces (G6) et contrepassation à la version d'origine.
 */
describeDb('Taxe portée par les lignes d’écriture (R1e-2a)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.95.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  interface Dossier {
    id: string;
    c: Record<string, string>;
    j: Record<string, string>;
    code: Record<string, string>;
  }
  /** Exercices 2025 et 2026 ouverts, plan et classeur fictifs, journaux VE et OD. */
  const nouveauDossier = async (): Promise<Dossier> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai taxe des lignes', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2025-01-01', '2025-12-31')`, [id]);
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    await t.get(PlanComptableService).importer({ dossierId: id, texte: PLAN, source: { nom: 'plan.csv', empreinte: 'e'.repeat(64) } }, ACTEUR);
    const bilan = await t.get(TaxesService).importer({ dossierId: id, texte: CLASSEUR, source: { nom: 'taxes.csv', empreinte: 'f'.repeat(64) } }, ACTEUR);
    expect(bilan.erreurs).toEqual([]);
    const c = Object.fromEntries(
      (await q(`SELECT numero, id FROM comptabilite.compte WHERE dossier_id = $1`, [id])).map((r) => [r.numero as string, r.id as string]),
    );
    const code = Object.fromEntries(
      (await q(`SELECT code, id FROM comptabilite.code_taxe WHERE dossier_id = $1`, [id])).map((r) => [r.code as string, r.id as string]),
    );
    const j: Record<string, string> = {};
    for (const [jc, type] of [
      ['VE', 'VENTES'],
      ['OD', 'OD'],
    ] as const)
      j[jc] = (await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, $2, $2, $3) RETURNING id`, [id, jc, type]))[0].id;
    return { id, c, j, code };
  };
  const version = async (d: Dossier, code: string, du: string) =>
    (await q(`SELECT id FROM comptabilite.code_taxe_version WHERE code_taxe_id = $1 AND valable_du = $2`, [d.code[code], du]))[0].id as string;
  const jeton = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), userId: user.id };
  };
  /** Vente au comptant de 100 000 F HT, TVA collectée sur la troisième ligne. */
  const vente = (d: Dossier, datePiece: string, taxe = 19250, base = 100000, code = 'TVAC') => ({
    journalId: d.j.VE,
    datePiece,
    libelle: 'Vente au comptant',
    lignes: [
      { compteId: d.c['571000'], debit: base + taxe, credit: 0 },
      { compteId: d.c['701000'], debit: 0, credit: base },
      { compteId: d.c['443100'], debit: 0, credit: taxe, taxe: { codeTaxeId: d.code[code], base } },
    ],
  });
  const url = (d: string, suite = '') => `/api/v1/dossiers/${d}${suite}`;
  const creer = (token: string, d: string, body: unknown) => api.call('POST', url(d, '/pieces'), { token, ip: ip(), body });
  const modifier = (token: string, d: string, piece: string, body: unknown) => api.call('PUT', url(d, `/pieces/${piece}`), { token, ip: ip(), body });
  const valider = (token: string, d: string, piece: string, v: string) =>
    api.call('POST', url(d, `/pieces/${piece}/validation`), { token, ip: ip(), body: { version: v } });
  const contrepasser = (token: string, d: string, piece: string, body: unknown) =>
    api.call('POST', url(d, `/pieces/${piece}/contrepassation`), { token, ip: ip(), body });
  const verifier = (d: Dossier) => q(`SELECT * FROM comptabilite.verifier_chaine($1)`, [d.id]);

  let dossier: Dossier;
  let saisie: { token: string; userId: string };
  let comptable: { token: string; userId: string };
  beforeAll(async () => {
    dossier = await nouveauDossier();
    saisie = await jeton([RoleCode.FinClerk]);
    comptable = await jeton([RoleCode.FinAccountant]);
  }, 60_000);

  it('saisie et validation : taxe rendue, audit, numéro, chaîne intacte ; version 2025 pour une pièce du 31/12/2025', async () => {
    const cree = await creer(saisie.token, dossier.id, vente(dossier, '2026-03-01'));
    expect(cree.status).toBe(201);
    expect(cree.body.anomalies).toEqual([]);
    expect(cree.body.lignes[2].taxe).toEqual({
      codeTaxeId: dossier.code.TVAC,
      code: 'TVAC',
      versionId: await version(dossier, 'TVAC', '2026-01-01'),
      taux: '19,25',
      base: 100000,
      montantAttendu: 19250,
    });
    expect(cree.body.lignes[0].taxe).toBeNull();
    const [audit] = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'CREATE'`, [cree.body.id]);
    expect(audit.new_value).toMatchObject({ lignes: 3, lignesDeTaxe: 1 });
    const valide = await valider(comptable.token, dossier.id, cree.body.id, cree.body.version);
    expect(valide.status).toBe(200);
    expect(valide.body.numero).toBe('VE-2026-000001');
    expect(await verifier(dossier)).toEqual([]);

    const decembre = await creer(saisie.token, dossier.id, vente(dossier, '2025-12-31', 18500));
    expect(decembre.body.lignes[2].taxe).toMatchObject({ taux: '18,5', montantAttendu: 18500, versionId: await version(dossier, 'TVAC', '2025-01-01') });
    expect((await valider(comptable.token, dossier.id, decembre.body.id, decembre.body.version)).status).toBe(200);
  });

  it('écart de plus d’un franc : anomalie et validation refusée (409) ; à un franc près : validée', async () => {
    const faux = await creer(saisie.token, dossier.id, vente(dossier, '2026-03-02', 19252));
    expect(faux.body.anomalies).toEqual(['Ligne 3 : taxe TVAC de 19252 F pour une base de 100000 F, 19250 F attendus (1 F d’écart au plus).']);
    const refus = await valider(comptable.token, dossier.id, faux.body.id, faux.body.version);
    expect(refus.status).toBe(409);
    expect(refus.body.detail).toContain('19250 F attendus');
    const proche = await creer(saisie.token, dossier.id, vente(dossier, '2026-03-02', 19251));
    expect(proche.body.anomalies).toEqual([]);
    expect((await valider(comptable.token, dossier.id, proche.body.id, proche.body.version)).status).toBe(200);
  });

  it('refus à la saisie (400) : compte hors du code, code inactif, aucun taux à la date', async () => {
    const horsCode = vente(dossier, '2026-03-03');
    horsCode.lignes[2].compteId = dossier.c['701000'];
    const r1 = await creer(saisie.token, dossier.id, horsCode);
    expect(r1.status).toBe(400);
    expect(r1.body.detail).toContain('Ligne 3 : le compte 701000 n’est ni le compte de taxe, ni le compte miroir, ni le compte d’attente du code TVAC.');
    const r2 = await creer(saisie.token, dossier.id, vente(dossier, '2026-03-03', 10000, 100000, 'ANC'));
    expect(r2.status).toBe(400);
    expect(r2.body.detail).toContain('Ligne 3 : le code de taxe ANC est inactif.');
    const air = vente(dossier, '2025-06-01', 5500);
    air.lignes[2] = { compteId: dossier.c['447200'], debit: 0, credit: 5500, taxe: { codeTaxeId: dossier.code.AIR, base: 100000 } };
    const r3 = await creer(saisie.token, dossier.id, air);
    expect(r3.status).toBe(400);
    expect(r3.body.detail).toContain('Ligne 3 : aucun taux du code AIR n’est valable le 01/06/2025.');
    const r4 = await creer(saisie.token, dossier.id, {
      ...vente(dossier, '2026-03-03'),
      lignes: [{ ...vente(dossier, '2026-03-03').lignes[2], taxe: { codeTaxeId: dossier.code.TVAC, base: 0 } }],
    });
    expect(r4.status).toBe(400);
  });

  it('T6 en base : code d’un autre dossier, compte hors du code, taxe incomplète', async () => {
    const autre = await nouveauDossier();
    const brouillon = await creer(saisie.token, dossier.id, vente(dossier, '2026-04-01'));
    const v26 = await version(dossier, 'TVAC', '2026-01-01');
    const vAutre = await version(autre, 'TVAC', '2026-01-01');
    const inserer = (compte: string, code: string, v: string | null, base: number | null) =>
      q(
        `INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, credit, code_taxe_id, code_taxe_version_id, base_taxe) VALUES ($1, 9, $2, 10, $3, $4, $5)`,
        [brouillon.body.id, compte, code, v, base],
      );
    await expect(inserer(dossier.c['443100'], autre.code.TVAC, vAutre, 100)).rejects.toThrow(/ligne 9 : code de taxe d'un autre dossier/);
    await expect(inserer(dossier.c['701000'], dossier.code.TVAC, v26, 100)).rejects.toThrow(
      /ligne 9 : le compte n'est ni le compte de taxe, ni le compte miroir, ni le compte d'attente du code TVAC/,
    );
    await expect(inserer(dossier.c['443100'], dossier.code.TVAC, v26, null)).rejects.toThrow(/ligne_taxe_complete/);
    await expect(inserer(dossier.c['443100'], dossier.code.TVAC, vAutre, 100)).rejects.toThrow(/ligne_version_taxe_fk/);
  });

  describe('T7 en base, à la validation', () => {
    const passer = async (piece: string) => {
      const c: PoolClient = await pool.connect();
      try {
        await c.query(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [piece]);
      } finally {
        c.release();
      }
    };
    const compteur = async () =>
      (await q(`SELECT coalesce(max(dernier_numero), 0)::int AS n FROM comptabilite.compteur_piece WHERE journal_id = $1`, [dossier.j.VE]))[0].n;

    it('version hors période, code inactif, montant faux : refus, aucun numéro attribué', async () => {
      const avant = await compteur();
      const p = (await creer(saisie.token, dossier.id, vente(dossier, '2026-05-01'))).body;
      await q(`UPDATE comptabilite.ligne SET code_taxe_version_id = $2 WHERE piece_id = $1 AND rang = 3`, [p.id, await version(dossier, 'TVAC', '2025-01-01')]);
      await expect(passer(p.id)).rejects.toThrow(/ligne 3 : la version du code TVAC n'est pas valable le 01\/05\/2026/);

      const p2 = (await creer(saisie.token, dossier.id, vente(dossier, '2026-05-02'))).body;
      await q(`UPDATE comptabilite.ligne SET code_taxe_id = $2, code_taxe_version_id = $3 WHERE piece_id = $1 AND rang = 3`, [
        p2.id,
        dossier.code.ANC,
        await version(dossier, 'ANC', '2020-01-01'),
      ]);
      await expect(passer(p2.id)).rejects.toThrow(/ligne 3 : code de taxe ANC inactif/);

      const p3 = (await creer(saisie.token, dossier.id, vente(dossier, '2026-05-03'))).body;
      await q(`UPDATE comptabilite.ligne SET credit = 19300 WHERE piece_id = $1 AND rang = 3`, [p3.id]);
      await q(`UPDATE comptabilite.ligne SET debit = 119300 WHERE piece_id = $1 AND rang = 1`, [p3.id]);
      await expect(passer(p3.id)).rejects.toThrow(/ligne 3 : taxe TVAC de 19300 F pour une base de 100000 F, 19250 F attendus à 1 F près/);

      expect(await compteur()).toBe(avant);
      expect(await q(`SELECT count(*)::int AS n FROM comptabilite.piece WHERE id = ANY($1) AND numero IS NOT NULL`, [[p.id, p2.id, p3.id]])).toEqual([
        { n: 0 },
      ]);
    });
  });

  it('T8 : une version appliquée ne se corrige plus, en base comme par l’import ; une nouvelle loi est acceptée', async () => {
    const v25 = await version(dossier, 'TVAC', '2025-01-01');
    await expect(q(`UPDATE comptabilite.code_taxe_version SET taux = 18 WHERE id = $1`, [v25])).rejects.toThrow(
      /code de taxe TVAC : version utilisée par une pièce validée, elle ne se corrige plus/,
    );
    await expect(q(`UPDATE comptabilite.code_taxe_version SET valable_au = '2025-12-30' WHERE id = $1`, [v25])).rejects.toThrow(
      /code de taxe TVAC : la fin de validité ne peut pas précéder le 31\/12\/2025/,
    );
    const import2 = (texte: string) =>
      t.get(TaxesService).importer({ dossierId: dossier.id, texte, source: { nom: 'taxes.csv', empreinte: 'a'.repeat(64) } }, ACTEUR);
    const corrige = await import2(CLASSEUR.replace('"18,5";0;01/01/2025', '18;0;01/01/2025'));
    expect(corrige.erreurs).toEqual([
      'Ligne 2 : la version du code TVAC du 2025-01-01 est appliquée par des pièces validées (jusqu’au 31/12/2025) : son taux ne se corrige plus ; ajoutez une nouvelle version datée',
    ]);
    expect((await q(`SELECT taux::text FROM comptabilite.code_taxe_version WHERE id = $1`, [v25]))[0].taux).toBe('18.5000');
    const loi2027 = await import2(
      CLASSEUR.replace('17,5;10;01/01/2026;;Oui', '17,5;10;01/01/2026;31/12/2026;Oui') + '\r\nTVAC;TVA collectée;Vente;443100;;20;0;01/01/2027;;Oui',
    );
    expect(loi2027.erreurs).toEqual([]);
    expect(loi2027).toMatchObject({ versionsCreees: 1, versionsModifiees: 1 });
  });

  describe('empreinte des pièces (G6)', () => {
    async function falsifier(sql: string, params: unknown[] = []): Promise<void> {
      const c: PoolClient = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query('SET LOCAL session_replication_role = replica');
        await c.query(sql, params);
        await c.query('COMMIT');
      } finally {
        c.release();
      }
    }

    it('une pièce sans taxe garde l’empreinte de l’ancienne formule ; une base falsifiée est détectée', async () => {
      const d = await nouveauDossier();
      const sansTaxe = {
        journalId: d.j.OD,
        datePiece: '2026-06-01',
        libelle: 'Achat de prestations',
        lignes: [
          { compteId: d.c['604000'], debit: 5000, credit: 0 },
          { compteId: d.c['571000'], debit: 0, credit: 5000 },
        ],
      };
      const p = (await creer(saisie.token, d.id, sansTaxe)).body;
      expect((await valider(comptable.token, d.id, p.id, p.version)).status).toBe(200);
      const [{ egal }] = await q(
        `SELECT p.empreinte = sha256(convert_to(concat_ws('|', p.dossier_id::text, p.journal_id::text, p.exercice_id::text, p.numero::text,
                  p.date_piece::text, p.libelle,
                  (SELECT string_agg(concat_ws(':', l.rang::text, c.numero, coalesce(l.tiers_id::text, ''), l.debit::text, l.credit::text), ';' ORDER BY l.rang)
                     FROM comptabilite.ligne l JOIN comptabilite.compte c ON c.id = l.compte_id WHERE l.piece_id = p.id),
                  coalesce(encode(p.empreinte_precedente, 'hex'), '')), 'UTF8')) AS egal
           FROM comptabilite.piece p WHERE p.id = $1`,
        [p.id],
      );
      expect(egal).toBe(true);

      const taxee = (await creer(saisie.token, d.id, vente(d, '2026-06-02'))).body;
      expect((await valider(comptable.token, d.id, taxee.id, taxee.version)).status).toBe(200);
      expect(await verifier(d)).toEqual([]);
      await falsifier(`UPDATE comptabilite.ligne SET base_taxe = 99999 WHERE piece_id = $1 AND rang = 3`, [taxee.id]);
      expect(await verifier(d)).toEqual([expect.objectContaining({ piece_id: taxee.id, anomalie: 'contenu modifié' })]);
    });
  });

  it('contrepassation en janvier 2026 d’une vente de décembre 2025 : version 2025 gardée, date modifiable, base figée', async () => {
    const d = await nouveauDossier();
    const origine = (await creer(saisie.token, d.id, vente(d, '2025-12-20', 18500))).body;
    expect((await valider(comptable.token, d.id, origine.id, origine.version)).status).toBe(200);
    const v25 = await version(d, 'TVAC', '2025-01-01');
    const cp = await contrepasser(saisie.token, d.id, origine.id, { datePiece: '2026-01-10' });
    expect(cp.status).toBe(201);
    expect(cp.body.lignes[2]).toMatchObject({ debit: 18500, credit: 0, taxe: { versionId: v25, taux: '18,5', base: 100000, montantAttendu: 18500 } });
    expect(cp.body.anomalies).toEqual([]);
    const lignes = cp.body.lignes.map((l: { compteId: string; debit: number; credit: number; taxe: { codeTaxeId: string; base: number } | null }) => ({
      compteId: l.compteId,
      debit: l.debit,
      credit: l.credit,
      taxe: l.taxe ? { codeTaxeId: l.taxe.codeTaxeId, base: l.taxe.base } : null,
    }));
    const corps = { journalId: d.j.VE, datePiece: '2026-01-12', libelle: cp.body.libelle, referenceJustificatif: cp.body.referenceJustificatif, lignes };
    const date = await modifier(saisie.token, d.id, cp.body.id, { ...corps, version: cp.body.version });
    expect(date.status).toBe(200);
    expect(date.body.lignes[2].taxe.versionId).toBe(v25);
    const autreBase = lignes.map((l: { taxe: unknown }, i: number) => (i === 2 ? { ...l, taxe: { codeTaxeId: d.code.TVAC, base: 99000 } } : l));
    const refus = await modifier(saisie.token, d.id, cp.body.id, { ...corps, lignes: autreBase, version: date.body.version });
    expect(refus.status).toBe(400);
    const valide = await valider(comptable.token, d.id, cp.body.id, date.body.version);
    expect(valide.status).toBe(200);
    expect(valide.body.numero).toBe('VE-2026-000001');
    expect(await verifier(d)).toEqual([]);
  });
});

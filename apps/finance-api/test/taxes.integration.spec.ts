import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { PlanComptableService } from '../src/modules/plan-comptable';
import { TaxesService } from '../src/modules/taxes';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;
const ACTEUR = { userId: null, sessionId: null, ipAddress: '127.0.0.1', device: 'test' };
const SOURCE = { nom: 'taxes-essai.csv', empreinte: 'f'.repeat(64) };
/** Plan et classeur FICTIFS : jamais les fichiers du RAF dans le dépôt (D111). */
const PLAN = ['Numéro;Libellé', '443100;TVA facturée', '443200;TVA sur prestations', '445200;TVA récupérable', '445400;TVA sur services', '447200;AIR'].join(
  '\n',
);
const CLASSEUR = [
  'Code;Libellé;Sens;Compte de taxe;Compte miroir;Taux principal;Centimes additionnels;Valable du;Valable au',
  'TVAC;TVA collectée;Vente;443100;;17,5;10;01/01/2026;',
  'TVAC;TVA collectée;Vente;443100;;"18,5";0;01/01/2025;31/12/2025',
  'TVAS;TVA autoliquidée;Pour compte;445400;443200;17,5;10;01/01/2026;',
  'AIR;Acompte sur impôt;Retenue;447200;;"5,5";0;01/01/2026;',
].join('\r\n');

/** R1e-1 (D118 option B, D119) : codes de taxe en base (T1 à T5), import par la commande du serveur, consultation (`finance.taxes.read`). */
describeDb('Codes de taxe (R1e-1)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.96.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
  const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

  beforeAll(async () => {
    ({ t, api } = await startRbacApp());
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  }, 60_000);
  afterAll(async () => {
    await pool?.end();
    await t?.close();
  });

  const nouveauDossier = async () => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai taxes', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    await t.get(PlanComptableService).importer({ dossierId: id, texte: PLAN, source: { nom: 'plan.csv', empreinte: 'e'.repeat(64) } }, ACTEUR);
    return id as string;
  };
  const importer = (dossierId: string, texte = CLASSEUR) => t.get(TaxesService).importer({ dossierId, texte, source: SOURCE }, ACTEUR);
  const compte = async (dossierId: string, numero: string) =>
    (await q(`SELECT id FROM comptabilite.compte WHERE dossier_id = $1 AND numero = $2`, [dossierId, numero]))[0].id as string;
  const code = async (dossierId: string, c: string) =>
    (await q(`SELECT id FROM comptabilite.code_taxe WHERE dossier_id = $1 AND code = $2`, [dossierId, c]))[0].id as string;
  const jeton = async (roles: RoleCode[]) => (await mfaSession(t, api, (await createUserWithRoles(t, roles)).email)).token;
  const get = (token: string, path: string) => api.call('GET', `/api/v1/dossiers${path}`, { token, ip: ip() });
  const nombre = async (table: string, dossierId: string) =>
    Number(
      (
        await q(
          table === 'code_taxe'
            ? `SELECT count(*) FROM comptabilite.code_taxe WHERE dossier_id = $1`
            : `SELECT count(*) FROM comptabilite.code_taxe_version v JOIN comptabilite.code_taxe c ON c.id = v.code_taxe_id WHERE c.dossier_id = $1`,
          [dossierId],
        )
      )[0].count,
    );

  describe('garanties en base', () => {
    let dossier: string;
    let autre: string;
    beforeAll(async () => {
      dossier = await nouveauDossier();
      autre = await nouveauDossier();
      await importer(dossier);
    });
    const inserer = async (valeurs: { compteTaxe: string; miroir?: string | null; attente?: string | null; sens?: string; code?: string }) =>
      q(
        `INSERT INTO comptabilite.code_taxe (dossier_id, code, libelle, sens, compte_taxe_id, compte_miroir_id, compte_attente_id)
         VALUES ($1, $2, 'essai', $3, $4, $5, $6)`,
        [dossier, valeurs.code ?? 'ESSAI', valeurs.sens ?? 'VENTE', valeurs.compteTaxe, valeurs.miroir ?? null, valeurs.attente ?? null],
      );

    it('T1 : refuse un compte d’un autre dossier, un compte d’attente égal au compte de taxe, une taxe pour compte sans miroir', async () => {
      await expect(inserer({ compteTaxe: await compte(autre, '443100') })).rejects.toThrow(/code_taxe_compte_taxe_fk/);
      const c4431 = await compte(dossier, '443100');
      await expect(inserer({ compteTaxe: c4431, attente: c4431 })).rejects.toThrow(/code_taxe_attente_distinct/);
      await expect(inserer({ compteTaxe: c4431, sens: 'POUR_COMPTE' })).rejects.toThrow(/code_taxe_miroir_pour_compte/);
    });

    it('T2 : un code ne se supprime pas ; son dossier et son code sont figés', async () => {
      const tvac = await code(dossier, 'TVAC');
      await expect(q(`DELETE FROM comptabilite.code_taxe WHERE id = $1`, [tvac])).rejects.toThrow(/code de taxe TVAC : il ne se supprime pas, il se désactive/);
      await expect(q(`UPDATE comptabilite.code_taxe SET code = 'AUTRE' WHERE id = $1`, [tvac])).rejects.toThrow(/code de taxe TVAC : dossier et code figés/);
      await q(`UPDATE comptabilite.code_taxe SET actif = false WHERE id = $1`, [tvac]);
      await q(`UPDATE comptabilite.code_taxe SET actif = true WHERE id = $1`, [tvac]);
    });

    it('T3 : refuse un taux au-delà de 100 % et une décomposition incohérente', async () => {
      const air = await code(dossier, 'AIR');
      await expect(
        q(`INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, valable_du, valable_au) VALUES ($1, 100.0001, '2020-01-01', '2020-12-31')`, [air]),
      ).rejects.toThrow(/code_taxe_version_taux_check/);
      await expect(
        q(
          `INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, taux_principal, taux_additionnel, valable_du, valable_au) VALUES ($1, 19, 17.5, 10, '2020-01-01', '2020-12-31')`,
          [air],
        ),
      ).rejects.toThrow(/code_taxe_version_decomposition/);
    });

    it('T4 : refuse deux versions valables le même jour, et une fin avant le début avec un message clair', async () => {
      const tvac = await code(dossier, 'TVAC');
      await expect(q(`INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, valable_du) VALUES ($1, 20, '2025-06-01')`, [tvac])).rejects.toThrow(
        /code de taxe TVAC : deux versions ne peuvent pas être valables le même jour/,
      );
      await expect(
        q(`UPDATE comptabilite.code_taxe_version SET valable_au = '2024-12-31' WHERE code_taxe_id = $1 AND valable_du = '2025-01-01'`, [tvac]),
      ).rejects.toThrow(/version de taxe : la fin de validité précède le début/);
    });

    it('T5 : une version ne se supprime pas et reste rattachée à son code', async () => {
      const [v] = await q(`SELECT v.id FROM comptabilite.code_taxe_version v WHERE v.code_taxe_id = $1`, [await code(dossier, 'AIR')]);
      await expect(q(`DELETE FROM comptabilite.code_taxe_version WHERE id = $1`, [v.id])).rejects.toThrow(/version de taxe : elle ne se supprime pas/);
      await expect(q(`UPDATE comptabilite.code_taxe_version SET code_taxe_id = $2 WHERE id = $1`, [v.id, await code(dossier, 'TVAC')])).rejects.toThrow(
        /version de taxe : rattachée à son code pour toujours/,
      );
    });
  });

  describe('import par la commande du serveur', () => {
    it('importe tout le classeur, audité sans son contenu ; un second import identique ne change rien', async () => {
      const dossier = await nouveauDossier();
      expect(await importer(dossier)).toEqual({
        dossierId: dossier,
        codesCrees: 3,
        codesModifies: 0,
        versionsCreees: 4,
        versionsModifiees: 0,
        inchanges: 0,
        absents: [],
        erreurs: [],
      });
      expect(
        await q(
          `SELECT c.code, v.taux::text, v.taux_principal::text, v.valable_du::text, v.valable_au::text FROM comptabilite.code_taxe_version v
             JOIN comptabilite.code_taxe c ON c.id = v.code_taxe_id WHERE c.dossier_id = $1 ORDER BY c.code, v.valable_du`,
          [dossier],
        ),
      ).toEqual([
        { code: 'AIR', taux: '5.5000', taux_principal: '5.5000', valable_du: '2026-01-01', valable_au: null },
        { code: 'TVAC', taux: '18.5000', taux_principal: '18.5000', valable_du: '2025-01-01', valable_au: '2025-12-31' },
        { code: 'TVAC', taux: '19.2500', taux_principal: '17.5000', valable_du: '2026-01-01', valable_au: null },
        { code: 'TVAS', taux: '19.2500', taux_principal: '17.5000', valable_du: '2026-01-01', valable_au: null },
      ]);
      const [audit] = await q(`SELECT action, entity_type, new_value FROM audit.audit_logs WHERE entity_id = $1 AND entity_type = 'CodesTaxe'`, [dossier]);
      expect(audit).toMatchObject({ action: 'UPDATE', entity_type: 'CodesTaxe' });
      expect(audit.new_value).toEqual({
        fichier: 'taxes-essai.csv',
        empreinte: 'f'.repeat(64),
        codesCrees: 3,
        codesModifies: 0,
        versionsCreees: 4,
        versionsModifiees: 0,
        inchanges: 0,
        absents: 0,
      });
      expect(JSON.stringify(audit.new_value)).not.toMatch(/TVA|19|447200/);
      expect(await importer(dossier)).toMatchObject({ codesCrees: 0, codesModifies: 0, versionsCreees: 0, versionsModifiees: 0, inchanges: 3 });
    });

    it('tout ou rien : une erreur de lecture ou un refus et rien n’est écrit', async () => {
      const dossier = await nouveauDossier();
      const lecture = await importer(dossier, `${CLASSEUR}\r\nBAD;faux;Vente;443100;;101;0;01/01/2026;`);
      expect(lecture.erreurs).toEqual(['Ligne 6 : taux principal et centimes additionnels : deux pourcentages de 0 à 100, quatre décimales au plus']);
      const refus = await importer(dossier, `${CLASSEUR}\r\nNEUF;inconnu;Vente;443999;;5;0;01/01/2026;`);
      expect(refus.erreurs).toEqual(['Ligne 6 : le compte de taxe 443999 du code NEUF n’existe pas dans le plan du dossier']);
      expect([await nombre('code_taxe', dossier), await nombre('code_taxe_version', dossier)]).toEqual([0, 0]);
      expect(await q(`SELECT 1 FROM audit.audit_logs WHERE entity_id = $1 AND entity_type = 'CodesTaxe'`, [dossier])).toEqual([]);
    });

    it('met à jour un code, ajoute la loi suivante, ne supprime rien ; refuse de recouvrir une version enregistrée', async () => {
      const dossier = await nouveauDossier();
      await importer(dossier);
      const loi2027 = [
        'Code;Libellé;Sens;Compte de taxe;Taux;Valable du;Valable au;Actif',
        'AIR;Acompte sur impôt;Retenue;447200;5,5;01/01/2026;31/12/2026;non',
        'AIR;Acompte sur impôt;Retenue;447200;"2,2";01/01/2027;;non',
      ].join('\n');
      expect(await importer(dossier, loi2027)).toMatchObject({
        codesModifies: 1,
        versionsCreees: 1,
        versionsModifiees: 1,
        absents: ['TVAC', 'TVAS'],
        erreurs: [],
      });
      expect(await nombre('code_taxe', dossier)).toBe(3);
      const recouvrement = ['Code;Libellé;Sens;Compte de taxe;Taux;Valable du', 'AIR;Acompte sur impôt;Retenue;447200;3;01/06/2026'].join('\n');
      expect((await importer(dossier, recouvrement)).erreurs[0]).toMatch(/recouvre la version enregistrée du 2026-01-01/);
    });

    it('dossier inconnu : 404', async () => {
      await expect(importer('00000000-0000-4000-8000-000000000000')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('consultation (finance.taxes.read)', () => {
    let dossier: string;
    beforeAll(async () => {
      dossier = await nouveauDossier();
      await importer(dossier);
    });

    it('les huit rôles Finance lisent les codes, avec le taux en vigueur à la date demandée', async () => {
      for (const role of ROLES_FINANCE) expect([role, (await get(await jeton([role]), `/${dossier}/taxes`)).status]).toEqual([role, 200]);
      const token = await jeton([RoleCode.FinViewer]);
      const au2025 = await get(token, `/${dossier}/taxes?date=2025-12-31`);
      expect(au2025.body.map((c: { code: string; tauxEnVigueur: string | null }) => [c.code, c.tauxEnVigueur])).toEqual([
        ['AIR', null],
        ['TVAC', '18,5'],
        ['TVAS', null],
      ]);
      const au2026 = await get(token, `/${dossier}/taxes?date=2026-01-01`);
      const tvas = au2026.body.find((c: { code: string }) => c.code === 'TVAS');
      expect(tvas).toEqual({
        id: expect.any(String),
        code: 'TVAS',
        libelle: 'TVA autoliquidée',
        sens: 'POUR_COMPTE',
        compteTaxe: { numero: '445400', libelle: 'TVA sur services' },
        compteMiroir: { numero: '443200', libelle: 'TVA sur prestations' },
        compteAttente: null,
        exigibilite: null,
        prixTtc: false,
        rubrique: null,
        actif: true,
        tauxEnVigueur: '19,25',
        versions: [{ id: expect.any(String), taux: '19,25', tauxPrincipal: '17,5', tauxAdditionnel: '10', valableDu: '2026-01-01', valableAu: null }],
      });
    });

    it('refus : 403 sans le droit (administrateur des comptes, RH), 400 sur une date invalide, 404 dossier inconnu', async () => {
      expect((await get(await jeton([RoleCode.AccountsAdmin]), `/${dossier}/taxes`)).status).toBe(403);
      expect((await get(await jeton([RoleCode.Hr]), `/${dossier}/taxes`)).status).toBe(403);
      const token = await jeton([RoleCode.FinClerk]);
      expect((await get(token, `/${dossier}/taxes?date=17/12/2026`)).status).toBe(400);
      expect((await get(token, `/${dossier}/taxes?date=2026-02-30`)).status).toBe(400);
      expect((await get(token, '/00000000-0000-4000-8000-000000000000/taxes')).status).toBe(404);
    });
  });
});

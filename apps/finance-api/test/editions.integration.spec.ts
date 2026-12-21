import ExcelJS from 'exceljs';
import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/** R1d : éditions comptables (balance générale, grand livre, journal) et export CSV tracé ; pièces validées seulement. */
describeDb('Éditions comptables (R1d)', () => {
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

  interface Dossier {
    id: string;
    exercice: string;
    c: Record<string, string>;
    j: Record<string, string>;
  }

  /** Dossier fictif, exercice 2026 ; pièces validées par SQL (validateur distinct de l'auteur, G9). */
  const nouveauDossier = async (): Promise<Dossier> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai éditions', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    const [{ id: exercice }] = await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31') RETURNING id`, [id]);
    const c: Record<string, string> = {};
    for (const [numero, libelle] of [
      ['101000', 'Capital'],
      ['521000', 'Banque'],
      ['605000', '=HYPERLINK("http://exemple.invalid")'],
      ['701000', 'Ventes'],
    ]) {
      c[numero] = (await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, $2, $3) RETURNING id`, [id, numero, libelle]))[0].id;
    }
    const j: Record<string, string> = {};
    for (const [code, type, contrepartie] of [
      ['BQ1', 'BANQUE', c['521000']],
      ['OD', 'OD', null],
    ] as const) {
      j[code] = (
        await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type, compte_contrepartie_id) VALUES ($1, $2, $2, $3, $4) RETURNING id`, [
          id,
          code,
          type,
          contrepartie,
        ])
      )[0].id;
    }
    return { id, exercice, c, j };
  };

  const piece = async (d: Dossier, journal: string, date: string, libelle: string, lignes: [string, number, number][], valider = true) => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par) VALUES ($1, $2, $3, $4, $5, gen_random_uuid()) RETURNING id`,
      [d.id, d.j[journal], d.exercice, date, libelle],
    );
    let rang = 1;
    for (const [compte, debit, credit] of lignes)
      await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit, credit) VALUES ($1, $2, $3, $4, $5)`, [
        id,
        rang++,
        d.c[compte],
        debit,
        credit,
      ]);
    if (valider) await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [id]);
    return id as string;
  };

  /** Octobre : apport 1 000 000 ; novembre : achat 300 000, vente 500 000 ; un brouillon de novembre, hors éditions. */
  const jeu = async () => {
    const d = await nouveauDossier();
    await piece(d, 'BQ1', '2026-10-15', 'Apport en capital', [
      ['521000', 1_000_000, 0],
      ['101000', 0, 1_000_000],
    ]);
    await piece(d, 'BQ1', '2026-11-20', 'Vente comptant', [
      ['521000', 500_000, 0],
      ['701000', 0, 500_000],
    ]);
    await piece(d, 'BQ1', '2026-11-05', 'Achat de fournitures', [
      ['605000', 300_000, 0],
      ['521000', 0, 300_000],
    ]);
    await piece(
      d,
      'OD',
      '2026-11-25',
      'Brouillon non validé',
      [
        ['605000', 999, 0],
        ['101000', 0, 999],
      ],
      false,
    );
    return d;
  };

  const jeton = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), userId: user.id };
  };
  const edition = (token: string | undefined, d: Dossier | { id: string; exercice: string }, nom: string, filtres: Record<string, string> = {}) => {
    const qs = new URLSearchParams({ exercice: d.exercice, du: '2026-11-01', au: '2026-11-30', ...filtres });
    return api.call('GET', `/api/v1/dossiers/${d.id}/editions/${nom}?${qs.toString()}`, { token, ip: ip() });
  };

  it('balance de novembre : antérieur, période, soldes d’un seul côté, deux totaux, équilibre ; brouillon exclu', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinViewer]);
    const res = await edition(token, d, 'balance');
    expect(res.status).toBe(200);
    expect(
      res.body.lignes.map(
        (l: {
          numero: string;
          anterieur: { debit: number; credit: number };
          periode: { debit: number; credit: number };
          soldeDebiteur: number;
          soldeCrediteur: number;
        }) => [l.numero, l.anterieur.debit, l.anterieur.credit, l.periode.debit, l.periode.credit, l.soldeDebiteur, l.soldeCrediteur],
      ),
    ).toEqual([
      ['101000', 0, 1_000_000, 0, 0, 0, 1_000_000],
      ['521000', 1_000_000, 0, 500_000, 300_000, 1_200_000, 0],
      ['605000', 0, 0, 300_000, 0, 300_000, 0],
      ['701000', 0, 0, 0, 500_000, 0, 500_000],
    ]);
    expect(res.body.totaux).toEqual({
      anterieur: { debit: 1_000_000, credit: 1_000_000 },
      periode: { debit: 800_000, credit: 800_000 },
      soldesDebiteurs: 1_500_000,
      soldesCrediteurs: 1_500_000,
      soldeNet: 0,
    });
    expect(res.body.equilibree).toBe(true);
    const classe5 = await edition(token, d, 'balance', { classe: '5' });
    expect(classe5.body.lignes.map((l: { numero: string }) => l.numero)).toEqual(['521000']);
    // Octobre seul : la vente et l'achat de novembre n'existent pas encore.
    const octobre = await edition(token, d, 'balance', { du: '2026-10-01', au: '2026-10-31' });
    expect(octobre.body.totaux.periode).toEqual({ debit: 1_000_000, credit: 1_000_000 });
  });

  it('grand livre : report d’octobre, lignes de novembre dans l’ordre, solde progressif ; plage de comptes', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinClerk]);
    const res = await edition(token, d, 'grand-livre');
    expect(res.status).toBe(200);
    const banque = res.body.comptes.find((c: { numero: string }) => c.numero === '521000');
    expect(banque.report).toEqual({ debit: 1_000_000, credit: 0 });
    expect(banque.lignes.map((l: { numeroPiece: string; datePiece: string; solde: number }) => [l.numeroPiece, l.datePiece, l.solde])).toEqual([
      ['BQ1-2026-000003', '2026-11-05', 700_000],
      ['BQ1-2026-000002', '2026-11-20', 1_200_000],
    ]);
    expect(banque.soldeFinal).toEqual({ debiteur: 1_200_000, crediteur: 0 });
    expect(res.body.comptes.find((c: { numero: string }) => c.numero === '101000')).toMatchObject({ lignes: [], soldeFinal: { crediteur: 1_000_000 } });
    expect(res.body.totalPeriode).toEqual({ debit: 800_000, credit: 800_000 });
    const plage = await edition(token, d, 'grand-livre', { compteDe: '5', compteA: '6' });
    expect(plage.body.comptes.map((c: { numero: string }) => c.numero)).toEqual(['521000', '605000']);
  });

  it('journal : pièces validées de la période par journal et numéro, totaux équilibrés ; filtre par journal', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinRequester]);
    const res = await edition(token, d, 'journal');
    expect(res.status).toBe(200);
    expect(res.body.pieces.map((p: { numero: string; libelle: string }) => [p.numero, p.libelle])).toEqual([
      ['BQ1-2026-000002', 'Vente comptant'],
      ['BQ1-2026-000003', 'Achat de fournitures'],
    ]);
    expect(res.body.parJournal).toEqual([{ journal: 'BQ1', pieces: 2, total: { debit: 800_000, credit: 800_000 } }]);
    expect(res.body.equilibre).toBe(true);
    expect((await edition(token, d, 'journal', { journal: d.j.OD })).body.pieces).toEqual([]);
  });

  it('export CSV : tableur français, totaux, formules neutralisées, une ligne d’audit « EXPORT »', async () => {
    const d = await jeu();
    const { token, userId } = await jeton([RoleCode.FinAccountant]);
    const res = await edition(token, d, 'balance/csv');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="finance-balance-2026-11-01-au-2026-11-30.csv"');
    const texte = res.bytes.toString('utf8');
    expect(texte.charCodeAt(0)).toBe(0xfeff);
    const lignes = texte.slice(1).trimEnd().split('\r\n');
    expect(lignes[0]).toBe('Compte;Intitulé;Antérieur débit;Antérieur crédit;Période débit;Période crédit;Solde débiteur;Solde créditeur');
    expect(lignes).toContain(`605000;"'=HYPERLINK(""http://exemple.invalid"")";0;0;300000;0;300000;0`);
    expect(lignes).toContain(';Total général;1000000;1000000;800000;800000;1500000;1500000');
    const gl = await edition(token, d, 'grand-livre/csv');
    expect(gl.bytes.toString('utf8')).toContain('521000;Banque;2026-11-01;;;Report des mouvements antérieurs;1000000;0;1000000;0');
    const jl = await edition(token, d, 'journal/csv');
    expect(jl.bytes.toString('utf8')).toContain(';;;Total général;;;;800000;800000');
    const audit = await q(`SELECT user_id, entity_type, new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT' ORDER BY created_at`, [
      d.id,
    ]);
    expect(audit.map((a) => a.new_value.edition)).toEqual(['balance', 'grand-livre', 'journal']);
    expect(audit.map((a) => a.new_value.format)).toEqual(['CSV', 'CSV', 'CSV']);
    expect(audit[0]).toMatchObject({ user_id: userId, entity_type: 'Edition' });
    expect(audit[0].new_value).toMatchObject({ format: 'CSV', du: '2026-11-01', au: '2026-11-30', lignes: 4 });
  });

  it('export PDF (R1d-2, D112) : A4 paysage, nom daté, audit « PDF »', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinManager]);
    const res = await edition(token, d, 'grand-livre/pdf');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="finance-grand-livre-2026-11-01-au-2026-11-30.pdf"');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.bytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(res.bytes.toString('latin1')).toMatch(/\/MediaBox \[0 0 841\.89 595\.28\]/);
    const [audit] = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT'`, [d.id]);
    expect(audit.new_value).toMatchObject({ edition: 'grand-livre', format: 'PDF', lignes: 4 });
  });

  it('export Excel (R1d-2, D112) : nombres typés, totaux, formule restée texte, audit « XLSX »', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinController]);
    const res = await edition(token, d, 'balance/xlsx');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="finance-balance-2026-11-01-au-2026-11-30.xlsx"');
    const classeur = new ExcelJS.Workbook();
    await classeur.xlsx.load(new Uint8Array(res.bytes).buffer as ArrayBuffer);
    const feuille = classeur.getWorksheet('Balance générale')!;
    expect(feuille.getCell('A2').value).toBe('Essai éditions · du 01/11/2026 au 30/11/2026 · pièces validées seulement · montants en XAF');
    const lignes = Array.from({ length: 6 }, (_, i) => feuille.getRow(7 + i).values as unknown[]);
    expect(lignes[2]).toEqual([undefined, '605000', '=HYPERLINK("http://exemple.invalid")', 0, 0, 300000, 0, 300000, 0]);
    expect(feuille.getCell('B9').type).toBe(ExcelJS.ValueType.String);
    expect(lignes[4]).toEqual([undefined, undefined, 'Total général', 1000000, 1000000, 800000, 800000, 1500000, 1500000]);
    const [audit] = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT'`, [d.id]);
    expect(audit.new_value).toMatchObject({ edition: 'balance', format: 'XLSX', lignes: 4 });
  });

  it('droits : les huit rôles consultent ; comptable, responsable financier et contrôleur exportent (défauts à confirmer)', async () => {
    const d = await jeu();
    const exportent = [RoleCode.FinAccountant, RoleCode.FinManager, RoleCode.FinController];
    for (const role of [...ROLES_FINANCE]) {
      const { token } = await jeton([role]);
      expect([role, (await edition(token, d, 'balance')).status]).toEqual([role, 200]);
      expect([role, (await edition(token, d, 'journal/csv')).status]).toEqual([role, exportent.includes(role) ? 200 : 403]);
      expect([role, (await edition(token, d, 'journal/pdf')).status]).toEqual([role, exportent.includes(role) ? 200 : 403]);
    }
  });

  it('400 période hors exercice ou inversée, édition inconnue ; 404 dossier ou exercice d’un autre dossier ; 401 ; 403 sans rôle Finance', async () => {
    const d = await jeu();
    const autre = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinAccountant]);
    expect((await edition(token, d, 'balance', { du: '2025-12-01' })).status).toBe(400);
    expect((await edition(token, d, 'balance', { du: '2026-12-01' })).status).toBe(400);
    expect((await edition(token, d, 'balance', { classe: '0' })).status).toBe(400);
    expect((await edition(token, d, 'inventaire/csv')).status).toBe(400);
    expect((await edition(token, d, 'balance/docx')).status).toBe(400);
    expect((await edition(token, { id: d.id, exercice: autre.exercice }, 'balance/pdf')).status).toBe(404);
    expect((await edition(token, { id: d.id, exercice: autre.exercice }, 'balance')).status).toBe(404);
    expect((await edition(token, { id: '00000000-0000-4000-8000-000000000000', exercice: d.exercice }, 'balance')).status).toBe(404);
    expect((await edition(undefined, d, 'balance')).status).toBe(401);
    const { token: rh } = await jeton([RoleCode.Hr]);
    expect((await edition(rh, d, 'balance')).status).toBe(403);
    expect(await q(`SELECT count(*)::int AS n FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT'`, [d.id])).toEqual([{ n: 0 }]);
  });

  it('édition provisoire (D128) : brouillons compris sur demande, marqués, comptés ; sinon signalés ; ceux d’un autre dossier jamais', async () => {
    const d = await jeu();
    await jeu(); // un autre dossier et son brouillon : jamais comptés ici
    const { token } = await jeton([RoleCode.FinViewer]);
    const normale = (await edition(token, d, 'balance')).body;
    expect(normale).toMatchObject({ provisoire: false, brouillons: 1, totaux: { periode: { debit: 800_000, credit: 800_000 } } });
    const b = await edition(token, d, 'balance', { provisoire: 'true' });
    expect(b.status).toBe(200);
    expect(b.body).toMatchObject({ provisoire: true, brouillons: 1, equilibree: true, totaux: { periode: { debit: 800_999, credit: 800_999 } } });
    expect(b.body.lignes.find((l: { numero: string }) => l.numero === '605000').periode).toEqual({ debit: 300_999, credit: 0 });
    expect((await edition(token, d, 'balance', { provisoire: 'false' })).body.totaux).toEqual(normale.totaux);
    const gl = (await edition(token, d, 'grand-livre', { provisoire: 'true', compteDe: '605', compteA: '605' })).body;
    expect(gl.comptes[0].lignes.map((l: { numeroPiece: string; brouillon?: boolean; solde: number }) => [l.numeroPiece, !!l.brouillon, l.solde])).toEqual([
      ['BQ1-2026-000003', false, 300_000],
      ['Brouillon', true, 300_999],
    ]);
    const j = (await edition(token, d, 'journal', { provisoire: 'true' })).body;
    expect(j.pieces.map((p: { journal: string; numero: string; brouillon?: boolean }) => [p.journal, p.numero, !!p.brouillon])).toEqual([
      ['BQ1', 'BQ1-2026-000002', false],
      ['BQ1', 'BQ1-2026-000003', false],
      ['OD', 'Brouillon', true],
    ]);
    expect(j.pieces[2].id).toEqual(expect.any(String));
    expect((await edition(token, d, 'journal', { provisoire: 'true', journal: d.j.BQ1 })).body).toMatchObject({ brouillons: 0 });
    expect((await edition(token, d, 'journal', { provisoire: 'true', journal: d.j.OD })).body).toMatchObject({ brouillons: 1 });
    // Avant la date du brouillon, rien à compter ni à ajouter.
    expect((await edition(token, d, 'journal', { provisoire: 'true', au: '2026-11-24' })).body).toMatchObject({ brouillons: 0 });
    expect((await edition(token, d, 'balance', { provisoire: 'oui' })).status).toBe(400);
  });

  it('édition provisoire : un brouillon déséquilibré rend la balance et le journal provisoires déséquilibrés, pas l’édition normale', async () => {
    const d = await jeu();
    await piece(d, 'OD', '2026-11-26', 'Brouillon déséquilibré', [['605000', 50, 0]], false);
    const { token } = await jeton([RoleCode.FinAccountant]);
    expect((await edition(token, d, 'balance')).body).toMatchObject({ equilibree: true, brouillons: 2 });
    expect((await edition(token, d, 'balance', { provisoire: 'true' })).body).toMatchObject({ equilibree: false, brouillons: 2 });
    expect((await edition(token, d, 'journal', { provisoire: 'true' })).body.equilibre).toBe(false);
  });

  it('exports provisoires : « provisoire » dans le nom et le titre, brouillons dans les lignes, mention en tête du classeur, audit', async () => {
    const d = await jeu();
    const { token } = await jeton([RoleCode.FinManager]);
    const nom = (r: { headers: Headers }) => r.headers.get('content-disposition');
    const csv = await edition(token, d, 'journal/csv', { provisoire: 'true' });
    expect(nom(csv)).toBe('attachment; filename="finance-journal-provisoire-2026-11-01-au-2026-11-30.csv"');
    expect(csv.bytes.toString('utf8')).toContain('Brouillon');
    const pdf = await edition(token, d, 'grand-livre/pdf', { provisoire: 'true' });
    expect(nom(pdf)).toBe('attachment; filename="finance-grand-livre-provisoire-2026-11-01-au-2026-11-30.pdf"');
    const xlsx = await edition(token, d, 'balance/xlsx', { provisoire: 'true' });
    expect(nom(xlsx)).toBe('attachment; filename="finance-balance-provisoire-2026-11-01-au-2026-11-30.xlsx"');
    const classeur = new ExcelJS.Workbook();
    await classeur.xlsx.load(new Uint8Array(xlsx.bytes).buffer as ArrayBuffer);
    const feuille = classeur.getWorksheet('Balance générale provisoire')!;
    expect(feuille.getCell('A1').value).toBe('Balance générale provisoire');
    expect(feuille.getCell('A2').value).toBe('Essai éditions · du 01/11/2026 au 30/11/2026 · pièces validées et 1 brouillon · montants en XAF');
    expect(String(feuille.getCell('A4').value)).toMatch(/^PROVISOIRE : comprend des brouillons non validés/);
    const audit = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT' ORDER BY created_at`, [d.id]);
    expect(audit.map((a) => [a.new_value.edition, a.new_value.provisoire, a.new_value.brouillons])).toEqual([
      ['journal', true, 1],
      ['grand-livre', true, 1],
      ['balance', true, 1],
    ]);
    // Export normal : ni « provisoire » dans le nom, ni dans l'audit.
    const normal = await edition(token, d, 'balance/csv');
    expect(nom(normal)).toBe('attachment; filename="finance-balance-2026-11-01-au-2026-11-30.csv"');
    const [dernier] = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT' ORDER BY created_at DESC LIMIT 1`, [d.id]);
    expect(dernier.new_value.provisoire).toBeUndefined();
  });

  it('édition provisoire, droits (D128) : ouverte aux huit rôles qui lisent les éditions ; export provisoire aux mêmes trois rôles ; 401', async () => {
    const d = await jeu();
    const exportent = [RoleCode.FinAccountant, RoleCode.FinManager, RoleCode.FinController];
    for (const role of [...ROLES_FINANCE]) {
      const { token } = await jeton([role]);
      expect([role, (await edition(token, d, 'journal', { provisoire: 'true' })).status]).toEqual([role, 200]);
      expect([role, (await edition(token, d, 'balance/xlsx', { provisoire: 'true' })).status]).toEqual([role, exportent.includes(role) ? 200 : 403]);
    }
    expect((await edition(undefined, d, 'balance', { provisoire: 'true' })).status).toBe(401);
    const { token: rh } = await jeton([RoleCode.Hr]);
    expect((await edition(rh, d, 'balance', { provisoire: 'true' })).status).toBe(403);
  });

  /** R1g : comptes du plan sans mouvement (un actif de racine 60 qui nomme la racine, un inactif jamais montré). */
  const jeuR1g = async () => {
    const d = await jeu();
    for (const [numero, libelle, actif] of [
      ['600000', 'Achats et variations de stocks', true],
      ['601000', 'Achats de marchandises', true],
      ['609000', 'Compte fermé', false],
    ] as const)
      await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle, actif) VALUES ($1, $2, $3, $4)`, [d.id, numero, libelle, actif]);
    return d;
  };
  type LigneB = { numero: string; libelle: string; genre?: string; soldeDebiteur: number; soldeCrediteur: number };

  it('balance, compléments (R1g, D133) : comptes sans mouvement sur demande, sous-totaux, regroupée ; totaux inchangés', async () => {
    const d = await jeuR1g();
    const { token } = await jeton([RoleCode.FinViewer]);
    const base = (await edition(token, d, 'balance')).body;
    expect(base).toMatchObject({ niveau: 'comptes', sansMouvement: false });
    expect(base.lignes.map((l: LigneB) => l.numero)).toEqual(['101000', '521000', '605000', '701000']);

    const avec = (await edition(token, d, 'balance', { sansMouvement: 'true' })).body;
    expect(avec.lignes.map((l: LigneB) => l.numero)).toEqual(['101000', '521000', '600000', '601000', '605000', '701000']);
    expect(avec.lignes.find((l: LigneB) => l.numero === '601000')).toMatchObject({ soldeDebiteur: 0, soldeCrediteur: 0 });
    expect(avec.totaux).toEqual(base.totaux);
    const classe7 = (await edition(token, d, 'balance', { sansMouvement: 'true', classe: '7' })).body;
    expect(classe7.lignes.map((l: LigneB) => l.numero)).toEqual(['701000']);

    const st = (await edition(token, d, 'balance', { niveau: 'sous-totaux' })).body;
    expect(st.lignes.map((l: LigneB) => [l.numero, l.genre ?? 'compte'])).toEqual([
      ['101000', 'compte'],
      ['10', 'sous-total'],
      ['1', 'sous-total'],
      ['521000', 'compte'],
      ['52', 'sous-total'],
      ['5', 'sous-total'],
      ['605000', 'compte'],
      ['60', 'sous-total'],
      ['6', 'sous-total'],
      ['701000', 'compte'],
      ['70', 'sous-total'],
      ['7', 'sous-total'],
    ]);
    expect(st.lignes.find((l: LigneB) => l.numero === '60').libelle).toBe('Total 60 : Achats et variations de stocks');
    expect(st.lignes.find((l: LigneB) => l.numero === '52').libelle).toBe('Total 52 : Comptes 52');
    expect(st.lignes.find((l: LigneB) => l.numero === '5')).toMatchObject({ libelle: 'Total classe 5 : Comptes de trésorerie', soldeDebiteur: 1_200_000 });
    expect(st.totaux).toEqual(base.totaux);

    const rg = (await edition(token, d, 'balance', { niveau: 'regroupee', longueurRacine: '3' })).body;
    expect(rg).toMatchObject({ niveau: 'regroupee', longueurRacine: 3, equilibree: true });
    expect(rg.lignes.map((l: LigneB) => [l.numero, l.genre])).toEqual([
      ['101', 'regroupement'],
      ['521', 'regroupement'],
      ['605', 'regroupement'],
      ['701', 'regroupement'],
    ]);
    expect((await edition(token, d, 'balance', { niveau: 'regroupee' })).body.longueurRacine).toBe(2);

    expect((await edition(token, d, 'balance', { niveau: 'tout' })).status).toBe(400);
    expect((await edition(token, d, 'balance', { niveau: 'regroupee', longueurRacine: '5' })).status).toBe(400);
    expect((await edition(token, d, 'balance', { longueurRacine: '3' })).status).toBe(400);
    expect((await edition(token, d, 'balance', { sansMouvement: 'oui' })).status).toBe(400);
  });

  it('grand livre par racine (R1g, D133) : comptes de la racine et leur total ; pas avec une plage de comptes', async () => {
    const d = await jeuR1g();
    const { token } = await jeton([RoleCode.FinClerk]);
    const r52 = (await edition(token, d, 'grand-livre', { racine: '52' })).body;
    expect(r52.comptes.map((c: { numero: string }) => c.numero)).toEqual(['521000']);
    expect(r52.racine).toEqual({
      racine: '52',
      intitule: null,
      report: { debit: 1_000_000, credit: 0 },
      totalPeriode: { debit: 500_000, credit: 300_000 },
      soldeFinal: { debiteur: 1_200_000, crediteur: 0 },
    });
    const r60 = (await edition(token, d, 'grand-livre', { racine: '60' })).body;
    expect(r60.comptes.map((c: { numero: string }) => c.numero)).toEqual(['605000']);
    expect(r60.racine).toMatchObject({ intitule: 'Achats et variations de stocks', soldeFinal: { debiteur: 300_000, crediteur: 0 } });
    expect((await edition(token, d, 'grand-livre')).body.racine).toBeUndefined();
    expect((await edition(token, d, 'grand-livre', { racine: '52', compteDe: '5' })).status).toBe(400);
    expect((await edition(token, d, 'grand-livre', { racine: '5a' })).status).toBe(400);
  });

  it('exports des compléments (R1g, D133) : sous-totaux et total de racine dans le fichier, niveau dans le titre et l’audit', async () => {
    const d = await jeuR1g();
    const { token } = await jeton([RoleCode.FinAccountant]);
    const csv = (await edition(token, d, 'balance/csv', { niveau: 'sous-totaux', sansMouvement: 'true' })).bytes.toString('utf8');
    expect(csv).toContain('5;Total classe 5 : Comptes de trésorerie;1000000;0;500000;300000;1200000;0');
    expect(csv).toContain('601000;Achats de marchandises;0;0;0;0;0;0');
    const gl = (await edition(token, d, 'grand-livre/csv', { racine: '52' })).bytes.toString('utf8');
    expect(gl.trimEnd().split('\r\n').at(-1)).toBe('52;;;;;Total de la racine 52;500000;300000;1200000;0');
    const xlsx = await edition(token, d, 'balance/xlsx', { niveau: 'regroupee', longueurRacine: '3' });
    const classeur = new ExcelJS.Workbook();
    await classeur.xlsx.load(new Uint8Array(xlsx.bytes).buffer as ArrayBuffer);
    const textes: string[] = [];
    classeur.worksheets[0].eachRow((r) => textes.push(r.values?.toString() ?? ''));
    expect(textes.join('|')).toContain('Regroupée par racine de 3 chiffres');
    const audit = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'EXPORT' ORDER BY created_at`, [d.id]);
    expect(audit.map((a) => a.new_value)).toEqual([
      expect.objectContaining({ edition: 'balance', niveau: 'sous-totaux', sansMouvement: true }),
      expect.objectContaining({ edition: 'grand-livre', racine: '52' }),
      expect.objectContaining({ edition: 'balance', format: 'XLSX', niveau: 'regroupee', longueurRacine: 3 }),
    ]);
  });
  const tableau = (token: string | undefined, d: Dossier | { id: string; exercice: string }, au = '2026-11-30') =>
    api.call('GET', `/api/v1/dossiers/${d.id}/editions/tableau-de-bord?${new URLSearchParams({ exercice: d.exercice, au }).toString()}`, { token, ip: ip() });

  it('tableau de bord (R1h, D134) : trésorerie, produits, charges, résultat, TVA du mois, points d’attention ; brouillon exclu et compté', async () => {
    const d = await jeu();
    for (const [numero, libelle] of [
      ['571000', 'Caisse'],
      ['471000', 'Compte d’attente'],
      ['443100', 'TVA collectée'],
      ['445200', 'TVA déductible'],
    ])
      d.c[numero] = (await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, $2, $3) RETURNING id`, [d.id, numero, libelle]))[0].id;
    await piece(d, 'OD', '2026-11-10', 'Vente avec TVA', [
      ['521000', 117_500, 0],
      ['701000', 0, 100_000],
      ['443100', 0, 17_500],
    ]);
    await piece(d, 'OD', '2026-11-12', 'Achat avec TVA', [
      ['605000', 40_000, 0],
      ['445200', 7_000, 0],
      ['571000', 0, 47_000],
    ]);
    await piece(d, 'OD', '2026-11-14', 'Encaissement à identifier', [
      ['521000', 25_000, 0],
      ['471000', 0, 25_000],
    ]);
    await piece(d, 'OD', '2026-12-02', 'Après la date', [
      ['521000', 1, 0],
      ['701000', 0, 1],
    ]);
    const { token } = await jeton([RoleCode.FinViewer]);
    const r = await tableau(token, d);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({
      devise: 'XAF',
      du: '2026-11-01',
      au: '2026-11-30',
      brouillons: 1,
      tresorerie: { total: 1_200_000 + 117_500 + 25_000 - 47_000 },
      produits: { mois: 600_000, cumul: 600_000 },
      charges: { mois: 340_000, cumul: 340_000 },
      resultat: { mois: 260_000, cumul: 260_000 },
      tva: { collectee: 17_500, deductible: 7_000, solde: 10_500 },
    });
    expect(r.body.pointsAttention).toEqual([
      { genre: 'caisse-creditrice', compte: { numero: '571000', libelle: 'Caisse', solde: -47_000 } },
      { genre: 'attente-non-soldee', compte: { numero: '471000', libelle: 'Compte d’attente', solde: -25_000 } },
    ]);
    const octobre = await tableau(token, d, '2026-10-31');
    expect(octobre.body).toMatchObject({ du: '2026-10-01', tresorerie: { total: 1_000_000 }, produits: { mois: 0, cumul: 0 }, pointsAttention: [] });
  });

  it('tableau de bord, droits et erreurs : huit rôles ; 400 date hors exercice ou invalide ; 404 ; 401 ; 403 sans rôle Finance', async () => {
    const d = await jeu();
    const autre = await nouveauDossier();
    for (const role of [...ROLES_FINANCE]) {
      const { token } = await jeton([role]);
      expect([role, (await tableau(token, d)).status]).toEqual([role, 200]);
    }
    const { token } = await jeton([RoleCode.FinAccountant]);
    expect((await tableau(token, d, '2027-01-15')).status).toBe(400);
    expect((await tableau(token, d, '30/11/2026')).status).toBe(400);
    expect((await tableau(token, { id: d.id, exercice: autre.exercice })).status).toBe(404);
    expect((await tableau(token, { id: '00000000-0000-4000-8000-000000000000', exercice: d.exercice })).status).toBe(404);
    expect((await tableau(undefined, d)).status).toBe(401);
    const { token: rh } = await jeton([RoleCode.Hr]);
    expect((await tableau(rh, d)).status).toBe(403);
  });
});

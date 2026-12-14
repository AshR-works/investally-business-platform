import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/** R1c-1 : journaux et brouillons d'écriture (D111). Lecture par les huit rôles Finance ; saisie par l'agent de saisie et le comptable. */
describeDb('Journaux et brouillons d’écriture (R1c-1)', () => {
  let t: TestApp;
  let api: Api;
  let pool: Pool;
  let seq = 0;
  const ip = () => `10.97.${Math.floor(seq / 250)}.${(seq++ % 250) + 1}`;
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
  }
  /** Dossier fictif : exercice 2026, cinq comptes (411000 collectif), journaux BQ1 (521000), OD et AN. */
  const nouveauDossier = async (): Promise<Dossier> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai écritures', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    const c: Record<string, string> = {};
    for (const [numero, collectif, actif] of [
      ['605000', false, true],
      ['521000', false, true],
      ['571000', false, true],
      ['411000', true, true],
      ['609000', false, false],
    ] as const) {
      c[numero] = (
        await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle, collectif, actif) VALUES ($1, $2, $2, $3, $4) RETURNING id`, [
          id,
          numero,
          collectif,
          actif,
        ])
      )[0].id;
    }
    const j: Record<string, string> = {};
    for (const [code, type, contrepartie] of [
      ['BQ1', 'BANQUE', c['521000']],
      ['OD', 'OD', null],
      ['AN', 'A_NOUVEAUX', null],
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
    return { id, c, j };
  };
  const jeton = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), userId: user.id };
  };
  const achat = (d: Dossier, surcharge: Record<string, unknown> = {}) => ({
    journalId: d.j.BQ1,
    datePiece: '2026-11-03',
    libelle: 'Achat de fournitures payé par banque',
    referenceJustificatif: 'F-0001',
    lignes: [
      { compteId: d.c['605000'], debit: 250000, credit: 0 },
      { compteId: d.c['521000'], debit: 0, credit: 250000 },
    ],
    ...surcharge,
  });
  const url = (d: string, suite = '') => `/api/v1/dossiers/${d}${suite}`;
  const creer = (token: string, d: string, body: unknown) => api.call('POST', url(d, '/pieces'), { token, ip: ip(), body });
  const lire = (token: string | undefined, d: string, suite: string) => api.call('GET', url(d, suite), { token, ip: ip() });

  it('saisie d’un brouillon équilibré : 201 sans numéro, lignes enregistrées, une ligne d’audit', async () => {
    const d = await nouveauDossier();
    const { token, userId } = await jeton([RoleCode.FinClerk]);
    const res = await creer(token, d.id, achat(d));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      statut: 'BROUILLON',
      numero: null,
      datePiece: '2026-11-03',
      referenceJustificatif: 'F-0001',
      creePar: userId,
      anomalies: [],
    });
    expect(res.body.journal).toMatchObject({ code: 'BQ1', contrepartieNumero: '521000' });
    expect(res.body.lignes.map((l: { rang: number; compteNumero: string; debit: number }) => [l.rang, l.compteNumero, l.debit])).toEqual([
      [1, '605000', 250000],
      [2, '521000', 0],
    ]);
    expect(res.body.version).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}$/);
    const [audit] = await q(`SELECT action, entity_type, user_id, new_value FROM audit.audit_logs WHERE entity_id = $1`, [res.body.id]);
    expect(audit).toMatchObject({ action: 'CREATE', entity_type: 'Piece', user_id: userId });
    expect(audit.new_value).toMatchObject({ dossierId: d.id, statut: 'BROUILLON', lignes: 2, totalDebit: 250000, totalCredit: 250000 });
  });

  it('brouillon déséquilibré enregistré avec ses anomalies ; modification à la bonne version ; version périmée : 409 ; suppression', async () => {
    const d = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinAccountant]);
    const cree = await creer(token, d.id, achat(d, { lignes: [{ compteId: d.c['605000'], debit: 250000, credit: 0 }] }));
    expect(cree.status).toBe(201);
    expect(cree.body.anomalies).toEqual([
      'Au moins deux lignes sont nécessaires.',
      'Pièce déséquilibrée : débit 250000, crédit 0.',
      'Aucune ligne sur le compte de contrepartie du journal (521000).',
    ]);
    const modifie = await api.call('PUT', url(d.id, `/pieces/${cree.body.id}`), { token, ip: ip(), body: { ...achat(d), version: cree.body.version } });
    expect(modifie.status).toBe(200);
    expect(modifie.body.anomalies).toEqual([]);
    expect(modifie.body.lignes).toHaveLength(2);
    expect(modifie.body.version).not.toBe(cree.body.version);
    const perime = await api.call('PUT', url(d.id, `/pieces/${cree.body.id}`), { token, ip: ip(), body: { ...achat(d), version: cree.body.version } });
    expect(perime.status).toBe(409);
    expect(perime.body.detail).toContain('modifié entre-temps');
    expect((await api.call('DELETE', url(d.id, `/pieces/${cree.body.id}?version=${cree.body.version}`), { token, ip: ip() })).status).toBe(409);
    expect((await api.call('DELETE', url(d.id, `/pieces/${cree.body.id}?version=${modifie.body.version}`), { token, ip: ip() })).status).toBe(204);
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.piece WHERE id = $1`, [cree.body.id])).toEqual([{ n: 0 }]);
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.ligne WHERE piece_id = $1`, [cree.body.id])).toEqual([{ n: 0 }]);
    const actions = await q(`SELECT action FROM audit.audit_logs WHERE entity_id = $1 ORDER BY created_at`, [cree.body.id]);
    expect(actions.map((a) => a.action)).toEqual(['CREATE', 'UPDATE', 'DELETE']);
  });

  it('règles de saisie : 400 avec la règle en cause, rien d’écrit ; comptes et journaux d’un autre dossier introuvables', async () => {
    const d = await nouveauDossier();
    const autre = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinClerk]);
    const refus = async (body: unknown, attendu: string | RegExp) => {
      const res = await creer(token, d.id, body);
      expect(res.status).toBe(400);
      expect(res.body.detail).toMatch(attendu);
    };
    await refus(achat(d, { datePiece: '2027-01-15' }), 'Aucun exercice du dossier ne couvre cette date.');
    await refus(achat(d, { libelle: '  ' }), 'Le libellé de la pièce est obligatoire.');
    await refus(achat(d, { journalId: d.j.AN }), /à-nouveaux/);
    await refus(achat(d, { journalId: autre.j.OD }), 'Journal introuvable dans ce dossier.');
    await refus(achat(d, { lignes: [{ compteId: autre.c['605000'], debit: 5, credit: 0 }] }), 'Ligne 1 : compte introuvable dans ce dossier.');
    await refus(achat(d, { lignes: [{ compteId: d.c['411000'], debit: 5, credit: 0 }] }), /collectif/);
    await refus(achat(d, { lignes: [{ compteId: d.c['609000'], debit: 5, credit: 0 }] }), /inactif/);
    await refus(achat(d, { lignes: [{ compteId: d.c['605000'], debit: 5, credit: 5 }] }), /pas les deux/);
    await refus(achat(d, { lignes: [] }), 'La pièce doit avoir au moins une ligne.');
    expect((await creer(token, d.id, achat(d, { lignes: [{ compteId: d.c['605000'], debit: 1.5, credit: 0 }] }))).status).toBe(400);
    expect((await creer(token, d.id, achat(d, { datePiece: '03/11/2026' }))).status).toBe(400);
    expect((await creer(token, d.id, { ...achat(d), inconnu: 1 })).status).toBe(400);
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.piece WHERE dossier_id = $1`, [d.id])).toEqual([{ n: 0 }]);
  });

  it('pièce validée : numéro BQ1-2026-000001, plus aucune anomalie ; ni modifiable ni supprimable (409)', async () => {
    const d = await nouveauDossier();
    const { token, userId } = await jeton([RoleCode.FinAccountant]);
    const cree = await creer(token, d.id, achat(d));
    await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [cree.body.id, userId]);
    const lue = await lire(token, d.id, `/pieces/${cree.body.id}`);
    expect(lue.body).toMatchObject({ statut: 'VALIDEE', numero: 'BQ1-2026-000001', anomalies: [] });
    const modif = await api.call('PUT', url(d.id, `/pieces/${cree.body.id}`), { token, ip: ip(), body: { ...achat(d), version: lue.body.version } });
    expect(modif.status).toBe(409);
    expect(modif.body.detail).toContain('Pièce validée');
    expect((await api.call('DELETE', url(d.id, `/pieces/${cree.body.id}?version=${lue.body.version}`), { token, ip: ip() })).status).toBe(409);
  });

  it('listes : journaux du dossier avec leur contrepartie ; pièces filtrées par journal, mois et statut, totaux', async () => {
    const d = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinClerk]);
    await creer(token, d.id, achat(d));
    await creer(token, d.id, achat(d, { journalId: d.j.OD, datePiece: '2026-10-31', libelle: 'Régularisation' }));
    const journaux = await lire(token, d.id, '/journaux');
    expect(journaux.body.map((j: { code: string; contrepartie: { numero: string } | null }) => [j.code, j.contrepartie?.numero ?? null])).toEqual([
      ['AN', null],
      ['BQ1', '521000'],
      ['OD', null],
    ]);
    const toutes = await lire(token, d.id, '/pieces');
    expect(toutes.body.map((p: { journal: string; datePiece: string }) => [p.journal, p.datePiece])).toEqual([
      ['BQ1', '2026-11-03'],
      ['OD', '2026-10-31'],
    ]);
    expect(toutes.body[0]).toMatchObject({ statut: 'BROUILLON', numero: null, totalDebit: 250000, totalCredit: 250000, lignes: 2 });
    expect((await lire(token, d.id, `/pieces?journal=${d.j.OD}`)).body).toHaveLength(1);
    expect((await lire(token, d.id, '/pieces?mois=2026-10')).body).toHaveLength(1);
    expect((await lire(token, d.id, '/pieces?statut=VALIDEE')).body).toHaveLength(0);
    expect((await lire(token, d.id, '/pieces?mois=2026-13')).status).toBe(400);
  });

  it('droits : les huit rôles lisent ; seuls l’agent de saisie et le comptable saisissent (défauts à confirmer)', async () => {
    const d = await nouveauDossier();
    for (const role of [...ROLES_FINANCE]) {
      const { token } = await jeton([role]);
      expect((await lire(token, d.id, '/journaux')).status).toBe(200);
      expect((await lire(token, d.id, '/pieces')).status).toBe(200);
      const attendu = role === RoleCode.FinClerk || role === RoleCode.FinAccountant ? 201 : 403;
      expect([role, (await creer(token, d.id, achat(d))).status]).toEqual([role, attendu]);
    }
  });

  it('401 sans jeton ; 403 sans rôle Finance ; 404 dossier inconnu ou pièce d’un autre dossier ; 400 identifiant mal formé', async () => {
    const d = await nouveauDossier();
    const autre = await nouveauDossier();
    const { token } = await jeton([RoleCode.FinClerk]);
    const piece = (await creer(token, autre.id, achat(autre))).body.id;
    expect((await lire(undefined, d.id, '/pieces')).status).toBe(401);
    const { token: rh } = await jeton([RoleCode.Hr]);
    expect((await lire(rh, d.id, '/pieces')).status).toBe(403);
    expect((await creer(rh, d.id, achat(d))).status).toBe(403);
    const inconnu = '00000000-0000-4000-8000-000000000000';
    expect((await lire(token, inconnu, '/pieces')).status).toBe(404);
    expect((await lire(token, inconnu, '/journaux')).status).toBe(404);
    expect((await creer(token, inconnu, achat(d))).status).toBe(404);
    expect((await lire(token, d.id, `/pieces/${piece}`)).status).toBe(404);
    const v = (await lire(token, autre.id, `/pieces/${piece}`)).body.version;
    expect((await api.call('PUT', url(d.id, `/pieces/${piece}`), { token, ip: ip(), body: { ...achat(d), version: v } })).status).toBe(404);
    expect((await api.call('DELETE', url(d.id, `/pieces/${piece}?version=${v}`), { token, ip: ip() })).status).toBe(404);
    expect((await lire(token, d.id, '/pieces/pas-un-uuid')).status).toBe(400);
  });
});

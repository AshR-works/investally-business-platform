import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

/**
 * Journaux et écritures (D111). R1c-1 : lecture par les huit rôles Finance, saisie des brouillons par l'agent de saisie et le
 * comptable. R1c-2 : validation par le comptable ou le responsable financier, jamais par un auteur de la pièce ; contrepassation.
 */
describeDb('Journaux et écritures (R1c-1, R1c-2)', () => {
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
    const { token } = await jeton([RoleCode.FinAccountant]);
    const cree = await creer(token, d.id, achat(d));
    // Validée par une autre personne que l'auteur (G9, R1c-2).
    await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [cree.body.id]);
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

  it('droits : les huit rôles lisent ; seuls l’agent de saisie, le comptable et le RAF saisissent (défauts à confirmer, D128)', async () => {
    const d = await nouveauDossier();
    for (const role of [...ROLES_FINANCE]) {
      const { token } = await jeton([role]);
      expect((await lire(token, d.id, '/journaux')).status).toBe(200);
      expect((await lire(token, d.id, '/pieces')).status).toBe(200);
      const attendu = [RoleCode.FinClerk, RoleCode.FinAccountant, RoleCode.FinManager].includes(role) ? 201 : 403;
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

  // ───────────────────────────── R1c-2 : validation et contrepassation ─────────────────────────────

  const valider = (token: string, d: string, piece: string, version: string) =>
    api.call('POST', url(d, `/pieces/${piece}/validation`), { token, ip: ip(), body: { version } });
  const contrepasser = (token: string, d: string, piece: string, body: unknown) =>
    api.call('POST', url(d, `/pieces/${piece}/contrepassation`), { token, ip: ip(), body });
  const chaineIntacte = async (d: string) => expect(await q(`SELECT * FROM comptabilite.verifier_chaine($1)`, [d])).toEqual([]);

  it('validation par une autre personne : numéros sans trou par journal, sceau, audit ; chaîne intacte', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p1 = (await creer(saisie.token, d.id, achat(d))).body;
    const p2 = (await creer(saisie.token, d.id, achat(d, { datePiece: '2026-11-05' }))).body;
    const od = (await creer(saisie.token, d.id, achat(d, { journalId: d.j.OD, libelle: 'Régularisation' }))).body;
    const v1 = await valider(comptable.token, d.id, p1.id, p1.version);
    expect(v1.status).toBe(200);
    expect(v1.body).toMatchObject({ statut: 'VALIDEE', numero: 'BQ1-2026-000001', validePar: comptable.userId, anomalies: [] });
    expect(v1.body.valideLe).toEqual(expect.any(String));
    expect((await valider(comptable.token, d.id, od.id, od.version)).body.numero).toBe('OD-2026-000001');
    expect((await valider(comptable.token, d.id, p2.id, p2.version)).body.numero).toBe('BQ1-2026-000002');
    const [audit] = await q(`SELECT action, user_id, old_value, new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'UPDATE'`, [p1.id]);
    expect(audit).toMatchObject({ user_id: comptable.userId, old_value: { statut: 'BROUILLON' } });
    expect(audit.new_value).toMatchObject({ statut: 'VALIDEE', numero: 'BQ1-2026-000001', totalDebit: 250000, totalCredit: 250000 });
    expect((await valider(comptable.token, d.id, p1.id, v1.body.version)).status).toBe(409);
    expect((await lire(saisie.token, d.id, '/pieces?statut=VALIDEE')).body).toHaveLength(3);
    await chaineIntacte(d.id);
  });

  it('personne ne valide ce qu’il a saisi ou modifié (D111) : 409, et la base le refuse aussi (G9)', async () => {
    const d = await nouveauDossier();
    const a = await jeton([RoleCode.FinAccountant]);
    const b = await jeton([RoleCode.FinAccountant]);
    const resp = await jeton([RoleCode.FinManager]);
    const p = (await creer(a.token, d.id, achat(d))).body;
    const propre = await valider(a.token, d.id, p.id, p.version);
    expect(propre.status).toBe(409);
    expect(propre.body.detail).toContain('Vous avez saisi ou modifié cette pièce');
    const modifie = await api.call('PUT', url(d.id, `/pieces/${p.id}`), {
      token: b.token,
      ip: ip(),
      body: { ...achat(d, { libelle: 'Corrigé' }), version: p.version },
    });
    expect(modifie.body.modifieePar).toEqual([b.userId]);
    expect((await valider(b.token, d.id, p.id, modifie.body.version)).status).toBe(409);
    expect((await valider(a.token, d.id, p.id, modifie.body.version)).status).toBe(409);
    expect((await lire(a.token, d.id, `/pieces/${p.id}`)).body).toMatchObject({ statut: 'BROUILLON', numero: null });
    const ok = await valider(resp.token, d.id, p.id, modifie.body.version);
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ numero: 'BQ1-2026-000001', validePar: resp.userId, creePar: a.userId, modifieePar: [b.userId] });
    // La base, sans l'API : auteur ou modificateur comme valideur, liste des modificateurs réduite, auteur changé.
    const p2 = (await creer(a.token, d.id, achat(d))).body;
    await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = cree_par WHERE id = $1`, [p2.id])).rejects.toThrow(/saisie ou modifiée/);
    await q(`UPDATE comptabilite.piece SET modifiee_par = ARRAY[$2::uuid] WHERE id = $1`, [p2.id, b.userId]);
    await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [p2.id, b.userId])).rejects.toThrow(/saisie ou modifiée/);
    await expect(q(`UPDATE comptabilite.piece SET modifiee_par = '{}' WHERE id = $1`, [p2.id])).rejects.toThrow(/ne se réduit pas/);
    await expect(q(`UPDATE comptabilite.piece SET cree_par = gen_random_uuid() WHERE id = $1`, [p2.id])).rejects.toThrow(/auteur de la pièce est figé/);
    await expect(
      q(
        `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par, modifiee_par)
         SELECT dossier_id, journal_id, exercice_id, date_piece, 'x', cree_par, ARRAY[cree_par] FROM comptabilite.piece WHERE id = $1`,
        [p2.id],
      ),
    ).rejects.toThrow(/naît sans modification/);
    await chaineIntacte(d.id);
  });

  it('validation refusée : anomalies, version périmée, période close (409) ; sans droit (403) ; autre dossier (404)', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const bancal = (await creer(saisie.token, d.id, achat(d, { lignes: [{ compteId: d.c['605000'], debit: 5, credit: 0 }] }))).body;
    const r = await valider(comptable.token, d.id, bancal.id, bancal.version);
    expect(r.status).toBe(409);
    expect(r.body.detail).toContain('Pièce non validable');
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    expect((await valider(saisie.token, d.id, p.id, p.version)).status).toBe(403);
    const lecteur = await jeton([RoleCode.FinViewer]);
    expect((await valider(lecteur.token, d.id, p.id, p.version)).status).toBe(403);
    expect((await valider(comptable.token, d.id, p.id, '2020-01-01T00:00:00.000000')).status).toBe(409);
    const autre = await nouveauDossier();
    expect((await valider(comptable.token, autre.id, p.id, p.version)).status).toBe(404);
    await q(
      `UPDATE comptabilite.periode SET statut = 'CLOSE', close_le = now() WHERE mois = '2026-11-01' AND exercice_id = (SELECT id FROM comptabilite.exercice WHERE dossier_id = $1)`,
      [d.id],
    );
    const close = await valider(comptable.token, d.id, p.id, p.version);
    expect(close.status).toBe(409);
    expect(close.body.detail).toContain('période close');
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.compteur_piece WHERE journal_id = $1`, [d.j.BQ1])).toEqual([{ n: 0 }]);
  });

  it('contrepassation : brouillon inverse dans le même journal, validé par un autre ; une seule ; lignes figées', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    expect((await contrepasser(saisie.token, d.id, p.id, { datePiece: '2026-11-20' })).status).toBe(409);
    const origine = (await valider(comptable.token, d.id, p.id, p.version)).body;
    const lecteur = await jeton([RoleCode.FinViewer]);
    expect((await contrepasser(lecteur.token, d.id, p.id, { datePiece: '2026-11-20' })).status).toBe(403);
    expect((await contrepasser(saisie.token, d.id, p.id, { datePiece: '2027-01-05' })).status).toBe(400);
    const cp = await contrepasser(saisie.token, d.id, p.id, { datePiece: '2026-11-20' });
    expect(cp.status).toBe(201);
    expect(cp.body).toMatchObject({
      statut: 'BROUILLON',
      datePiece: '2026-11-20',
      referenceJustificatif: 'BQ1-2026-000001',
      pieceContrepassee: { id: p.id, numero: 'BQ1-2026-000001' },
      anomalies: [],
    });
    expect(cp.body.journal.id).toBe(d.j.BQ1);
    expect(cp.body.libelle).toContain('Contrepassation de BQ1-2026-000001');
    expect(cp.body.lignes.map((l: { compteNumero: string; debit: number; credit: number }) => [l.compteNumero, l.debit, l.credit])).toEqual([
      ['605000', 0, 250000],
      ['521000', 250000, 0],
    ]);
    const deux = await contrepasser(comptable.token, d.id, p.id, { datePiece: '2026-11-21' });
    expect(deux.status).toBe(409);
    expect(deux.body.detail).toContain('brouillon de contrepassation existe déjà');
    const lignes = await api.call('PUT', url(d.id, `/pieces/${cp.body.id}`), {
      token: saisie.token,
      ip: ip(),
      body: { ...achat(d, { datePiece: '2026-11-20' }), version: cp.body.version },
    });
    expect(lignes.status).toBe(400);
    expect(lignes.body.detail).toContain('garde le journal et les lignes');
    const libelle = await api.call('PUT', url(d.id, `/pieces/${cp.body.id}`), {
      token: saisie.token,
      ip: ip(),
      body: {
        journalId: d.j.BQ1,
        datePiece: '2026-11-21',
        libelle: 'Annulation de l’achat (erreur de fournisseur)',
        lignes: cp.body.lignes.map((l: { compteId: string; debit: number; credit: number }) => ({ compteId: l.compteId, debit: l.debit, credit: l.credit })),
        version: cp.body.version,
      },
    });
    expect(libelle.status).toBe(200);
    expect((await valider(saisie.token, d.id, cp.body.id, libelle.body.version)).status).toBe(403);
    const v = await valider(comptable.token, d.id, cp.body.id, libelle.body.version);
    expect(v.status).toBe(200);
    expect(v.body.numero).toBe('BQ1-2026-000002');
    const relue = (await lire(saisie.token, d.id, `/pieces/${origine.id}`)).body;
    expect(relue.contrepassation).toEqual({ id: cp.body.id, numero: 'BQ1-2026-000002' });
    expect((await contrepasser(saisie.token, d.id, p.id, { datePiece: '2026-11-22' })).body.detail).toContain('déjà contrepassée (BQ1-2026-000002)');
    const liste = (await lire(saisie.token, d.id, '/pieces')).body;
    expect(liste.find((x: { id: string }) => x.id === p.id)).toMatchObject({ contrepassee: true, estContrepassation: false });
    expect(liste.find((x: { id: string }) => x.id === cp.body.id)).toMatchObject({ contrepassee: false, estContrepassation: true });
    const audit = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'CREATE'`, [cp.body.id]);
    expect(audit[0].new_value).toMatchObject({ pieceContrepasseeId: p.id });
    await chaineIntacte(d.id);
  });

  it('contrepassation en base (G10) : une seule par pièce ; mêmes lignes inversées et même journal pour être validée', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    await valider(comptable.token, d.id, p.id, p.version);
    // Contrepassation écrite sans l'API, aux lignes fausses : la validation est refusée.
    const fausse = (await creer(saisie.token, d.id, achat(d, { datePiece: '2026-11-20' }))).body;
    await expect(q(`UPDATE comptabilite.piece SET piece_contrepassee_id = $2 WHERE id = $1`, [fausse.id, p.id])).rejects.toThrow(/contrepassée est figée/);
    const [{ id: brut }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par, piece_contrepassee_id)
       SELECT dossier_id, journal_id, exercice_id, '2026-11-20', 'Contrepassation fausse', cree_par, id FROM comptabilite.piece WHERE id = $1 RETURNING id`,
      [p.id],
    );
    await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit, credit) VALUES ($1, 1, $2, 250000, 0), ($1, 2, $3, 0, 250000)`, [
      brut,
      d.c['605000'],
      d.c['521000'],
    ]);
    await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [brut])).rejects.toThrow(
      /débit et crédit inversés/,
    );
    await expect(
      q(
        `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par, piece_contrepassee_id)
         SELECT dossier_id, journal_id, exercice_id, '2026-11-20', 'Deuxième', cree_par, id FROM comptabilite.piece WHERE id = $1`,
        [p.id],
      ),
    ).rejects.toThrow(/piece_contrepassee_unique/);
    // Dans un autre journal, même aux bonnes lignes : refusée.
    await q(`DELETE FROM comptabilite.piece WHERE id = $1`, [brut]);
    const [{ id: od }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par, piece_contrepassee_id)
       SELECT dossier_id, $2, exercice_id, '2026-11-20', 'Autre journal', cree_par, id FROM comptabilite.piece WHERE id = $1 RETURNING id`,
      [p.id, d.j.OD],
    );
    await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit, credit) VALUES ($1, 1, $2, 0, 250000), ($1, 2, $3, 250000, 0)`, [
      od,
      d.c['605000'],
      d.c['521000'],
    ]);
    await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = gen_random_uuid() WHERE id = $1`, [od])).rejects.toThrow(
      /journal de la pièce d'origine/,
    );
    await chaineIntacte(d.id);
  });

  // ───────────────────────────── D128 : le RAF saisit ; « Corriger la pièce » ─────────────────────────────

  const corriger = (token: string | undefined, d: string, piece: string, body: unknown) =>
    api.call('POST', url(d, `/pieces/${piece}/correction`), { token, ip: ip(), body });
  const compter = async (d: string) => (await q(`SELECT count(*)::int AS n FROM comptabilite.piece WHERE dossier_id = $1`, [d]))[0].n as number;
  const resume = (lignes: { compteNumero: string; debit: number; credit: number }[]) => lignes.map((l) => [l.compteNumero, l.debit, l.credit]);

  it('le RAF saisit et contrepasse ; il ne valide jamais sa propre pièce (D111, D128)', async () => {
    const d = await nouveauDossier();
    const raf = await jeton([RoleCode.FinManager]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = await creer(raf.token, d.id, achat(d));
    expect(p.status).toBe(201);
    expect(p.body.creePar).toBe(raf.userId);
    const propre = await valider(raf.token, d.id, p.body.id, p.body.version);
    expect(propre.status).toBe(409);
    expect(propre.body.detail).toContain('Vous avez saisi ou modifié cette pièce');
    expect((await valider(comptable.token, d.id, p.body.id, p.body.version)).status).toBe(200);
    const cp = await contrepasser(raf.token, d.id, p.body.id, { datePiece: '2026-11-20' });
    expect(cp.status).toBe(201);
    expect((await valider(raf.token, d.id, cp.body.id, cp.body.version)).status).toBe(409);
    await chaineIntacte(d.id);
  });

  it('corriger : contrepassation et pièce corrigée préremplie, en brouillon ; l’origine ne change pas ; audit ; validées par un autre', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const raf = await jeton([RoleCode.FinManager]);
    const p = (await creer(saisie.token, d.id, achat(d, { dateJustificatif: '2026-11-02' }))).body;
    const origine = (await valider(raf.token, d.id, p.id, p.version)).body;
    const avant = await q(`SELECT statut, numero, libelle, date_piece::text, empreinte FROM comptabilite.piece WHERE id = $1`, [p.id]);
    const res = await corriger(raf.token, d.id, p.id, { datePiece: '2026-11-25' });
    expect(res.status).toBe(201);
    const { contrepassation, correction } = res.body;
    expect(contrepassation).toMatchObject({
      statut: 'BROUILLON',
      datePiece: '2026-11-25',
      referenceJustificatif: 'BQ1-2026-000001',
      pieceContrepassee: { id: p.id, numero: 'BQ1-2026-000001' },
      creePar: raf.userId,
      anomalies: [],
    });
    expect(resume(contrepassation.lignes)).toEqual([
      ['605000', 0, 250000],
      ['521000', 250000, 0],
    ]);
    expect(correction).toMatchObject({
      statut: 'BROUILLON',
      numero: null,
      datePiece: '2026-11-25',
      libelle: 'Correction de BQ1-2026-000001 : Achat de fournitures payé par banque',
      referenceJustificatif: 'F-0001',
      dateJustificatif: '2026-11-02',
      pieceContrepassee: null,
      creePar: raf.userId,
      anomalies: [],
    });
    expect(correction.journal.id).toBe(d.j.BQ1);
    expect(resume(correction.lignes)).toEqual(resume(origine.lignes));
    expect(await q(`SELECT statut, numero, libelle, date_piece::text, empreinte FROM comptabilite.piece WHERE id = $1`, [p.id])).toEqual(avant);
    const [audit] = await q(`SELECT user_id, new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'CREATE'`, [correction.id]);
    expect(audit.user_id).toBe(raf.userId);
    expect(audit.new_value).toMatchObject({ statut: 'BROUILLON', pieceCorrigeeId: p.id, contrepassationId: contrepassation.id, totalDebit: 250000 });
    const [auditCp] = await q(`SELECT new_value FROM audit.audit_logs WHERE entity_id = $1 AND action = 'CREATE'`, [contrepassation.id]);
    expect(auditCp.new_value).toMatchObject({ pieceContrepasseeId: p.id });
    // La pièce corrigée se modifie comme tout brouillon, puis les deux se valident par une autre personne.
    const modifiee = await api.call('PUT', url(d.id, `/pieces/${correction.id}`), {
      token: raf.token,
      ip: ip(),
      body: {
        ...achat(d, { datePiece: '2026-11-25', libelle: correction.libelle }),
        lignes: [
          { compteId: d.c['605000'], debit: 205000, credit: 0 },
          { compteId: d.c['521000'], debit: 0, credit: 205000 },
        ],
        version: correction.version,
      },
    });
    expect(modifiee.status).toBe(200);
    expect((await valider(raf.token, d.id, correction.id, modifiee.body.version)).status).toBe(409);
    expect((await valider(saisie.token, d.id, contrepassation.id, contrepassation.version)).status).toBe(403);
    const comptable = await jeton([RoleCode.FinAccountant]);
    // Pas de doublon (C2) : la pièce corrigée attend la validation de la contrepassation.
    expect(modifiee.body.pieceCorrigee).toEqual({ id: p.id, numero: 'BQ1-2026-000001', contrepassationValidee: false });
    const tropTot = await valider(comptable.token, d.id, correction.id, modifiee.body.version);
    expect(tropTot.status).toBe(409);
    expect(tropTot.body.detail).toContain('Validez d’abord la contrepassation de la pièce BQ1-2026-000001');
    // Liste : l'origine attend sa contrepassation, elle n'est pas encore « contrepassée ».
    const enAttente = (await lire(raf.token, d.id, '/pieces')).body;
    expect(enAttente.find((x: { id: string }) => x.id === p.id)).toMatchObject({ contrepassee: false, contrepassationEnAttente: true, estCorrection: false });
    expect(enAttente.find((x: { id: string }) => x.id === correction.id)).toMatchObject({ estCorrection: true, estContrepassation: false });
    expect((await valider(comptable.token, d.id, contrepassation.id, contrepassation.version)).body.numero).toBe('BQ1-2026-000002');
    const apres = (await lire(raf.token, d.id, '/pieces')).body;
    expect(apres.find((x: { id: string }) => x.id === p.id)).toMatchObject({ contrepassee: true, contrepassationEnAttente: false });
    expect((await valider(comptable.token, d.id, correction.id, modifiee.body.version)).body.numero).toBe('BQ1-2026-000003');
    expect((await lire(raf.token, d.id, `/pieces/${p.id}`)).body.contrepassation).toEqual({ id: contrepassation.id, numero: 'BQ1-2026-000002' });
    await chaineIntacte(d.id);
  });

  it('corriger : refus sans rien créer ; brouillon, déjà en cours de contrepassation (409) ; date hors exercice (400) ; droits (403, 401) ; autre dossier (404)', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const brouillon = (await creer(saisie.token, d.id, achat(d))).body;
    const b = await corriger(saisie.token, d.id, brouillon.id, { datePiece: '2026-11-20' });
    expect(b.status).toBe(409);
    expect(b.body.detail).toContain('Seule une pièce validée se contrepasse');
    await valider(comptable.token, d.id, brouillon.id, brouillon.version);
    const n = await compter(d.id);
    expect((await corriger(saisie.token, d.id, brouillon.id, { datePiece: '2027-01-05' })).status).toBe(400);
    expect((await corriger(saisie.token, d.id, brouillon.id, { datePiece: '25/11/2026' })).status).toBe(400);
    expect((await corriger(saisie.token, d.id, brouillon.id, { datePiece: '2026-11-20', libelle: 'en trop' })).status).toBe(400);
    for (const role of [RoleCode.FinViewer, RoleCode.FinController, RoleCode.FinApprover, RoleCode.FinRequester, RoleCode.FinSignatory])
      expect([role, (await corriger((await jeton([role])).token, d.id, brouillon.id, { datePiece: '2026-11-20' })).status]).toEqual([role, 403]);
    expect((await corriger(undefined, d.id, brouillon.id, { datePiece: '2026-11-20' })).status).toBe(401);
    const autre = await nouveauDossier();
    expect((await corriger(saisie.token, autre.id, brouillon.id, { datePiece: '2026-11-20' })).status).toBe(404);
    expect(await compter(d.id)).toBe(n);
    expect((await corriger(saisie.token, d.id, brouillon.id, { datePiece: '2026-11-20' })).status).toBe(201);
    const encore = await corriger(comptable.token, d.id, brouillon.id, { datePiece: '2026-11-21' });
    expect(encore.status).toBe(409);
    expect(encore.body.detail).toContain('brouillon de contrepassation existe déjà');
    expect(await compter(d.id)).toBe(n + 2);
  });

  it('corriger : tout ou rien ; si la pièce corrigée est refusée par la base, la contrepassation n’est pas créée non plus', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    await valider(comptable.token, d.id, p.id, p.version);
    const n = await compter(d.id);
    // La pièce corrigée est écrite après la contrepassation : une contrainte d'essai la fait refuser par la base.
    await q(`ALTER TABLE comptabilite.piece ADD CONSTRAINT essai_correction CHECK (libelle NOT LIKE 'Correction de %') NOT VALID`);
    try {
      expect((await corriger(saisie.token, d.id, p.id, { datePiece: '2026-11-20' })).status).toBeGreaterThanOrEqual(400);
    } finally {
      await q(`ALTER TABLE comptabilite.piece DROP CONSTRAINT essai_correction`);
    }
    expect(await compter(d.id)).toBe(n);
    expect((await lire(saisie.token, d.id, `/pieces/${p.id}`)).body.contrepassation).toBeNull();
    expect((await corriger(saisie.token, d.id, p.id, { datePiece: '2026-11-20' })).status).toBe(201);
  });

  it('corriger : le brouillon de contrepassation ne se supprime pas avant la pièce corrigée ; ensuite, oui', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    await valider(comptable.token, d.id, p.id, p.version);
    const { contrepassation, correction } = (await corriger(saisie.token, d.id, p.id, { datePiece: '2026-11-20' })).body;
    expect(contrepassation.correctionEnAttente).toEqual({ id: correction.id });
    const supprimer = (id: string, version: string) =>
      api.call('DELETE', url(d.id, `/pieces/${id}?version=${encodeURIComponent(version)}`), { token: saisie.token, ip: ip() });
    const refus = await supprimer(contrepassation.id, contrepassation.version);
    expect(refus.status).toBe(409);
    expect(refus.body.detail).toContain('supprimez d’abord la pièce corrigée');
    expect((await supprimer(correction.id, correction.version)).status).toBe(204);
    const relue = (await lire(saisie.token, d.id, `/pieces/${contrepassation.id}`)).body;
    expect(relue.correctionEnAttente).toBeNull();
    expect((await supprimer(contrepassation.id, relue.version)).status).toBe(204);
    expect((await lire(saisie.token, d.id, `/pieces/${p.id}`)).body.contrepassation).toBeNull();
    await chaineIntacte(d.id);
  });

  it('corriger en base (C1 à C3) : origine validée avec sa contrepassation ; validation après elle ; suppression dans l’ordre ; lien figé', async () => {
    const d = await nouveauDossier();
    const saisie = await jeton([RoleCode.FinClerk]);
    const comptable = await jeton([RoleCode.FinAccountant]);
    const p = (await creer(saisie.token, d.id, achat(d))).body;
    const brouillon = (await creer(saisie.token, d.id, achat(d))).body;
    const autre = (await creer(saisie.token, d.id, achat(d))).body;
    await valider(comptable.token, d.id, p.id, p.version);
    const copie = (corrigee: string, extra = '') =>
      q(
        `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par, piece_corrigee_id${extra ? ', piece_contrepassee_id' : ''})
         SELECT dossier_id, journal_id, exercice_id, date_piece, 'Correction en base', cree_par, $1${extra ? `, '${extra}'` : ''} FROM comptabilite.piece WHERE id = $1 RETURNING id`,
        [corrigee],
      );
    await expect(copie(brouillon.id)).rejects.toThrow(/désigne une pièce validée/);
    await expect(copie(p.id)).rejects.toThrow(/contrepassation de la pièce d'origine précède/);
    const { contrepassation, correction } = (await corriger(saisie.token, d.id, p.id, { datePiece: '2026-11-20' })).body;
    await expect(copie(p.id)).rejects.toThrow(/piece_corrigee_unique|duplicate key/);
    await expect(q(`UPDATE comptabilite.piece SET piece_corrigee_id = NULL WHERE id = $1`, [correction.id])).rejects.toThrow(/pièce corrigée est figée/);
    await expect(q(`UPDATE comptabilite.piece SET piece_corrigee_id = $2 WHERE id = $1`, [autre.id, p.id])).rejects.toThrow(/pièce corrigée est figée/);
    await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [correction.id, comptable.userId])).rejects.toThrow(
      /se valide après la contrepassation/,
    );
    await expect(q(`DELETE FROM comptabilite.piece WHERE id = $1`, [contrepassation.id])).rejects.toThrow(
      /ne se supprime pas tant que la pièce corrigée existe/,
    );
    await valider(comptable.token, d.id, contrepassation.id, contrepassation.version);
    expect((await valider(comptable.token, d.id, correction.id, correction.version)).status).toBe(200);
    await chaineIntacte(d.id);
  });
});

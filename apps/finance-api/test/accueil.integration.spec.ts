import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

interface SocieteAccueil {
  id: string;
  raisonSociale: string;
  teteDeGroupe: boolean;
  exercice: { id: string; debut: string; fin: string } | null;
  mesBrouillons: number | null;
  aValider: number | null;
  integrite: { etat: string; lanceLe: string | null } | null;
}

/**
 * G-c (D125, D124 G-9) : accueil de la plateforme Finance. Un seul appel, limité au périmètre de la personne, avec les brouillons à
 * terminer, les pièces à valider et l'état d'intégrité de chaque société, chacun selon les droits.
 */
describeDb('Accueil Finance (G-c)', () => {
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

  const societe = async (nom: string, mere: string | null = null): Promise<{ id: string; exercice: string; journal: string; compte: string }> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, societe_mere_id) VALUES ($1, 'CM', 'CEMAC', 'XAF', 6, $2) RETURNING id`,
      [nom, mere],
    );
    const [{ id: exercice }] = await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31') RETURNING id`, [id]);
    const [{ id: compte }] = await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, '605000', 'Achats') RETURNING id`, [id]);
    const [{ id: journal }] = await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'OD', 'OD', 'OD') RETURNING id`, [id]);
    return { id, exercice, journal, compte };
  };
  /** Brouillon équilibré de `auteur` (modifié par `modifieePar`), validé si `validePar` est donné. */
  const piece = async (s: Awaited<ReturnType<typeof societe>>, auteur: string, options: { modifieePar?: string[]; validePar?: string } = {}) => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, cree_par) VALUES ($1, $2, $3, '2026-11-10', 'Essai', $4) RETURNING id`,
      [s.id, s.journal, s.exercice, auteur],
    );
    // Une pièce naît sans modification (garantie en base) : la modification vient après.
    if (options.modifieePar) await q(`UPDATE comptabilite.piece SET modifiee_par = $2 WHERE id = $1`, [id, options.modifieePar]);
    await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit, credit) VALUES ($1, 1, $2, 100, 0), ($1, 2, $2, 0, 100)`, [id, s.compte]);
    if (options.validePar) await q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 WHERE id = $1`, [id, options.validePar]);
  };
  const personne = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), id: user.id as string };
  };
  const habiliter = (personneId: string, portee: 'GROUPE' | 'SOCIETE', dossierId: string | null) =>
    q(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, $2, $3)`, [personneId, portee, dossierId]);
  const accueil = (token: string | undefined) => api.call('GET', '/api/v1/accueil', { token, ip: ip() });
  const autre = '00000000-0000-4000-8000-0000000000aa';

  it('compteurs par société : mes brouillons (créés ou modifiés par moi), ceux des autres à valider ; tête de groupe d’abord ; exercice en cours', async () => {
    const tete = await societe('Accueil tête');
    const filiale = await societe('Accueil filiale', tete.id);
    const moi = await personne([RoleCode.FinAccountant]);
    await habiliter(moi.id, 'SOCIETE', tete.id);
    await habiliter(moi.id, 'SOCIETE', filiale.id);
    await piece(tete, moi.id);
    await piece(tete, moi.id);
    await piece(tete, autre, { modifieePar: [moi.id] });
    await piece(tete, autre);
    await piece(tete, autre, { validePar: moi.id });
    await piece(filiale, autre);
    const res = await accueil(moi.token);
    expect(res.status).toBe(200);
    expect(res.body.groupe).toBe(false);
    expect(
      (res.body.societes as SocieteAccueil[]).map((s) => [s.raisonSociale, s.teteDeGroupe, s.mesBrouillons, s.aValider, s.exercice?.debut ?? null]),
    ).toEqual([
      ['Accueil tête', true, 3, 1, '2026-01-01'],
      ['Accueil filiale', false, 0, 1, '2026-01-01'],
    ]);
  });

  it('périmètre (D124) : une société hors habilitation n’apparaît jamais ; la portée groupe voit tout et le dit', async () => {
    const tete = await societe('Périmètre tête');
    const filiale = await societe('Périmètre filiale', tete.id);
    const seule = await personne([RoleCode.FinAccountant]);
    await habiliter(seule.id, 'SOCIETE', filiale.id);
    const vue = (await accueil(seule.token)).body;
    expect(vue.groupe).toBe(false);
    expect((vue.societes as SocieteAccueil[]).map((s) => s.id)).toEqual([filiale.id]);
    const direction = await personne([RoleCode.FinViewer]);
    await habiliter(direction.id, 'GROUPE', null);
    const groupe = (await accueil(direction.token)).body;
    expect(groupe.groupe).toBe(true);
    const ids = (groupe.societes as SocieteAccueil[]).map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining([tete.id, filiale.id]));
    // Les têtes de groupe viennent toujours avant les sociétés rattachées.
    const rangs = (groupe.societes as SocieteAccueil[]).map((s) => s.teteDeGroupe);
    expect(rangs.indexOf(false) === -1 || rangs.slice(rangs.indexOf(false)).every((r) => !r)).toBe(true);
  });

  it('chaque chiffre derrière son droit : sans saisie ni validation, pas de compteur ; intégrité pour qui la lit', async () => {
    const s = await societe('Droits accueil');
    await piece(s, autre);
    const chiffres = async (roles: RoleCode[]) => {
      const p = await personne(roles);
      await habiliter(p.id, 'SOCIETE', s.id);
      const [vue] = (await accueil(p.token)).body.societes as SocieteAccueil[];
      return [vue.mesBrouillons, vue.aValider, vue.integrite === null ? null : 'intégrité'];
    };
    expect(await chiffres([RoleCode.FinViewer])).toEqual([null, null, null]);
    expect(await chiffres([RoleCode.FinClerk])).toEqual([0, null, null]);
    expect(await chiffres([RoleCode.FinAccountant])).toEqual([0, 1, 'intégrité']);
    expect(await chiffres([RoleCode.FinController])).toEqual([null, null, 'intégrité']);
    expect(await chiffres([RoleCode.FinManager])).toEqual([0, 1, 'intégrité']);
  });

  it('intégrité : conforme après un contrôle, premier contrôle à venir pour une société récente, sans contrôle récent au-delà de 48 h', async () => {
    const controlee = await societe('Intégrité contrôlée');
    const recente = await societe('Intégrité récente');
    const ancienne = await societe('Intégrité ancienne');
    await q(`UPDATE comptabilite.dossier SET created_at = now() - interval '3 days' WHERE id = $1`, [ancienne.id]);
    const controleur = await personne([RoleCode.FinController]);
    for (const s of [controlee, recente, ancienne]) await habiliter(controleur.id, 'SOCIETE', s.id);
    expect((await api.call('POST', '/api/v1/controles-chaine', { token: controleur.token, ip: ip(), body: { dossierId: controlee.id } })).status).toBe(201);
    const etats = Object.fromEntries(
      ((await accueil(controleur.token)).body.societes as SocieteAccueil[]).map((s) => [s.raisonSociale, [s.integrite?.etat, s.integrite?.lanceLe !== null]]),
    );
    expect(etats).toEqual({
      'Intégrité contrôlée': ['CONFORME', true],
      'Intégrité récente': ['EN_ATTENTE', false],
      'Intégrité ancienne': ['SANS_CONTROLE', false],
    });
  });

  it('ouvert aux huit rôles Finance ; 401 sans jeton ; 403 sans rôle Finance', async () => {
    for (const role of ROLES_FINANCE) {
      const { token } = await personne([role]);
      expect([role, (await accueil(token)).status]).toEqual([role, 200]);
    }
    expect((await accueil(undefined)).status).toBe(401);
    const { token: rh } = await personne([RoleCode.Hr]);
    expect((await accueil(rh)).status).toBe(403);
  });
});

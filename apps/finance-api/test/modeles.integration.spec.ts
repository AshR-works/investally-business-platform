import { Pool } from 'pg';
import { RoleCode, ROLES_FINANCE } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

interface Modele {
  id: string;
  nom: string;
  journal: { id: string; code: string };
  libelle: string;
  actif: boolean;
  version: number;
  lignes: {
    rang: number;
    compte: { id: string; numero: string };
    libelle: string | null;
    sens: string;
    montant: number | null;
    codeTaxe: { code: string } | null;
    base: number | null;
  }[];
}

/**
 * D130 (option B) : modèles d'écritures partagés par société. Lus par ceux qui saisissent, tenus par le RAF et le comptable
 * (`finance.templates.manage`), jamais supprimés, chaque changement audité ; garanties M1 à M5 en base ; copie à la création d'une
 * société (4a). Un modèle ne crée aucune écriture.
 */
describeDb('Modèles d’écritures (D130)', () => {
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

  interface Societe {
    id: string;
    od: string;
    an: string;
    c: Record<string, string>;
    tva: string;
  }
  const societe = async (nom: string, mere: string | null = null): Promise<Societe> => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, societe_mere_id) VALUES ($1, 'CM', 'CEMAC', 'XAF', 6, $2) RETURNING id`,
      [nom, mere],
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    const c: Record<string, string> = {};
    for (const [numero, libelle, collectif] of [
      ['613000', 'Locations', false],
      ['401100', 'Fournisseurs', false],
      ['445200', 'TVA récupérable', false],
      ['400000', 'Fournisseurs (collectif)', true],
    ] as const)
      c[numero] = (
        await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle, collectif) VALUES ($1, $2, $3, $4) RETURNING id`, [
          id,
          numero,
          libelle,
          collectif,
        ])
      )[0].id;
    const [{ id: od }] = await q(
      `INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'OD', 'Opérations diverses', 'OD') RETURNING id`,
      [id],
    );
    const [{ id: an }] = await q(
      `INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'AN', 'À-nouveaux', 'A_NOUVEAUX') RETURNING id`,
      [id],
    );
    const [{ id: tva }] = await q(
      `INSERT INTO comptabilite.code_taxe (dossier_id, code, libelle, sens, compte_taxe_id) VALUES ($1, 'TVAD', 'TVA déductible', 'ACHAT', $2) RETURNING id`,
      [id, c['445200']],
    );
    await q(`INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, valable_du) VALUES ($1, 19.25, '2024-01-01')`, [tva]);
    return { id, od, an, c, tva };
  };
  const personne = async (roles: RoleCode[]) => {
    const user = await createUserWithRoles(t, roles);
    return { ...(await mfaSession(t, api, user.email)), id: user.id as string };
  };
  const appel = (methode: 'GET' | 'POST' | 'PUT', token: string | undefined, chemin: string, body?: unknown) =>
    api.call(methode, `/api/v1${chemin}`, { token, ip: ip(), ...(body === undefined ? {} : { body }) });
  const audits = (entite: string) =>
    q(`SELECT action, entity_type, old_value, new_value FROM audit.audit_logs WHERE entity_id = $1 ORDER BY created_at, id`, [entite]);
  const loyer = (s: Societe, nom = 'Loyer du bureau') => ({
    nom,
    journalId: s.od,
    libelle: 'Loyer du mois',
    lignes: [
      { compteId: s.c['613000'], sens: 'D', montant: 500000, libelle: 'Loyer' },
      { compteId: s.c['445200'], sens: 'D', codeTaxeId: s.tva, base: 500000 },
      { compteId: s.c['401100'], sens: 'C' },
    ],
  });

  it('le RAF crée un modèle (montant fixe, taxe avec base, montant à saisir), audité ; la saisie le lit, aucune écriture créée', async () => {
    const s = await societe('Modèles création');
    const raf = await personne([RoleCode.FinManager]);
    const res = await appel('POST', raf.token, `/dossiers/${s.id}/modeles`, loyer(s));
    expect(res.status).toBe(201);
    const m = res.body as Modele;
    expect(m).toMatchObject({ nom: 'Loyer du bureau', journal: { id: s.od, code: 'OD' }, libelle: 'Loyer du mois', actif: true, version: 1 });
    expect(m.lignes.map((l) => [l.rang, l.compte.numero, l.sens, l.montant, l.codeTaxe?.code ?? null, l.base, l.libelle])).toEqual([
      [1, '613000', 'D', 500000, null, null, 'Loyer'],
      [2, '445200', 'D', null, 'TVAD', 500000, null],
      [3, '401100', 'C', null, null, null, null],
    ]);
    const [audit] = await audits(m.id);
    expect(audit).toMatchObject({ action: 'CREATE', entity_type: 'ModeleEcriture', new_value: { dossierId: s.id, nom: 'Loyer du bureau' } });
    expect(await q(`SELECT count(*)::int AS n FROM comptabilite.piece WHERE dossier_id = $1`, [s.id])).toEqual([{ n: 0 }]);

    const saisie = await personne([RoleCode.FinClerk]);
    const liste = await appel('GET', saisie.token, `/dossiers/${s.id}/modeles`);
    expect(liste.status).toBe(200);
    expect((liste.body as Modele[]).map((x) => x.nom)).toEqual(['Loyer du bureau']);
  });

  it('droits : lecture pour qui saisit, tenue pour le RAF et le comptable ; 401 ; 403', async () => {
    const s = await societe('Modèles droits');
    const statut = async (roles: RoleCode[], methode: 'GET' | 'POST', nom: string) => {
      const { token } = await personne(roles);
      return (await appel(methode, token, `/dossiers/${s.id}/modeles`, methode === 'POST' ? loyer(s, nom) : undefined)).status;
    };
    expect(await statut([RoleCode.FinAccountant], 'POST', 'Comptable')).toBe(201);
    expect(await statut([RoleCode.FinClerk], 'POST', 'Saisie')).toBe(403);
    expect(await statut([RoleCode.FinController], 'POST', 'Contrôle')).toBe(403);
    for (const role of ROLES_FINANCE) {
      const attendu = [RoleCode.FinClerk, RoleCode.FinAccountant, RoleCode.FinManager].includes(role) ? 200 : 403;
      expect([role, await statut([role], 'GET', '')]).toEqual([role, attendu]);
    }
    expect((await appel('GET', undefined, `/dossiers/${s.id}/modeles`)).status).toBe(401);
    const { token: rh } = await personne([RoleCode.Hr]);
    expect((await appel('GET', rh, `/dossiers/${s.id}/modeles`)).status).toBe(403);
  });

  it('refus lisibles : compte d’une autre société, collectif, journal d’à-nouveaux, nom en double (casse), modèle déséquilibré', async () => {
    const s = await societe('Modèles refus');
    const autre = await societe('Modèles refus (autre)');
    const raf = await personne([RoleCode.FinManager]);
    expect((await appel('POST', raf.token, `/dossiers/${s.id}/modeles`, loyer(s, 'Loyer'))).status).toBe(201);
    const refus = async (corps: unknown) => {
      const res = await appel('POST', raf.token, `/dossiers/${s.id}/modeles`, corps);
      return [res.status, (res.body as { detail?: string }).detail];
    };
    expect(
      await refus({
        ...loyer(s, 'Étranger'),
        lignes: [
          { compteId: autre.c['613000'], sens: 'D' },
          { compteId: s.c['401100'], sens: 'C' },
        ],
      }),
    ).toEqual([400, 'Ligne 1 : compte introuvable dans cette société.']);
    expect(
      await refus({
        ...loyer(s, 'Collectif'),
        lignes: [
          { compteId: s.c['400000'], sens: 'D' },
          { compteId: s.c['401100'], sens: 'C' },
        ],
      }),
    ).toEqual([400, 'Ligne 1 : le compte 400000 est collectif.']);
    expect(await refus({ ...loyer(s, 'À-nouveaux'), journalId: s.an })).toEqual([400, 'Le journal AN est réservé aux à-nouveaux.']);
    expect(await refus(loyer(s, 'LOYER'))).toEqual([400, 'Un modèle « LOYER » existe déjà dans cette société.']);
    expect(
      await refus({
        ...loyer(s, 'Bancal'),
        lignes: [
          { compteId: s.c['613000'], sens: 'D', montant: 100 },
          { compteId: s.c['401100'], sens: 'C', montant: 90 },
        ],
      }),
    ).toEqual([400, 'Toutes les lignes ont un montant fixe : le modèle doit être équilibré (total des débits égal au total des crédits).']);
  });

  it('modifier avec la version lue (lignes remplacées, audit avant et après) ; version périmée : 409', async () => {
    const s = await societe('Modèles modification');
    const comptable = await personne([RoleCode.FinAccountant]);
    const m = (await appel('POST', comptable.token, `/dossiers/${s.id}/modeles`, loyer(s))).body as Modele;
    const nouveau = {
      ...loyer(s, 'Loyer et charges'),
      version: 1,
      lignes: [
        { compteId: s.c['613000'], sens: 'D' },
        { compteId: s.c['401100'], sens: 'C' },
      ],
    };
    const res = await appel('PUT', comptable.token, `/dossiers/${s.id}/modeles/${m.id}`, nouveau);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nom: 'Loyer et charges', version: 2 });
    expect((res.body as Modele).lignes.map((l) => l.compte.numero)).toEqual(['613000', '401100']);
    expect((await appel('PUT', comptable.token, `/dossiers/${s.id}/modeles/${m.id}`, nouveau)).status).toBe(409);
    const [, maj] = await audits(m.id);
    expect(maj).toMatchObject({ action: 'UPDATE', old_value: { nom: 'Loyer du bureau' }, new_value: { nom: 'Loyer et charges' } });
    expect((maj.old_value as { lignes: unknown[] }).lignes).toHaveLength(3);
  });

  it('désactiver et réactiver, jamais supprimer : la liste ordinaire n’a que les actifs ; déjà dans cet état : 409', async () => {
    const s = await societe('Modèles état');
    const raf = await personne([RoleCode.FinManager]);
    const m = (await appel('POST', raf.token, `/dossiers/${s.id}/modeles`, loyer(s))).body as Modele;
    const etat = (actif: boolean, version: number) => appel('PUT', raf.token, `/dossiers/${s.id}/modeles/${m.id}/etat`, { actif, version });
    expect((await etat(false, 1)).body).toMatchObject({ actif: false, version: 2 });
    expect((await etat(false, 2)).status).toBe(409);
    expect(((await appel('GET', raf.token, `/dossiers/${s.id}/modeles`)).body as Modele[]).length).toBe(0);
    expect(((await appel('GET', raf.token, `/dossiers/${s.id}/modeles?inactifs=true`)).body as Modele[]).map((x) => x.actif)).toEqual([false]);
    expect((await etat(true, 2)).body).toMatchObject({ actif: true, version: 3 });
    const [, desactive] = await audits(m.id);
    expect(desactive).toMatchObject({ old_value: { actif: true }, new_value: { actif: false } });
  });

  it('périmètre (D124) : société hors habilitation et modèle d’une autre société sont introuvables', async () => {
    const tete = await societe('Modèles périmètre tête');
    const filiale = await societe('Modèles périmètre filiale', tete.id);
    const admin = await personne([RoleCode.FinManager]);
    await q(`INSERT INTO comptabilite.habilitation (personne_id, portee, dossier_id) VALUES ($1, 'GROUPE', NULL)`, [admin.id]);
    const deFiliale = (await appel('POST', admin.token, `/dossiers/${filiale.id}/modeles`, loyer(filiale))).body as Modele;
    const raf = await personne([RoleCode.FinManager]);
    expect((await appel('GET', raf.token, `/dossiers/${filiale.id}/modeles`)).status).toBe(404);
    expect((await appel('POST', raf.token, `/dossiers/${filiale.id}/modeles`, loyer(filiale, 'Autre'))).status).toBe(404);
    expect((await appel('PUT', raf.token, `/dossiers/${tete.id}/modeles/${deFiliale.id}/etat`, { actif: false, version: 1 })).status).toBe(404);
  });

  it('garanties en base (M1 à M5) : pas de suppression, pas de compte étranger, taxe sans montant, version d’un pas', async () => {
    const s = await societe('Modèles garanties');
    const autre = await societe('Modèles garanties (autre)');
    const raf = await personne([RoleCode.FinManager]);
    const m = (await appel('POST', raf.token, `/dossiers/${s.id}/modeles`, loyer(s))).body as Modele;
    // le motif compte : sans le déclencheur, la suppression échouerait quand même sur la clé étrangère des lignes
    const refuse = async (sql: string, params: unknown[], motif?: RegExp) => expect(q(sql, params)).rejects.toThrow(motif);
    await refuse(`DELETE FROM comptabilite.modele_ecriture WHERE id = $1`, [m.id], /ne se supprime pas/);
    await refuse(`UPDATE comptabilite.modele_ecriture SET version = version + 2 WHERE id = $1`, [m.id], /version augmente/);
    await refuse(`UPDATE comptabilite.modele_ecriture SET dossier_id = $2, version = version + 1 WHERE id = $1`, [m.id, autre.id], /société figée/);
    await refuse(`INSERT INTO comptabilite.ligne_modele (modele_id, dossier_id, rang, compte_id, sens) VALUES ($1, $2, 9, $3, 'D')`, [
      m.id,
      s.id,
      autre.c['613000'],
    ]);
    await refuse(
      `INSERT INTO comptabilite.ligne_modele (modele_id, dossier_id, rang, compte_id, sens, montant, code_taxe_id, base_taxe) VALUES ($1, $2, 9, $3, 'D', 10, $4, 100)`,
      [m.id, s.id, s.c['445200'], s.tva],
    );
    await refuse(`INSERT INTO comptabilite.ligne_modele (modele_id, dossier_id, rang, compte_id, sens, base_taxe) VALUES ($1, $2, 9, $3, 'D', 100)`, [
      m.id,
      s.id,
      s.c['613000'],
    ]);
    await refuse(`INSERT INTO comptabilite.ligne_modele (modele_id, dossier_id, rang, compte_id, sens) VALUES ($1, $2, 1, $3, 'D')`, [
      m.id,
      s.id,
      s.c['613000'],
    ]);
    await refuse(`INSERT INTO comptabilite.ligne_modele (modele_id, dossier_id, rang, compte_id, sens, montant) VALUES ($1, $2, 9, $3, 'X', 0)`, [
      m.id,
      s.id,
      s.c['613000'],
    ]);
    await refuse(`INSERT INTO comptabilite.modele_ecriture (dossier_id, nom, journal_id, libelle, cree_par) VALUES ($1, 'loyer du BUREAU', $2, 'x', $3)`, [
      s.id,
      s.od,
      raf.id,
    ]);
  });

  it('création d’une société : les modèles actifs sont copiés, avec les comptes, le journal et le code de taxe de la nouvelle société', async () => {
    const tete = await societe('Modèles copie tête');
    const raf = await personne([RoleCode.FinManager]);
    expect((await appel('POST', raf.token, `/dossiers/${tete.id}/modeles`, loyer(tete))).status).toBe(201);
    const inactif = (await appel('POST', raf.token, `/dossiers/${tete.id}/modeles`, loyer(tete, 'Ancien'))).body as Modele;
    await appel('PUT', raf.token, `/dossiers/${tete.id}/modeles/${inactif.id}/etat`, { actif: false, version: 1 });
    const admin = await personne([RoleCode.AccountsAdmin]);
    const res = await appel('POST', admin.token, '/societes', { raisonSociale: 'Filiale avec modèles', societeMereId: tete.id });
    expect(res.status).toBe(201);
    const { id, copie } = res.body as { id: string; copie: { modeles: number } };
    expect(copie.modeles).toBe(1);
    const lignes = await q(
      `SELECT m.nom, j.dossier_id AS journal_dossier, j.code AS journal, c.numero, c.dossier_id AS compte_dossier, t.code AS taxe, l.base_taxe::int AS base
         FROM comptabilite.modele_ecriture m JOIN comptabilite.journal j ON j.id = m.journal_id
         JOIN comptabilite.ligne_modele l ON l.modele_id = m.id JOIN comptabilite.compte c ON c.id = l.compte_id
         LEFT JOIN comptabilite.code_taxe t ON t.id = l.code_taxe_id
        WHERE m.dossier_id = $1 ORDER BY l.rang`,
      [id],
    );
    expect(lignes).toEqual([
      { nom: 'Loyer du bureau', journal_dossier: id, journal: 'OD', numero: '613000', compte_dossier: id, taxe: null, base: null },
      { nom: 'Loyer du bureau', journal_dossier: id, journal: 'OD', numero: '445200', compte_dossier: id, taxe: 'TVAD', base: 500000 },
      { nom: 'Loyer du bureau', journal_dossier: id, journal: 'OD', numero: '401100', compte_dossier: id, taxe: null, base: null },
    ]);
  });
});

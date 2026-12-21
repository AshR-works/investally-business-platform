import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { RoleCode } from '@investally/acces';
import { Api, createUserWithRoles, mfaSession, startRbacApp } from './support/rbac-http';
import { TestApp } from './support/test-app';

const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

const ROLES_FINANCE = [RoleCode.FinManager, RoleCode.FinAccountant, RoleCode.FinController, RoleCode.FinSignatory, RoleCode.FinClerk];

interface Societe {
  id: string;
  raisonSociale: string;
  sigle: string | null;
  formeJuridique: string | null;
  identifiantFiscal: string | null;
  rccm: string | null;
  activite: string | null;
  regimeFiscal: string | null;
  societeMereId: string | null;
  societeMere: string | null;
  devise: string;
  copie?: { comptes: number; journaux: number; codesTaxe: number; versionsTaxe: number; modeles: number };
}

/**
 * G-b (D124, ADR-0025, défauts D127) : création d'une société rattachée, avec copie du plan de comptes, des journaux et des codes
 * de taxe d'une société du groupe et ouverture du premier exercice ; fiche d'identité modifiable et auditée ; noms des personnes
 * dans la liste des habilitations et recherche d'une personne à habiliter.
 */
describeDb('Sociétés du groupe : création, copie, identité (G-b)', () => {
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

  const personne = async (roles: RoleCode[], nom?: string) => {
    const { email } = await createUserWithRoles(t, roles, nom ? { name: nom } : {});
    return mfaSession(t, api, email);
  };
  const appel = (methode: string, token: string, chemin: string, body?: unknown) =>
    api.call(methode, `/api/v1${chemin}`, { token, ip: ip(), ...(body === undefined ? {} : { body }) });

  /** Tête de groupe paramétrée : trois comptes (dont un inactif), deux journaux (dont un avec contrepartie), un code de taxe à deux versions. */
  const teteParametree = async (nom: string) => {
    const [{ id }] = await q(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes, tolerance_taxe) VALUES ($1, 'CM', 'CEMAC', 'XAF', 6, 3) RETURNING id`,
      [nom],
    );
    await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2026-01-01', '2026-12-31')`, [id]);
    const compte = async (numero: string, libelle: string, actif = true) =>
      (await q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle, actif) VALUES ($1, $2, $3, $4) RETURNING id`, [id, numero, libelle, actif]))[0]
        .id as string;
    const banque = await compte('521000', 'Banque');
    const tva = await compte('443100', 'TVA facturée');
    await compte('472100', 'Compte propre à la société de bourse', false);
    await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type, compte_contrepartie_id) VALUES ($1, 'BQ1', 'Banque', 'BANQUE', $2)`, [
      id,
      banque,
    ]);
    await q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'OD', 'Opérations diverses', 'OD')`, [id]);
    const [{ id: code }] = await q(
      `INSERT INTO comptabilite.code_taxe (dossier_id, code, libelle, sens, compte_taxe_id) VALUES ($1, 'TVAC', 'TVA collectée', 'VENTE', $2) RETURNING id`,
      [id, tva],
    );
    await q(`INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, valable_du, valable_au) VALUES ($1, 18, '2020-01-01', '2023-12-31')`, [code]);
    await q(
      `INSERT INTO comptabilite.code_taxe_version (code_taxe_id, taux, taux_principal, taux_additionnel, valable_du) VALUES ($1, 19.25, 17.5, 10, '2024-01-01')`,
      [code],
    );
    return id as string;
  };

  /** Les seuls champs que la route de la fiche accepte (les autres sont refusés, 400). */
  const fiche = (s: Societe) => ({
    raisonSociale: s.raisonSociale,
    sigle: s.sigle,
    formeJuridique: s.formeJuridique,
    identifiantFiscal: s.identifiantFiscal,
    rccm: s.rccm,
    activite: s.activite,
    regimeFiscal: s.regimeFiscal,
  });

  const identite = {
    raisonSociale: '  Investudy   SARL  ',
    sigle: 'IVS',
    formeJuridique: 'SARL',
    identifiantFiscal: 'M000000000000X',
    rccm: 'RC/DLA/2026/B/0001',
    activite: 'Formation',
    regimeFiscal: 'Réel',
  };

  it('crée une société rattachée : identité nettoyée, paramétrage copié avec les mêmes numéros, premier exercice ouvert, audit', async () => {
    const tete = await teteParametree('Investally (essai création)');
    const admin = await personne([RoleCode.AccountsAdmin]);
    const res = await appel('POST', admin.token, '/societes', { ...identite, societeMereId: tete });
    expect(res.status).toBe(201);
    const creee = res.body as Societe;
    expect(creee).toMatchObject({
      raisonSociale: 'Investudy SARL',
      sigle: 'IVS',
      identifiantFiscal: 'M000000000000X',
      societeMereId: tete,
      societeMere: 'Investally (essai création)',
      devise: 'XAF',
      copie: { comptes: 3, journaux: 2, codesTaxe: 1, versionsTaxe: 2, modeles: 0 },
    });

    const [dossier] = await q(`SELECT pays, zone, longueur_comptes, tolerance_taxe FROM comptabilite.dossier WHERE id = $1`, [creee.id]);
    expect(dossier).toEqual({ pays: 'CM', zone: 'CEMAC', longueur_comptes: 6, tolerance_taxe: 3 });
    expect(await q(`SELECT numero, actif FROM comptabilite.compte WHERE dossier_id = $1 ORDER BY numero`, [creee.id])).toEqual([
      { numero: '443100', actif: true },
      { numero: '472100', actif: false },
      { numero: '521000', actif: true },
    ]);
    // Contrepartie et compte de taxe pointent vers les comptes de la NOUVELLE société, pas vers ceux de la source.
    const [journal] = await q(
      `SELECT c.numero, c.dossier_id FROM comptabilite.journal j JOIN comptabilite.compte c ON c.id = j.compte_contrepartie_id WHERE j.dossier_id = $1 AND j.code = 'BQ1'`,
      [creee.id],
    );
    expect(journal).toEqual({ numero: '521000', dossier_id: creee.id });
    const versions = await q(
      `SELECT c.numero, v.taux::text, v.taux_principal::text, v.valable_du::text, v.valable_au::text
         FROM comptabilite.code_taxe t JOIN comptabilite.compte c ON c.id = t.compte_taxe_id JOIN comptabilite.code_taxe_version v ON v.code_taxe_id = t.id
        WHERE t.dossier_id = $1 ORDER BY v.valable_du`,
      [creee.id],
    );
    expect(versions).toEqual([
      { numero: '443100', taux: '18.0000', taux_principal: null, valable_du: '2020-01-01', valable_au: '2023-12-31' },
      { numero: '443100', taux: '19.2500', taux_principal: '17.5000', valable_du: '2024-01-01', valable_au: null },
    ]);
    // G-5 : les dates de l'exercice de la société copiée ; la base crée les douze périodes.
    expect(await q(`SELECT debut::text, fin::text FROM comptabilite.exercice WHERE dossier_id = $1`, [creee.id])).toEqual([
      { debut: '2026-01-01', fin: '2026-12-31' },
    ]);
    const [{ n }] = await q(
      `SELECT count(*)::int AS n FROM comptabilite.periode p JOIN comptabilite.exercice e ON e.id = p.exercice_id WHERE e.dossier_id = $1`,
      [creee.id],
    );
    expect(n).toBe(12);
    // La source est intacte.
    expect((await q(`SELECT count(*)::int AS n FROM comptabilite.compte WHERE dossier_id = $1`, [tete]))[0].n).toBe(3);

    const [audit] = await q(`SELECT user_id, new_value FROM audit.audit_logs WHERE entity_type = 'Dossier' AND entity_id = $1 AND action = 'CREATE'`, [
      creee.id,
    ]);
    expect(audit.user_id).toBe(admin.userId);
    expect(audit.new_value).toMatchObject({ raisonSociale: 'Investudy SARL', societeMereId: tete, sourceId: tete, copie: { comptes: 3 } });
  });

  it('dates d’exercice données, autre société copiée ; refus : mère rattachée, nom déjà pris, dates incohérentes, sociétés inconnues', async () => {
    const tete = await teteParametree('Investally (essai refus)');
    const admin = await personne([RoleCode.EmergencyAdmin]);
    const premiere = (await appel('POST', admin.token, '/societes', { raisonSociale: 'Première filiale (essai refus)', societeMereId: tete })).body as Societe;

    const seconde = await appel('POST', admin.token, '/societes', {
      raisonSociale: 'Seconde filiale (essai refus)',
      societeMereId: tete,
      sourceId: premiere.id,
      debut: '2026-07-01',
      fin: '2027-06-30',
    });
    expect(seconde.status).toBe(201);
    expect((seconde.body as Societe).copie).toEqual({ comptes: 3, journaux: 2, codesTaxe: 1, versionsTaxe: 2, modeles: 0 });
    expect(await q(`SELECT debut::text, fin::text FROM comptabilite.exercice WHERE dossier_id = $1`, [(seconde.body as Societe).id])).toEqual([
      { debut: '2026-07-01', fin: '2027-06-30' },
    ]);

    const refus = async (corps: Record<string, unknown>) => (await appel('POST', admin.token, '/societes', corps)).status;
    expect(await refus({ raisonSociale: 'Petite-fille', societeMereId: premiere.id })).toBe(400);
    expect(await refus({ raisonSociale: 'première FILIALE (essai refus)', societeMereId: tete })).toBe(409);
    expect(await refus({ raisonSociale: 'Dates', societeMereId: tete, debut: '2026-07-01' })).toBe(400);
    expect(await refus({ raisonSociale: 'Dates', societeMereId: tete, debut: '2026-07-01', fin: '2026-06-30' })).toBe(400);
    expect(await refus({ raisonSociale: 'Dates', societeMereId: tete, debut: '2026-02-30', fin: '2026-12-31' })).toBe(400);
    expect(await refus({ raisonSociale: ' ', societeMereId: tete })).toBe(400);
    expect(await refus({ raisonSociale: 'Sigle trop long', sigle: 'x'.repeat(21), societeMereId: tete })).toBe(400);
    expect(await refus({ raisonSociale: 'Mère inconnue', societeMereId: randomUUID() })).toBe(404);
    expect(await refus({ raisonSociale: 'Source inconnue', societeMereId: tete, sourceId: randomUUID() })).toBe(404);
    expect(await refus({ raisonSociale: 'Sans mère' })).toBe(400);
    // Rien n'a été créé par les refus.
    expect((await q(`SELECT count(*)::int AS n FROM comptabilite.dossier WHERE societe_mere_id = $1`, [tete]))[0].n).toBe(2);
  });

  it('une erreur pendant la copie annule tout : ni société, ni compte, ni audit', async () => {
    const tete = await teteParametree('Investally (essai annulation)');
    const admin = await personne([RoleCode.AccountsAdmin]);
    // L'ouverture de l'exercice est la dernière étape : une contrainte d'essai la fait refuser par la base, après la copie.
    await q(`ALTER TABLE comptabilite.exercice ADD CONSTRAINT essai_annulation CHECK (debut <> '2031-01-01')`);
    try {
      const res = await appel('POST', admin.token, '/societes', {
        raisonSociale: 'Filiale annulée',
        societeMereId: tete,
        debut: '2031-01-01',
        fin: '2031-12-31',
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
    } finally {
      await q(`ALTER TABLE comptabilite.exercice DROP CONSTRAINT essai_annulation`);
    }
    expect((await q(`SELECT count(*)::int AS n FROM comptabilite.dossier WHERE raison_sociale = 'Filiale annulée'`))[0].n).toBe(0);
    expect(
      (
        await q(`SELECT count(*)::int AS n FROM comptabilite.compte c JOIN comptabilite.dossier d ON d.id = c.dossier_id WHERE d.societe_mere_id = $1`, [tete])
      )[0].n,
    ).toBe(0);
  });

  it('garantie en base : une raison sociale vide est refusée, même sans passer par l’API', async () => {
    await expect(
      q(`INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('   ', 'CM', 'CEMAC', 'XAF', 6)`),
    ).rejects.toThrow(/dossier_raison_sociale_renseignee/);
  });

  it('fiche d’identité : modifiée et auditée champ par champ ; sans changement, pas d’audit ; nom déjà pris refusé', async () => {
    const tete = await teteParametree('Investally (essai fiche)');
    const admin = await personne([RoleCode.AccountsAdmin]);
    const filiale = (await appel('POST', admin.token, '/societes', { ...identite, raisonSociale: 'Filiale (essai fiche)', societeMereId: tete }))
      .body as Societe;

    const modif = await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, {
      raisonSociale: 'Filiale (essai fiche)',
      sigle: '',
      formeJuridique: 'SA',
      identifiantFiscal: identite.identifiantFiscal,
      rccm: identite.rccm,
      activite: identite.activite,
      regimeFiscal: identite.regimeFiscal,
    });
    expect(modif.status).toBe(200);
    expect(modif.body).toMatchObject({ sigle: null, formeJuridique: 'SA' });
    const audits = await q(`SELECT old_value, new_value FROM audit.audit_logs WHERE entity_type = 'Dossier' AND entity_id = $1 AND action = 'UPDATE'`, [
      filiale.id,
    ]);
    expect(audits).toEqual([{ old_value: { sigle: 'IVS', formeJuridique: 'SARL' }, new_value: { sigle: null, formeJuridique: 'SA' } }]);

    // Même fiche renvoyée : rien ne change, rien n'est audité.
    expect((await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, fiche(modif.body as Societe))).status).toBe(200);
    expect(
      (await q(`SELECT count(*)::int AS n FROM audit.audit_logs WHERE entity_type = 'Dossier' AND entity_id = $1 AND action = 'UPDATE'`, [filiale.id]))[0].n,
    ).toBe(1);

    expect((await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, { raisonSociale: 'investally (ESSAI FICHE)' })).status).toBe(409);
    expect((await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, { raisonSociale: '' })).status).toBe(400);
    // La devise, la société mère et le reste du paramétrage ne passent pas par la fiche.
    expect((await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, { raisonSociale: 'Filiale (essai fiche)', devise: 'XOF' })).status).toBe(400);
    expect((await appel('PUT', admin.token, `/societes/${filiale.id}/identite`, { raisonSociale: 'Filiale (essai fiche)', societeMereId: null })).status).toBe(
      400,
    );
    expect((await appel('PUT', admin.token, `/societes/${randomUUID()}/identite`, { raisonSociale: 'Inconnue' })).status).toBe(404);
    expect((await appel('PUT', admin.token, `/societes/pas-un-identifiant/identite`, { raisonSociale: 'Inconnue' })).status).toBe(400);
    // La tête de groupe aussi a sa fiche.
    expect((await appel('PUT', admin.token, `/societes/${tete}/identite`, { raisonSociale: 'Investally (essai fiche)', sigle: 'INV' })).status).toBe(200);
  });

  it('droits : création et fiche réservées à qui gère les sociétés (403), sans jeton 401 ; liste et fiche selon le périmètre', async () => {
    const tete = await teteParametree('Investally (essai droits)');
    const admin = await personne([RoleCode.AccountsAdmin]);
    const filiale = (await appel('POST', admin.token, '/societes', { raisonSociale: 'Filiale (essai droits)', societeMereId: tete })).body as Societe;

    const finance = await personne(ROLES_FINANCE);
    expect((await appel('POST', finance.token, '/societes', { raisonSociale: 'Interdite', societeMereId: tete })).status).toBe(403);
    expect((await appel('PUT', finance.token, `/societes/${tete}/identite`, { raisonSociale: 'Interdite' })).status).toBe(403);
    expect((await api.call('GET', '/api/v1/societes', { ip: ip() })).status).toBe(401);
    expect((await api.call('POST', '/api/v1/societes', { ip: ip(), body: { raisonSociale: 'x', societeMereId: tete } })).status).toBe(401);

    // Sans habilitation : la tête de groupe seulement.
    const ids = ((await appel('GET', finance.token, '/societes')).body as Societe[]).map((s) => s.id);
    expect(ids).toContain(tete);
    expect(ids).not.toContain(filiale.id);
    expect((await appel('GET', finance.token, `/societes/${tete}`)).status).toBe(200);
    expect((await appel('GET', finance.token, `/societes/${filiale.id}`)).status).toBe(404);
    // Habilitée sur la filiale par l'administrateur : elle la voit, et plus la tête.
    await appel('POST', admin.token, '/habilitations', { personneId: finance.userId, portee: 'SOCIETE', dossierId: filiale.id });
    expect(((await appel('GET', finance.token, '/societes')).body as Societe[]).map((s) => s.id)).toEqual([filiale.id]);
    expect((await appel('GET', finance.token, `/societes/${filiale.id}`)).body).toMatchObject({ societeMere: 'Investally (essai droits)' });
    // L'administrateur voit tout le groupe, tête d'abord.
    const toutes = (await appel('GET', admin.token, '/societes')).body as Societe[];
    expect(toutes.findIndex((s) => s.id === tete)).toBeLessThan(toutes.findIndex((s) => s.id === filiale.id));
  });

  it('habilitations : nom des personnes, recherche d’une personne ; service des comptes arrêté : liste sans les noms, recherche 503', async () => {
    const tete = await teteParametree('Investally (essai noms)');
    const admin = await personne([RoleCode.AccountsAdmin]);
    const cible = await personne(ROLES_FINANCE, 'Awa Nkemdirim (essai noms)');
    await appel('POST', admin.token, '/habilitations', { personneId: cible.userId, portee: 'SOCIETE', dossierId: tete });

    const liste = (await appel('GET', admin.token, '/habilitations')).body as {
      habilitations: Array<{ personneId: string; personneNom: string | null }>;
      nomsDisponibles: boolean;
    };
    expect(liste.nomsDisponibles).toBe(true);
    expect(liste.habilitations.find((h) => h.personneId === cible.userId)?.personneNom).toBe('Awa Nkemdirim (essai noms)');

    const trouves = (await appel('GET', admin.token, `/habilitations/personnes?recherche=${encodeURIComponent('nkemdirim')}`)).body as Array<{
      id: string;
      nom: string;
    }>;
    expect(trouves).toEqual([expect.objectContaining({ id: cible.userId, nom: 'Awa Nkemdirim (essai noms)' })]);
    expect((await appel('GET', admin.token, '/habilitations/personnes?recherche=a')).status).toBe(400);
    expect((await appel('GET', admin.token, '/habilitations/personnes')).status).toBe(400);
    expect((await appel('GET', cible.token, '/habilitations/personnes?recherche=awa')).status).toBe(403);

    // La session de l'administrateur est mémorisée 60 s : on peut arrêter le service des comptes sans le déconnecter.
    await t.comptes.arreter();
    try {
      const sansNoms = (await appel('GET', admin.token, '/habilitations')).body as {
        habilitations: Array<{ personneNom: string | null }>;
        nomsDisponibles: boolean;
      };
      expect(sansNoms.nomsDisponibles).toBe(false);
      expect(sansNoms.habilitations.every((h) => h.personneNom === null)).toBe(true);
      expect((await appel('GET', admin.token, '/habilitations/personnes?recherche=awa')).status).toBe(503);
    } finally {
      await t.comptes.demarrer();
    }
  });
});

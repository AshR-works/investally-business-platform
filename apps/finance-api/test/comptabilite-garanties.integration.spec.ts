import { createHash, randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';

/**
 * R1a-2 (D100) : garanties comptables portées par PostgreSQL (migration `r1a2_schema_comptable`).
 * Chaque test parle SQL directement, sans le code de l'API : c'est la base qui doit refuser, quel que soit l'écrivain.
 * G1 montants · G2 pièce validée intangible · G3 équilibre · G4 numérotation · G5 périodes · G6 chaînage · G7 exercices · G8 plan et journaux.
 */
const describeDb = process.env.DATABASE_URL && process.env.RUN_DB_TESTS === '1' ? describe : describe.skip;

describeDb('Garanties comptables en base (PostgreSQL)', () => {
  let pool: Pool;
  const VALIDEUR = randomUUID();
  const AUTEUR = randomUUID();

  beforeAll(() => {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 45 });
  });
  afterAll(async () => {
    await pool.end();
  });

  const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> => (await pool.query(sql, params)).rows as T[];
  const un = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T> => (await q<T>(sql, params))[0];

  interface Dossier {
    id: string;
    exercice: string;
    comptes: Record<'banque' | 'achat' | 'fournisseur' | 'capital', string>;
    journaux: Record<'od' | 'banque' | 'an', string>;
  }

  /** Un dossier neuf par test : exercice 2027, quatre comptes, trois journaux. */
  async function dossier(): Promise<Dossier> {
    const { id } = await un<{ id: string }>(
      `INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('Essai', 'CM', 'CEMAC', 'XAF', 6) RETURNING id`,
    );
    const { id: exercice } = await un<{ id: string }>(
      `INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2027-01-01', '2027-12-31') RETURNING id`,
      [id],
    );
    const compte = async (numero: string, libelle: string, collectif = false) =>
      (
        await un<{ id: string }>(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle, collectif) VALUES ($1, $2, $3, $4) RETURNING id`, [
          id,
          numero,
          libelle,
          collectif,
        ])
      ).id;
    const comptes = {
      banque: await compte('521000', 'Banque'),
      achat: await compte('601000', 'Achats'),
      fournisseur: await compte('401000', 'Fournisseurs', true),
      capital: await compte('101000', 'Capital'),
    };
    const journal = async (code: string, type: string, contrepartie: string | null = null) =>
      (
        await un<{ id: string }>(
          `INSERT INTO comptabilite.journal (dossier_id, code, libelle, type, compte_contrepartie_id) VALUES ($1, $2, $2, $3, $4) RETURNING id`,
          [id, code, type, contrepartie],
        )
      ).id;
    const journaux = { od: await journal('OD', 'OD'), banque: await journal('BQ', 'BANQUE', comptes.banque), an: await journal('AN', 'A_NOUVEAUX') };
    return { id, exercice, comptes, journaux };
  }

  type LigneEssai = { compte: string; debit?: number | string; credit?: number | string; tiers?: string | null };

  async function brouillon(
    d: Dossier,
    lignes: LigneEssai[],
    options: { journal?: string; date?: string; libelle?: string; origine?: string; exercice?: string; contrepasse?: string } = {},
  ): Promise<string> {
    const { id } = await un<{ id: string }>(
      `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, origine, cree_par, piece_contrepassee_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        d.id,
        options.journal ?? d.journaux.od,
        options.exercice ?? d.exercice,
        options.date ?? '2027-03-15',
        options.libelle ?? 'Essai',
        options.origine ?? 'SAISIE',
        AUTEUR,
        options.contrepasse ?? null,
      ],
    );
    let rang = 1;
    for (const l of lignes) {
      await q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, tiers_id, debit, credit) VALUES ($1, $2, $3, $4, $5, $6)`, [
        id,
        rang++,
        l.compte,
        l.tiers ?? null,
        l.debit ?? 0,
        l.credit ?? 0,
      ]);
    }
    return id;
  }

  const equilibree = (d: Dossier, montant = 100_000): LigneEssai[] => [
    { compte: d.comptes.achat, debit: montant },
    { compte: d.comptes.banque, credit: montant },
  ];

  const valider = (piece: string, extra = '') =>
    q(`UPDATE comptabilite.piece SET statut = 'VALIDEE', valide_par = $2 ${extra} WHERE id = $1`, [piece, VALIDEUR]);

  const piece = (id: string) =>
    un<{
      statut: string;
      numero: string | null;
      rang_chaine: string | null;
      empreinte: Buffer | null;
      empreinte_precedente: Buffer | null;
      libelle: string;
      date_piece: string;
      journal_id: string;
      exercice_id: string;
      dossier_id: string;
    }>(
      `SELECT statut, numero, rang_chaine, empreinte, empreinte_precedente, libelle, to_char(date_piece, 'YYYY-MM-DD') AS date_piece, journal_id, exercice_id, dossier_id FROM comptabilite.piece WHERE id = $1`,
      [id],
    );

  const verifier = (d: Dossier) => q<{ piece_id: string | null; anomalie: string }>(`SELECT * FROM comptabilite.verifier_chaine($1)`, [d.id]);

  /** Modifie la base en contournant les déclencheurs (super-utilisateur de la base jetable) : simule une falsification. */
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

  it('D70 et D102 : aucune clé étrangère d’un schéma vers un autre ; le noyau comptable tient dans `comptabilite`', async () => {
    const croisees = await q(
      `SELECT c.conname FROM pg_constraint c
         JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
         JOIN pg_class r ON r.oid = c.confrelid JOIN pg_namespace m ON m.oid = r.relnamespace
        WHERE c.contype = 'f' AND n.nspname <> m.nspname`,
    );
    expect(croisees).toEqual([]);
    const tables = await q<{ table_name: string }>(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'comptabilite' ORDER BY table_name`);
    expect(tables.map((t) => t.table_name)).toEqual([
      'code_taxe',
      'code_taxe_version',
      'compte',
      'compteur_piece',
      'controle_chaine',
      'dossier',
      'exercice',
      'habilitation',
      'journal',
      'ligne',
      'ligne_modele',
      'modele_ecriture',
      'periode',
      'piece',
    ]);
    expect(await q(`SELECT 1 FROM information_schema.schemata WHERE schema_name = 'parametrage'`)).toEqual([]);
  });

  describe('G1 — montants entiers en francs', () => {
    it('refuse un montant négatif, une ligne à débit et crédit, une ligne vide et un montant décimal', async () => {
      const d = await dossier();
      await expect(brouillon(d, [{ compte: d.comptes.achat, debit: -5 }])).rejects.toThrow(/ligne_debit_ou_credit/);
      await expect(brouillon(d, [{ compte: d.comptes.achat, debit: 5, credit: 5 }])).rejects.toThrow(/ligne_debit_ou_credit/);
      await expect(brouillon(d, [{ compte: d.comptes.achat }])).rejects.toThrow(/ligne_debit_ou_credit/);
      await expect(brouillon(d, [{ compte: d.comptes.achat, debit: '10.5' }])).rejects.toThrow(/bigint/);
    });

    it('accepte les grands montants exacts (au-delà de 2^53 francs)', async () => {
      const d = await dossier();
      const grand = '9007199254740993';
      const id = await brouillon(d, [
        { compte: d.comptes.achat, debit: grand },
        { compte: d.comptes.banque, credit: grand },
      ]);
      await valider(id);
      const { total } = await un<{ total: string }>(`SELECT sum(debit)::text AS total FROM comptabilite.ligne WHERE piece_id = $1`, [id]);
      expect(total).toBe(grand);
    });
  });

  describe('G3 — équilibre et deux lignes', () => {
    it('refuse une pièce déséquilibrée ou d’une seule ligne, valide une pièce équilibrée', async () => {
      const d = await dossier();
      const bancale = await brouillon(d, [
        { compte: d.comptes.achat, debit: 100 },
        { compte: d.comptes.banque, credit: 99 },
      ]);
      await expect(valider(bancale)).rejects.toThrow(/déséquilibrée : débit 100 et crédit 99/);
      const seule = await brouillon(d, [{ compte: d.comptes.achat, debit: 100 }]);
      await expect(valider(seule)).rejects.toThrow(/au moins deux lignes/);
      expect((await piece(bancale)).statut).toBe('BROUILLON');

      const bonne = await brouillon(d, [
        { compte: d.comptes.achat, debit: 60 },
        { compte: d.comptes.achat, debit: 40 },
        { compte: d.comptes.banque, credit: 100 },
      ]);
      await valider(bonne);
      expect(await piece(bonne)).toMatchObject({ statut: 'VALIDEE', numero: '1', rang_chaine: '1' });
    });

    it('exige le valideur, refuse une pièce créée directement validée et un numéro posé par le code', async () => {
      const d = await dossier();
      const id = await brouillon(d, equilibree(d));
      await expect(q(`UPDATE comptabilite.piece SET statut = 'VALIDEE' WHERE id = $1`, [id])).rejects.toThrow(/valideur est obligatoire/);
      await expect(
        // Même avec un numéro, un rang et une empreinte cohérents : la validation ne passe que par la base.
        q(
          `INSERT INTO comptabilite.piece (dossier_id, journal_id, exercice_id, date_piece, libelle, statut, numero, valide_le, valide_par, rang_chaine, empreinte, cree_par)
           VALUES ($1, $2, $3, '2027-03-01', 'x', 'VALIDEE', 1, now(), $4, 1, sha256('x'), $4)`,
          [d.id, d.journaux.od, d.exercice, AUTEUR],
        ),
      ).rejects.toThrow(/naît en brouillon/);
      await expect(q(`UPDATE comptabilite.piece SET numero = 7 WHERE id = $1`, [id])).rejects.toThrow(/piece_statut_coherent/);
      // Un numéro proposé au moment de la validation est remplacé par celui du compteur.
      await valider(id, ', numero = 99');
      expect((await piece(id)).numero).toBe('1');
    });
  });

  describe('G2 — pièce validée intangible', () => {
    it('refuse toute modification ou suppression de la pièce et de ses lignes ; un brouillon reste libre', async () => {
      const d = await dossier();
      const id = await brouillon(d, equilibree(d));
      await q(`UPDATE comptabilite.piece SET libelle = 'Corrigé' WHERE id = $1`, [id]);
      await q(`UPDATE comptabilite.ligne SET debit = 200 WHERE piece_id = $1 AND rang = 1`, [id]);
      await q(`UPDATE comptabilite.ligne SET credit = 200 WHERE piece_id = $1 AND rang = 2`, [id]);
      await valider(id);

      await expect(q(`UPDATE comptabilite.piece SET libelle = 'Autre' WHERE id = $1`, [id])).rejects.toThrow(/intangible : modification/);
      await expect(q(`UPDATE comptabilite.piece SET statut = 'BROUILLON', numero = NULL WHERE id = $1`, [id])).rejects.toThrow(/intangible : modification/);
      await expect(q(`DELETE FROM comptabilite.piece WHERE id = $1`, [id])).rejects.toThrow(/intangible : suppression/);
      await expect(q(`UPDATE comptabilite.ligne SET debit = 1 WHERE piece_id = $1 AND rang = 1`, [id])).rejects.toThrow(/lignes ne changent plus/);
      await expect(q(`DELETE FROM comptabilite.ligne WHERE piece_id = $1`, [id])).rejects.toThrow(/lignes ne changent plus/);
      await expect(q(`INSERT INTO comptabilite.ligne (piece_id, rang, compte_id, debit) VALUES ($1, 3, $2, 1)`, [id, d.comptes.achat])).rejects.toThrow(
        /lignes ne changent plus/,
      );
      const autre = await brouillon(d, equilibree(d));
      await expect(q(`UPDATE comptabilite.ligne SET piece_id = $2 WHERE piece_id = $1 AND rang = 1`, [id, autre])).rejects.toThrow(/lignes ne changent plus/);
      await expect(q(`UPDATE comptabilite.ligne SET piece_id = $1 WHERE piece_id = $2 AND rang = 1`, [id, autre])).rejects.toThrow(/lignes ne changent plus/);
      for (const table of ['comptabilite.piece', 'comptabilite.ligne', 'comptabilite.compteur_piece']) {
        await expect(q(`TRUNCATE ${table} CASCADE`)).rejects.toThrow(/TRUNCATE interdit/);
      }

      // Le brouillon se supprime, avec ses lignes.
      await q(`DELETE FROM comptabilite.piece WHERE id = $1`, [autre]);
      expect(await q(`SELECT 1 FROM comptabilite.ligne WHERE piece_id = $1`, [autre])).toHaveLength(0);
      expect(await piece(id)).toMatchObject({ statut: 'VALIDEE', libelle: 'Corrigé' });
    });
  });

  describe('G4 — numérotation sans trou', () => {
    it('numérote par journal et par exercice ; un brouillon supprimé ou une validation refusée ne consomment aucun numéro', async () => {
      const d = await dossier();
      const numeros: string[] = [];
      for (let i = 0; i < 3; i++) {
        const id = await brouillon(d, equilibree(d));
        await valider(id);
        numeros.push((await piece(id)).numero!);
        const jete = await brouillon(d, equilibree(d));
        await q(`DELETE FROM comptabilite.piece WHERE id = $1`, [jete]);
        const bancale = await brouillon(d, [
          { compte: d.comptes.achat, debit: 1 },
          { compte: d.comptes.banque, credit: 2 },
        ]);
        await expect(valider(bancale)).rejects.toThrow(/déséquilibrée/);
      }
      expect(numeros).toEqual(['1', '2', '3']);
      const banque = await brouillon(d, equilibree(d), { journal: d.journaux.banque });
      await valider(banque);
      expect((await piece(banque)).numero).toBe('1');
      expect(await verifier(d)).toEqual([]);
    });

    it('quarante validations simultanées sur deux journaux : 1 à 20 dans chacun, une seule chaîne de 1 à 40, sans doublon ni trou', async () => {
      // Deux journaux : le verrou du compteur ne sérialise que les pièces d'un même journal ; la chaîne du dossier exige le verrou du dossier.
      const d = await dossier();
      const ids = await Promise.all(Array.from({ length: 40 }, (_, i) => brouillon(d, equilibree(d), { journal: i % 2 ? d.journaux.banque : d.journaux.od })));
      const resultats = await Promise.allSettled(ids.map((id) => valider(id)));
      expect(resultats.filter((r) => r.status === 'rejected')).toEqual([]);
      for (const journal of [d.journaux.od, d.journaux.banque]) {
        const rows = await q<{ numero: string }>(`SELECT numero FROM comptabilite.piece WHERE journal_id = $1 ORDER BY numero::bigint`, [journal]);
        expect(rows.map((r) => Number(r.numero))).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
      }
      const rangs = await q<{ rang_chaine: string }>(`SELECT rang_chaine FROM comptabilite.piece WHERE dossier_id = $1 ORDER BY rang_chaine`, [d.id]);
      expect(rangs.map((r) => Number(r.rang_chaine))).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
      expect(await verifier(d)).toEqual([]);
    }, 60_000);

    it('le compteur n’avance que d’un pas et ne se supprime pas', async () => {
      const d = await dossier();
      const id = await brouillon(d, equilibree(d));
      await valider(id);
      await expect(q(`UPDATE comptabilite.compteur_piece SET dernier_numero = dernier_numero + 5 WHERE journal_id = $1`, [d.journaux.od])).rejects.toThrow(
        /avance d'un pas/,
      );
      await expect(q(`UPDATE comptabilite.compteur_piece SET dernier_numero = 0 WHERE journal_id = $1`, [d.journaux.od])).rejects.toThrow(
        /avance d'un pas|dernier_numero_check/,
      );
      await expect(q(`DELETE FROM comptabilite.compteur_piece WHERE journal_id = $1`, [d.journaux.od])).rejects.toThrow(/suppression interdite/);
      await expect(
        q(`INSERT INTO comptabilite.compteur_piece (journal_id, exercice_id, dernier_numero) VALUES ($1, $2, 5)`, [d.journaux.banque, d.exercice]),
      ).rejects.toThrow(/commence à 1/);
    });
  });

  describe('G5 — périodes et exercice clos', () => {
    it('crée les douze périodes ; refuse une validation dans une période close et toute réouverture', async () => {
      const d = await dossier();
      expect(await q(`SELECT 1 FROM comptabilite.periode WHERE exercice_id = $1`, [d.exercice])).toHaveLength(12);
      await q(`UPDATE comptabilite.periode SET statut = 'CLOSE', close_le = now() WHERE exercice_id = $1 AND mois = '2027-03-01'`, [d.exercice]);
      const mars = await brouillon(d, equilibree(d), { date: '2027-03-31' });
      await expect(valider(mars)).rejects.toThrow(/période close \(03\/2027\)/);
      const avril = await brouillon(d, equilibree(d), { date: '2027-04-01' });
      await valider(avril);
      await expect(
        q(`UPDATE comptabilite.periode SET statut = 'OUVERTE', close_le = NULL WHERE exercice_id = $1 AND mois = '2027-03-01'`, [d.exercice]),
      ).rejects.toThrow(/ne se rouvre pas/);
      await expect(q(`DELETE FROM comptabilite.periode WHERE exercice_id = $1 AND mois = '2027-03-01'`, [d.exercice])).rejects.toThrow(/suppression interdite/);
      await expect(q(`UPDATE comptabilite.periode SET mois = '2027-05-01' WHERE exercice_id = $1 AND mois = '2027-03-01'`, [d.exercice])).rejects.toThrow(
        /figés/,
      );
    });

    it('clôture un exercice seulement périodes closes ; un exercice clos ne se rouvre pas', async () => {
      const d = await dossier();
      await expect(q(`UPDATE comptabilite.exercice SET statut = 'CLOS', clos_le = now() WHERE id = $1`, [d.exercice])).rejects.toThrow(
        /périodes doivent être closes/,
      );
      await q(`UPDATE comptabilite.periode SET statut = 'CLOSE', close_le = now() WHERE exercice_id = $1`, [d.exercice]);
      await q(`UPDATE comptabilite.exercice SET statut = 'CLOS', clos_le = now() WHERE id = $1`, [d.exercice]);
      await expect(q(`UPDATE comptabilite.exercice SET statut = 'OUVERT', clos_le = NULL WHERE id = $1`, [d.exercice])).rejects.toThrow(/ne se rouvre pas/);
      const id = await brouillon(d, equilibree(d));
      await expect(valider(id)).rejects.toThrow(/exercice clos|période close/);
    });
  });

  describe('G6 — chaînage', () => {
    it('chaîne les pièces du dossier : empreinte = SHA-256 du contenu canonique et de l’empreinte précédente', async () => {
      const d = await dossier();
      const tiers = randomUUID();
      const a = await brouillon(
        d,
        [
          { compte: d.comptes.achat, debit: 300 },
          { compte: d.comptes.fournisseur, credit: 300, tiers },
        ],
        { libelle: 'Facture A' },
      );
      // Le libellé change dans la même requête que la validation : l'empreinte porte la nouvelle valeur.
      await valider(a, ", libelle = 'Facture A bis'");
      const b = await brouillon(d, equilibree(d, 50), { journal: d.journaux.banque, date: '2027-06-30', libelle: 'Paiement' });
      await valider(b);
      const pa = await piece(a);
      const pb = await piece(b);
      const attendue = (p: typeof pa, lignes: string, precedente: Buffer | null) =>
        createHash('sha256')
          .update(
            [p.dossier_id, p.journal_id, p.exercice_id, p.numero, p.date_piece, p.libelle, lignes, precedente ? precedente.toString('hex') : ''].join('|'),
            'utf8',
          )
          .digest();
      expect(pa.empreinte_precedente).toBeNull();
      expect(pa.empreinte).toEqual(attendue(pa, `1:601000::300:0;2:401000:${tiers}:0:300`, null));
      expect(pa.libelle).toBe('Facture A bis');
      expect(pb.empreinte_precedente).toEqual(pa.empreinte);
      expect(pb.empreinte).toEqual(attendue(pb, '1:601000::50:0;2:521000::0:50', pa.empreinte));
      expect(pb.rang_chaine).toBe('2');
      expect(await verifier(d)).toEqual([]);
    });

    it('le contrôle d’intégrité désigne la première pièce falsifiée, quel que soit le champ touché', async () => {
      const falsifications: Array<[string, (p: string) => Promise<void>, RegExp]> = [
        ['montant d’une ligne', (p) => falsifier(`UPDATE comptabilite.ligne SET debit = 999 WHERE piece_id = $1 AND rang = 1`, [p]), /contenu modifié/],
        [
          'compte d’une ligne',
          (p) =>
            falsifier(
              `UPDATE comptabilite.ligne l SET compte_id = c.id FROM comptabilite.compte c WHERE l.piece_id = $1 AND l.rang = 1 AND c.numero = '101000' AND c.dossier_id = (SELECT dossier_id FROM comptabilite.piece WHERE id = $1)`,
              [p],
            ),
          /contenu modifié/,
        ],
        ['ligne supprimée', (p) => falsifier(`DELETE FROM comptabilite.ligne WHERE piece_id = $1 AND rang = 2`, [p]), /contenu modifié/],
        ['date', (p) => falsifier(`UPDATE comptabilite.piece SET date_piece = '2027-03-16' WHERE id = $1`, [p]), /contenu modifié/],
        ['libellé', (p) => falsifier(`UPDATE comptabilite.piece SET libelle = 'Autre' WHERE id = $1`, [p]), /contenu modifié/],
        ['numéro', (p) => falsifier(`UPDATE comptabilite.piece SET numero = 50 WHERE id = $1`, [p]), /contenu modifié|numérotation/],
        [
          'empreinte précédente',
          (p) => falsifier(`UPDATE comptabilite.piece SET empreinte_precedente = sha256('x') WHERE id = $1`, [p]),
          /empreinte précédente rompue/,
        ],
        ['pièce validée supprimée', (p) => falsifier(`DELETE FROM comptabilite.piece WHERE id = $1`, [p]), /rang manquant|empreinte précédente rompue/],
      ];
      for (const [nom, falsification, attendu] of falsifications) {
        const d = await dossier();
        const ids: string[] = [];
        for (let i = 0; i < 3; i++) {
          const id = await brouillon(d, equilibree(d, 100 + i));
          await valider(id);
          ids.push(id);
        }
        expect([nom, await verifier(d)]).toEqual([nom, []]);
        await falsification(ids[1]);
        const [anomalie] = await verifier(d);
        expect([nom, anomalie?.anomalie]).toEqual([nom, expect.stringMatching(attendu)]);
        if (!/rang manquant|empreinte précédente rompue/.test(anomalie.anomalie) || nom === 'empreinte précédente') {
          expect([nom, anomalie.piece_id]).toEqual([nom, ids[1]]);
        }
      }
    });

    it('signale un numéro manquant dans un journal', async () => {
      const d = await dossier();
      for (let i = 0; i < 2; i++) await valider(await brouillon(d, equilibree(d)));
      await falsifier(`UPDATE comptabilite.compteur_piece SET dernier_numero = 3 WHERE journal_id = $1`, [d.journaux.od]);
      expect(await verifier(d)).toEqual([{ piece_id: null, rang_chaine: null, anomalie: 'numérotation : 2 pièces pour le compteur 3' }]);
    });
  });

  describe('G7 — exercices', () => {
    it('contigus, sans chevauchement, deux ouverts au plus, dates figées', async () => {
      const d = await dossier();
      const exercice = (debut: string, fin: string) => q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, $2, $3)`, [d.id, debut, fin]);
      await expect(exercice('2027-06-01', '2028-05-31')).rejects.toThrow(/lendemain du précédent/);
      await expect(exercice('2028-02-01', '2028-12-31')).rejects.toThrow(/lendemain du précédent/);
      await expect(exercice('2028-01-01', '2027-12-31')).rejects.toThrow(/exercice_dates/);
      await exercice('2028-01-01', '2028-12-31');
      await expect(exercice('2029-01-01', '2029-12-31')).rejects.toThrow(/deux exercices ouverts au plus/);
      await expect(
        q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin, statut, clos_le) VALUES ($1, '2029-01-01', '2029-12-31', 'CLOS', now())`, [d.id]),
      ).rejects.toThrow(/naît ouvert/);
      await expect(q(`UPDATE comptabilite.exercice SET fin = '2027-11-30' WHERE id = $1`, [d.exercice])).rejects.toThrow(/dates et dossier figés/);
      // Exercice d'une durée différente de douze mois (premier exercice, D96) : accepté, périodes en conséquence.
      const autre = await dossier();
      await q(`INSERT INTO comptabilite.exercice (dossier_id, debut, fin) VALUES ($1, '2028-01-01', '2028-06-30')`, [autre.id]);
      expect(
        await q(
          `SELECT 1 FROM comptabilite.periode p JOIN comptabilite.exercice e ON e.id = p.exercice_id WHERE e.dossier_id = $1 AND e.debut = '2028-01-01'`,
          [autre.id],
        ),
      ).toHaveLength(6);
    });

    it('une pièce se date dans son exercice', async () => {
      const d = await dossier();
      await expect(brouillon(d, equilibree(d), { date: '2028-01-02' })).rejects.toThrow(/hors de l'exercice/);
      const id = await brouillon(d, equilibree(d));
      await expect(q(`UPDATE comptabilite.piece SET date_piece = '2026-12-31' WHERE id = $1`, [id])).rejects.toThrow(/hors de l'exercice/);
    });
  });

  describe('G8 — plan de comptes, journaux, dossier', () => {
    it('numéro à la longueur du dossier, unique, figé dès le premier mouvement', async () => {
      const d = await dossier();
      const compte = (numero: string) => q(`INSERT INTO comptabilite.compte (dossier_id, numero, libelle) VALUES ($1, $2, 'x')`, [d.id, numero]);
      await expect(compte('60100')).rejects.toThrow(/numéros de 6 chiffres/);
      await expect(compte('6010000')).rejects.toThrow(/numéros de 6 chiffres/);
      await expect(compte('060100')).rejects.toThrow(/compte_numero_check/);
      await expect(compte('601000')).rejects.toThrow(/compte_unique/);
      await q(`UPDATE comptabilite.compte SET numero = '102000' WHERE id = $1`, [d.comptes.capital]);
      const id = await brouillon(d, equilibree(d));
      await expect(q(`UPDATE comptabilite.compte SET numero = '601100' WHERE id = $1`, [d.comptes.achat])).rejects.toThrow(/figés dès le premier mouvement/);
      await expect(q(`UPDATE comptabilite.compte SET collectif = true WHERE id = $1`, [d.comptes.achat])).rejects.toThrow(/figés dès le premier mouvement/);
      await q(`UPDATE comptabilite.compte SET libelle = 'Achats de marchandises' WHERE id = $1`, [d.comptes.achat]);
      await expect(q(`DELETE FROM comptabilite.compte WHERE id = $1`, [d.comptes.achat])).rejects.toThrow(/foreign key|clé étrangère/);
      await q(`UPDATE comptabilite.compte SET actif = false WHERE id = $1`, [d.comptes.achat]);
      await expect(valider(id)).rejects.toThrow(/compte inactif/);
    });

    it('tiers obligatoire sur un compte collectif ; compte et journal du dossier de la pièce', async () => {
      const d = await dossier();
      const autre = await dossier();
      await expect(brouillon(d, [{ compte: d.comptes.fournisseur, credit: 10 }])).rejects.toThrow(/tiers obligatoire sur le compte collectif 401000/);
      await expect(brouillon(d, [{ compte: autre.comptes.achat, debit: 10 }])).rejects.toThrow(/compte d'un autre dossier/);
      await expect(brouillon(d, equilibree(d), { journal: autre.journaux.od })).rejects.toThrow(/même dossier/);
      await expect(brouillon(d, equilibree(d), { exercice: autre.exercice })).rejects.toThrow(/même dossier/);
    });

    it('journaux : contrepartie de trésorerie, à-nouveaux réservés, journal inactif', async () => {
      const d = await dossier();
      const autre = await dossier();
      await expect(q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type) VALUES ($1, 'CA', 'Caisse', 'CAISSE')`, [d.id])).rejects.toThrow(
        /journal_contrepartie_tresorerie/,
      );
      await expect(
        q(`INSERT INTO comptabilite.journal (dossier_id, code, libelle, type, compte_contrepartie_id) VALUES ($1, 'CA', 'Caisse', 'CAISSE', $2)`, [
          d.id,
          autre.comptes.banque,
        ]),
      ).rejects.toThrow(/journal_contrepartie_fk/);
      await expect(brouillon(d, equilibree(d), { journal: d.journaux.an })).rejects.toThrow(/à-nouveaux/);
      const an = await brouillon(d, equilibree(d), { journal: d.journaux.an, origine: 'REPRISE', date: '2027-01-01' });
      await valider(an);
      await q(`UPDATE comptabilite.journal SET actif = false WHERE id = $1`, [d.journaux.banque]);
      await expect(valider(await brouillon(d, equilibree(d), { journal: d.journaux.banque }))).rejects.toThrow(/journal BQ inactif/);
    });

    it('dossier : devise de la zone, devise figée dès la première écriture, longueur figée dès le premier compte', async () => {
      await expect(
        q(`INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('x', 'CM', 'CEMAC', 'XOF', 6)`),
      ).rejects.toThrow(/dossier_devise_de_la_zone/);
      await expect(
        q(`INSERT INTO comptabilite.dossier (raison_sociale, pays, zone, devise, longueur_comptes) VALUES ('x', 'CM', 'CEMAC', 'XAF', 11)`),
      ).rejects.toThrow(/longueur_comptes_check/);
      const d = await dossier();
      await expect(q(`UPDATE comptabilite.dossier SET longueur_comptes = 8 WHERE id = $1`, [d.id])).rejects.toThrow(/longueur des comptes figée/);
      await q(`UPDATE comptabilite.dossier SET zone = 'AUTRE' WHERE id = $1`, [d.id]);
      await q(`UPDATE comptabilite.dossier SET zone = 'CEMAC' WHERE id = $1`, [d.id]);
      await valider(await brouillon(d, equilibree(d)));
      await expect(q(`UPDATE comptabilite.dossier SET zone = 'UEMOA', devise = 'XOF' WHERE id = $1`, [d.id])).rejects.toThrow(/devise figée/);
    });

    it('contrepassation : seulement d’une pièce validée du même dossier', async () => {
      const d = await dossier();
      const brouillonCible = await brouillon(d, equilibree(d));
      // Depuis R1c-2 (G10), la pièce contrepassée se fixe à la création du brouillon et ne change plus.
      const contre = await brouillon(
        d,
        [
          { compte: d.comptes.banque, debit: 100_000 },
          { compte: d.comptes.achat, credit: 100_000 },
        ],
        { contrepasse: brouillonCible },
      );
      await expect(q(`UPDATE comptabilite.piece SET piece_contrepassee_id = NULL WHERE id = $1`, [contre])).rejects.toThrow(/contrepassée est figée/);
      await expect(valider(contre)).rejects.toThrow(/contrepasse qu'une pièce validée/);
      await valider(brouillonCible);
      await valider(contre);
      expect((await piece(contre)).numero).toBe('2');
    });
  });
});

-- R1a-2 (D100) : schéma comptable et garanties en base.
-- Modèle : docs/cadrages/finance/FINANCE-09-MODELE-DE-DONNEES.md (sections 2 et 3, validé avec l'ADR-0024).
--
-- Ce qui est garanti ICI, par PostgreSQL, quel que soit le code qui écrit :
--   G1 montants entiers en francs (bigint), jamais négatifs, débit OU crédit sur une ligne (RG-DOS-02, RG-JNL-02) ;
--   G2 une pièce validée n'est plus ni modifiée ni supprimée, ses lignes non plus (FIN-SOC-05) ;
--   G3 une pièce ne se valide qu'équilibrée, avec au moins deux lignes (RG-JNL-01, RG-JNL-02) ;
--   G4 numérotation par journal et par exercice sans trou, attribuée à la validation sous verrou (RG-JNL-04) ;
--   G5 aucune validation dans une période close ou un exercice clos ; une période close ne se rouvre pas (RG-JNL-03, FIN-CLO-01) ;
--   G6 chaînage SHA-256 des pièces validées d'un dossier, vérifiable par `comptabilite.verifier_chaine` (FIN-CPT-14) ;
--   G7 exercices contigus, sans chevauchement, deux ouverts au plus (RG-DOS-04, RG-DOS-05) ;
--   G8 plan de comptes : numéro unique par dossier, à la longueur du dossier, figé dès le premier mouvement (RG-PC-01, RG-PC-05) ;
--      tiers obligatoire sur un compte collectif (RG-PC-03) ; journaux de trésorerie avec contrepartie (RG-JNL-07).
--
-- Hors de R1a-2 (attendent les pièces P1 à P4 du RAF ou les releases suivantes) : codes de taxe, rubriques des états,
-- analytique, lettrage, tiers (R2), verrouillage par date, trace des contrôles de chaîne.
-- Les comptes utilisateurs vivent dans le service des comptes : `*_par` sont des UUID SANS clé étrangère.

-- Un seul schéma pour le noyau comptable (D102, option C) : dossier, exercices, périodes, plan de comptes, journaux, compteurs,
-- pièces et lignes forment un seul contexte (D70) ; les clés étrangères y sont donc permises. Les autres modules (tiers,
-- facturation, dépenses…) y feront référence par identifiant, sans clé étrangère.
CREATE SCHEMA IF NOT EXISTS comptabilite;

-- ───────────────────────────── paramétrage du noyau comptable ─────────────────────────────

CREATE TABLE comptabilite.dossier (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  raison_sociale             varchar(200) NOT NULL,
  pays                       char(2)      NOT NULL CHECK (pays ~ '^[A-Z]{2}$'),
  zone                       varchar(10)  NOT NULL CHECK (zone IN ('CEMAC', 'UEMOA', 'AUTRE')),
  devise                     char(3)      NOT NULL CHECK (devise IN ('XAF', 'XOF')),
  longueur_comptes           smallint     NOT NULL CHECK (longueur_comptes BETWEEN 6 AND 10),
  identifiant_fiscal         varchar(40),
  rccm                       varchar(60),
  created_at                 timestamptz  NOT NULL DEFAULT now(),
  updated_at                 timestamptz  NOT NULL DEFAULT now(),
  -- Devise déduite de la zone (FINANCE-09 § 2).
  CONSTRAINT dossier_devise_de_la_zone CHECK (
    (zone = 'CEMAC' AND devise = 'XAF') OR (zone = 'UEMOA' AND devise = 'XOF') OR zone = 'AUTRE'
  )
);

CREATE TABLE comptabilite.exercice (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id  uuid        NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  debut       date        NOT NULL,
  fin         date        NOT NULL,
  statut      varchar(10) NOT NULL DEFAULT 'OUVERT' CHECK (statut IN ('OUVERT', 'CLOS')),
  clos_le     timestamptz,
  clos_par    uuid,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exercice_dates CHECK (fin > debut),
  CONSTRAINT exercice_clos_trace CHECK ((statut = 'CLOS') = (clos_le IS NOT NULL)),
  CONSTRAINT exercice_unique UNIQUE (dossier_id, debut)
);

CREATE TABLE comptabilite.periode (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercice_id  uuid        NOT NULL REFERENCES comptabilite.exercice (id) ON DELETE RESTRICT,
  mois         date        NOT NULL CHECK (mois = date_trunc('month', mois)::date),
  statut       varchar(10) NOT NULL DEFAULT 'OUVERTE' CHECK (statut IN ('OUVERTE', 'CLOSE')),
  close_le     timestamptz,
  close_par    uuid,
  CONSTRAINT periode_close_trace CHECK ((statut = 'CLOSE') = (close_le IS NOT NULL)),
  CONSTRAINT periode_unique UNIQUE (exercice_id, mois)
);

CREATE TABLE comptabilite.compte (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id  uuid         NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  numero      varchar(10)  NOT NULL CHECK (numero ~ '^[1-9][0-9]*$'),
  libelle     varchar(200) NOT NULL,
  collectif   boolean      NOT NULL DEFAULT false,
  lettrable   boolean      NOT NULL DEFAULT false,
  actif       boolean      NOT NULL DEFAULT true,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT compte_unique UNIQUE (dossier_id, numero),
  CONSTRAINT compte_id_dossier UNIQUE (id, dossier_id)
);

CREATE TABLE comptabilite.journal (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id               uuid         NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  code                     varchar(6)   NOT NULL CHECK (code ~ '^[A-Z0-9]{1,6}$'),
  libelle                  varchar(200) NOT NULL,
  type                     varchar(15)  NOT NULL CHECK (type IN ('ACHATS', 'VENTES', 'BANQUE', 'MOBILE_MONEY', 'CAISSE', 'OD', 'A_NOUVEAUX', 'PAIE')),
  compte_contrepartie_id   uuid,
  actif                    boolean      NOT NULL DEFAULT true,
  created_at               timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT journal_unique UNIQUE (dossier_id, code),
  -- Contrepartie du même dossier (clé composée).
  CONSTRAINT journal_contrepartie_fk FOREIGN KEY (compte_contrepartie_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),
  -- Contrepartie obligatoire pour la trésorerie (FINANCE-09 § 2).
  CONSTRAINT journal_contrepartie_tresorerie CHECK (type NOT IN ('BANQUE', 'MOBILE_MONEY', 'CAISSE') OR compte_contrepartie_id IS NOT NULL)
);

-- Dernier numéro attribué par journal et par exercice. Écrit seulement par la validation d'une pièce (G4).
CREATE TABLE comptabilite.compteur_piece (
  journal_id      uuid   NOT NULL REFERENCES comptabilite.journal (id) ON DELETE RESTRICT,
  exercice_id     uuid   NOT NULL REFERENCES comptabilite.exercice (id) ON DELETE RESTRICT,
  dernier_numero  bigint NOT NULL CHECK (dernier_numero >= 1),
  PRIMARY KEY (journal_id, exercice_id)
);

-- ───────────────────────────── comptabilité ─────────────────────────────

CREATE TABLE comptabilite.piece (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id              uuid         NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  journal_id              uuid         NOT NULL REFERENCES comptabilite.journal (id) ON DELETE RESTRICT,
  exercice_id             uuid         NOT NULL REFERENCES comptabilite.exercice (id) ON DELETE RESTRICT,
  date_piece              date         NOT NULL,
  libelle                 varchar(300) NOT NULL,
  reference_justificatif  varchar(100),
  date_justificatif       date,
  origine                 varchar(10)  NOT NULL DEFAULT 'SAISIE' CHECK (origine IN ('SAISIE', 'FACTURE', 'PAIEMENT', 'CLOTURE', 'REPRISE')),
  objet_origine_id        uuid,
  piece_contrepassee_id   uuid REFERENCES comptabilite.piece (id) ON DELETE RESTRICT,
  statut                  varchar(10)  NOT NULL DEFAULT 'BROUILLON' CHECK (statut IN ('BROUILLON', 'VALIDEE')),
  numero                  bigint,
  valide_le               timestamptz,
  valide_par              uuid,
  rang_chaine             bigint,
  empreinte               bytea,
  empreinte_precedente    bytea,
  cree_par                uuid         NOT NULL,
  created_at              timestamptz  NOT NULL DEFAULT now(),
  updated_at              timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT piece_numero_unique UNIQUE (journal_id, exercice_id, numero),
  CONSTRAINT piece_chaine_unique UNIQUE (dossier_id, rang_chaine),
  -- Un brouillon n'a ni numéro ni empreinte ; une pièce validée a tout (l'empreinte précédente manque pour la première).
  CONSTRAINT piece_statut_coherent CHECK (
    (statut = 'BROUILLON' AND numero IS NULL AND valide_le IS NULL AND valide_par IS NULL AND rang_chaine IS NULL AND empreinte IS NULL AND empreinte_precedente IS NULL)
    OR (statut = 'VALIDEE' AND numero >= 1 AND valide_le IS NOT NULL AND valide_par IS NOT NULL AND rang_chaine >= 1 AND octet_length(empreinte) = 32
        AND (rang_chaine = 1) = (empreinte_precedente IS NULL))
  )
);
CREATE INDEX piece_dossier_date ON comptabilite.piece (dossier_id, date_piece);

CREATE TABLE comptabilite.ligne (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  piece_id    uuid         NOT NULL REFERENCES comptabilite.piece (id) ON DELETE CASCADE,
  rang        integer      NOT NULL CHECK (rang >= 1),
  compte_id   uuid         NOT NULL REFERENCES comptabilite.compte (id) ON DELETE RESTRICT,
  tiers_id    uuid,
  libelle     varchar(300),
  debit       bigint       NOT NULL DEFAULT 0,
  credit      bigint       NOT NULL DEFAULT 0,
  CONSTRAINT ligne_rang_unique UNIQUE (piece_id, rang),
  -- G1 : jamais négatif, débit ou crédit, jamais les deux, jamais une ligne vide.
  CONSTRAINT ligne_debit_ou_credit CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE INDEX ligne_compte ON comptabilite.ligne (compte_id);

-- ───────────────────────────── garanties : paramétrage ─────────────────────────────

-- G7 : exercices contigus, sans chevauchement, deux ouverts au plus ; dates figées ; un exercice clos ne se rouvre pas.
CREATE FUNCTION comptabilite.garde_exercice() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  derniere_fin date;
  ouverts      integer;
BEGIN
  -- Sérialise les exercices d'un dossier.
  PERFORM 1 FROM comptabilite.dossier WHERE id = NEW.dossier_id FOR UPDATE;
  IF TG_OP = 'INSERT' THEN
    IF NEW.statut <> 'OUVERT' THEN
      RAISE EXCEPTION 'exercice : un exercice naît ouvert' USING ERRCODE = 'check_violation';
    END IF;
    SELECT max(fin) INTO derniere_fin FROM comptabilite.exercice WHERE dossier_id = NEW.dossier_id;
    IF derniere_fin IS NOT NULL AND NEW.debut <> derniere_fin + 1 THEN
      RAISE EXCEPTION 'exercice : doit commencer le lendemain du précédent (%), sans trou ni chevauchement', derniere_fin + 1
        USING ERRCODE = 'check_violation';
    END IF;
  ELSE
    IF NEW.dossier_id <> OLD.dossier_id OR NEW.debut <> OLD.debut OR NEW.fin <> OLD.fin THEN
      RAISE EXCEPTION 'exercice : dates et dossier figés' USING ERRCODE = 'check_violation';
    END IF;
    IF OLD.statut = 'CLOS' AND NEW.statut <> 'CLOS' THEN
      RAISE EXCEPTION 'exercice : un exercice clos ne se rouvre pas' USING ERRCODE = 'check_violation';
    END IF;
    IF OLD.statut = 'OUVERT' AND NEW.statut = 'CLOS'
       AND EXISTS (SELECT 1 FROM comptabilite.periode WHERE exercice_id = NEW.id AND statut <> 'CLOSE') THEN
      RAISE EXCEPTION 'exercice : toutes ses périodes doivent être closes avant la clôture' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  SELECT count(*) INTO ouverts FROM comptabilite.exercice
   WHERE dossier_id = NEW.dossier_id AND statut = 'OUVERT' AND id <> NEW.id;
  IF NEW.statut = 'OUVERT' AND ouverts >= 2 THEN
    RAISE EXCEPTION 'exercice : deux exercices ouverts au plus' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exercice_garde BEFORE INSERT OR UPDATE ON comptabilite.exercice
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_exercice();

-- Les périodes mensuelles naissent avec l'exercice.
CREATE FUNCTION comptabilite.creer_periodes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO comptabilite.periode (exercice_id, mois)
  SELECT NEW.id, m::date
    FROM generate_series(date_trunc('month', NEW.debut), date_trunc('month', NEW.fin), interval '1 month') AS m;
  RETURN NULL;
END $$;
CREATE TRIGGER exercice_periodes AFTER INSERT ON comptabilite.exercice
  FOR EACH ROW EXECUTE FUNCTION comptabilite.creer_periodes();

-- G5 : une période close ne se rouvre pas ; elle ne change ni d'exercice ni de mois ; elle ne se supprime pas.
CREATE FUNCTION comptabilite.garde_periode() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'période : suppression interdite' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.exercice_id <> OLD.exercice_id OR NEW.mois <> OLD.mois THEN
    RAISE EXCEPTION 'période : exercice et mois figés' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.statut = 'CLOSE' AND NEW.statut <> 'CLOSE' THEN
    RAISE EXCEPTION 'période : une période close ne se rouvre pas' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER periode_garde BEFORE UPDATE OR DELETE ON comptabilite.periode
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_periode();

-- G8 : numéro à la longueur du dossier ; numéro et dossier figés dès le premier mouvement.
CREATE FUNCTION comptabilite.garde_compte() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  longueur smallint;
BEGIN
  SELECT longueur_comptes INTO longueur FROM comptabilite.dossier WHERE id = NEW.dossier_id;
  IF length(NEW.numero) <> longueur THEN
    RAISE EXCEPTION 'compte % : le dossier attend des numéros de % chiffres', NEW.numero, longueur USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.numero <> OLD.numero OR NEW.dossier_id <> OLD.dossier_id OR NEW.collectif <> OLD.collectif)
     AND EXISTS (SELECT 1 FROM comptabilite.ligne WHERE compte_id = OLD.id) THEN
    RAISE EXCEPTION 'compte % : numéro, dossier et caractère collectif figés dès le premier mouvement', OLD.numero
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER compte_garde BEFORE INSERT OR UPDATE ON comptabilite.compte
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_compte();

-- La longueur des comptes ne change plus dès qu'un compte existe ; la devise, dès la première pièce validée (RG-DOS-01).
CREATE FUNCTION comptabilite.garde_dossier() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.longueur_comptes <> OLD.longueur_comptes AND EXISTS (SELECT 1 FROM comptabilite.compte WHERE dossier_id = OLD.id) THEN
    RAISE EXCEPTION 'dossier : longueur des comptes figée dès le premier compte' USING ERRCODE = 'check_violation';
  END IF;
  IF (NEW.devise <> OLD.devise OR NEW.zone <> OLD.zone)
     AND EXISTS (SELECT 1 FROM comptabilite.piece WHERE dossier_id = OLD.id AND statut = 'VALIDEE') THEN
    RAISE EXCEPTION 'dossier : devise figée dès la première écriture' USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER dossier_garde BEFORE UPDATE ON comptabilite.dossier
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_dossier();

-- G4 : le compteur ne fait qu'avancer d'un pas ; il ne se supprime pas.
CREATE FUNCTION comptabilite.garde_compteur() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'compteur de pièces : suppression interdite' USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'INSERT' AND NEW.dernier_numero <> 1 THEN
    RAISE EXCEPTION 'compteur de pièces : commence à 1' USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'UPDATE' AND (NEW.journal_id <> OLD.journal_id OR NEW.exercice_id <> OLD.exercice_id OR NEW.dernier_numero <> OLD.dernier_numero + 1) THEN
    RAISE EXCEPTION 'compteur de pièces : avance d''un pas seulement' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER compteur_garde BEFORE INSERT OR UPDATE OR DELETE ON comptabilite.compteur_piece
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_compteur();

-- ───────────────────────────── garanties : comptabilité ─────────────────────────────

-- G6 : empreinte d'une pièce = SHA-256 de son contenu canonique suivi de l'empreinte précédente (FINANCE-09 § 3).
-- Contenu : dossier, journal et exercice (identifiants, stables), numéro, date, libellé, puis chaque ligne par rang (rang, numéro de compte, tiers, débit, crédit).
-- Les valeurs de l'en-tête sont passées en paramètres (et non relues) : dans le déclencheur BEFORE UPDATE de la validation, la table
-- porte encore l'ancienne version de la ligne. Les lignes, elles, sont relues : elles ne bougent plus pendant la validation.
CREATE FUNCTION comptabilite.empreinte_piece(p_piece uuid, p_dossier uuid, p_journal uuid, p_exercice uuid, p_numero bigint,
                                             p_date date, p_libelle text, p_precedente bytea) RETURNS bytea
LANGUAGE sql STABLE AS $$
  SELECT sha256(convert_to(
    concat_ws('|', p_dossier::text, p_journal::text, p_exercice::text, p_numero::text,
      p_date::text, p_libelle,
      (SELECT string_agg(concat_ws(':', l.rang::text, c.numero, coalesce(l.tiers_id::text, ''), l.debit::text, l.credit::text), ';' ORDER BY l.rang)
         FROM comptabilite.ligne l JOIN comptabilite.compte c ON c.id = l.compte_id WHERE l.piece_id = p_piece),
      coalesce(encode(p_precedente, 'hex'), '')),
    'UTF8'))
$$;

-- Cohérence d'un brouillon : journal, exercice et date du même dossier ; journal des à-nouveaux réservé à la clôture et à la reprise.
CREATE FUNCTION comptabilite.controler_brouillon(p comptabilite.piece) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  j comptabilite.journal;
  e comptabilite.exercice;
BEGIN
  SELECT * INTO j FROM comptabilite.journal WHERE id = p.journal_id;
  SELECT * INTO e FROM comptabilite.exercice WHERE id = p.exercice_id;
  IF j.dossier_id <> p.dossier_id OR e.dossier_id <> p.dossier_id THEN
    RAISE EXCEPTION 'pièce : journal et exercice du même dossier' USING ERRCODE = 'check_violation';
  END IF;
  IF p.date_piece NOT BETWEEN e.debut AND e.fin THEN
    RAISE EXCEPTION 'pièce : la date % est hors de l''exercice (% au %)', p.date_piece, e.debut, e.fin USING ERRCODE = 'check_violation';
  END IF;
  IF j.type = 'A_NOUVEAUX' AND p.origine NOT IN ('CLOTURE', 'REPRISE') THEN
    RAISE EXCEPTION 'pièce : le journal des à-nouveaux n''est alimenté que par la clôture et la reprise' USING ERRCODE = 'check_violation';
  END IF;
END $$;

-- G2, G3, G4, G5, G6 : la validation se fait ici, dans la transaction qui passe la pièce à « VALIDEE ».
CREATE FUNCTION comptabilite.garde_piece() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  nb_lignes     integer;
  total_debit   bigint;
  total_credit  bigint;
  j             comptabilite.journal;
  e             comptabilite.exercice;
  per           comptabilite.periode;
  precedente    comptabilite.piece;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.statut = 'VALIDEE' THEN
      RAISE EXCEPTION 'pièce validée intangible : suppression interdite (contrepasser)' USING ERRCODE = 'check_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.statut <> 'BROUILLON' THEN
      RAISE EXCEPTION 'pièce : une pièce naît en brouillon et se valide ensuite' USING ERRCODE = 'check_violation';
    END IF;
    PERFORM comptabilite.controler_brouillon(NEW);
    RETURN NEW;
  END IF;

  -- UPDATE
  IF OLD.statut = 'VALIDEE' THEN
    RAISE EXCEPTION 'pièce validée intangible : modification interdite (contrepasser)' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.dossier_id <> OLD.dossier_id THEN
    RAISE EXCEPTION 'pièce : dossier figé' USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  PERFORM comptabilite.controler_brouillon(NEW);
  IF NEW.statut = 'BROUILLON' THEN
    -- Un brouillon ne s'attribue rien lui-même : le numéro et l'empreinte viennent de la validation.
    RETURN NEW;
  END IF;

  -- Passage à VALIDEE. Le dossier est verrouillé : une seule validation à la fois par dossier (numéros et chaîne).
  PERFORM 1 FROM comptabilite.dossier WHERE id = NEW.dossier_id FOR UPDATE;
  IF NEW.valide_par IS NULL THEN
    RAISE EXCEPTION 'pièce : le valideur est obligatoire' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO j FROM comptabilite.journal WHERE id = NEW.journal_id;
  IF NOT j.actif THEN
    RAISE EXCEPTION 'pièce : journal % inactif', j.code USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO e FROM comptabilite.exercice WHERE id = NEW.exercice_id;
  IF e.statut <> 'OUVERT' THEN
    RAISE EXCEPTION 'pièce : exercice clos' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO per FROM comptabilite.periode
   WHERE exercice_id = NEW.exercice_id AND mois = date_trunc('month', NEW.date_piece)::date FOR SHARE;
  IF per.id IS NULL OR per.statut <> 'OUVERTE' THEN
    RAISE EXCEPTION 'pièce : période close (%)', to_char(NEW.date_piece, 'MM/YYYY') USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*), coalesce(sum(debit), 0), coalesce(sum(credit), 0) INTO nb_lignes, total_debit, total_credit
    FROM comptabilite.ligne WHERE piece_id = NEW.id;
  IF nb_lignes < 2 THEN
    RAISE EXCEPTION 'pièce : au moins deux lignes' USING ERRCODE = 'check_violation';
  END IF;
  IF total_debit <> total_credit THEN
    RAISE EXCEPTION 'pièce déséquilibrée : débit % et crédit %', total_debit, total_credit USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM comptabilite.ligne l JOIN comptabilite.compte c ON c.id = l.compte_id
              WHERE l.piece_id = NEW.id AND NOT c.actif) THEN
    RAISE EXCEPTION 'pièce : compte inactif' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.piece_contrepassee_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM comptabilite.piece WHERE id = NEW.piece_contrepassee_id AND dossier_id = NEW.dossier_id AND statut = 'VALIDEE') THEN
    RAISE EXCEPTION 'pièce : on ne contrepasse qu''une pièce validée du même dossier' USING ERRCODE = 'check_violation';
  END IF;

  -- G4 : numéro suivant du journal pour l'exercice, sous verrou de ligne (le compteur n'avance que d'un pas).
  INSERT INTO comptabilite.compteur_piece AS c (journal_id, exercice_id, dernier_numero)
  VALUES (NEW.journal_id, NEW.exercice_id, 1)
  ON CONFLICT (journal_id, exercice_id) DO UPDATE SET dernier_numero = c.dernier_numero + 1
  RETURNING dernier_numero INTO NEW.numero;

  NEW.valide_le := coalesce(NEW.valide_le, now());

  -- G6 : chaînage sur la dernière pièce validée du dossier.
  SELECT * INTO precedente FROM comptabilite.piece
   WHERE dossier_id = NEW.dossier_id AND statut = 'VALIDEE' ORDER BY rang_chaine DESC LIMIT 1;
  NEW.rang_chaine := coalesce(precedente.rang_chaine, 0) + 1;
  NEW.empreinte_precedente := precedente.empreinte;
  NEW.empreinte := comptabilite.empreinte_piece(NEW.id, NEW.dossier_id, NEW.journal_id, NEW.exercice_id, NEW.numero,
                                                NEW.date_piece, NEW.libelle, NEW.empreinte_precedente);
  RETURN NEW;
END $$;
CREATE TRIGGER piece_garde BEFORE INSERT OR UPDATE OR DELETE ON comptabilite.piece
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_piece();

-- G2 et G8 : les lignes ne bougent que dans un brouillon ; compte du dossier de la pièce ; tiers sur un compte collectif.
CREATE FUNCTION comptabilite.garde_ligne() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  piece_visee uuid;
  statut_piece varchar(10);
  dossier_piece uuid;
  c comptabilite.compte;
BEGIN
  FOREACH piece_visee IN ARRAY CASE TG_OP
      WHEN 'INSERT' THEN ARRAY[NEW.piece_id]
      WHEN 'DELETE' THEN ARRAY[OLD.piece_id]
      ELSE ARRAY[OLD.piece_id, NEW.piece_id] END LOOP
    -- FOR SHARE : attend une validation en cours de la même pièce, puis voit son nouveau statut.
    SELECT statut INTO statut_piece FROM comptabilite.piece WHERE id = piece_visee FOR SHARE;
    IF statut_piece = 'VALIDEE' THEN
      RAISE EXCEPTION 'pièce validée intangible : ses lignes ne changent plus' USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  SELECT dossier_id INTO dossier_piece FROM comptabilite.piece WHERE id = NEW.piece_id;
  SELECT * INTO c FROM comptabilite.compte WHERE id = NEW.compte_id;
  IF c.dossier_id <> dossier_piece THEN
    RAISE EXCEPTION 'ligne : compte d''un autre dossier' USING ERRCODE = 'check_violation';
  END IF;
  IF c.collectif AND NEW.tiers_id IS NULL THEN
    RAISE EXCEPTION 'ligne : tiers obligatoire sur le compte collectif %', c.numero USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ligne_garde BEFORE INSERT OR UPDATE OR DELETE ON comptabilite.ligne
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_ligne();

-- G2 : TRUNCATE contournerait les déclencheurs de ligne.
CREATE FUNCTION comptabilite.refuser_truncate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'pièce validée intangible : TRUNCATE interdit sur %', TG_TABLE_NAME USING ERRCODE = 'check_violation';
END $$;
CREATE TRIGGER piece_sans_truncate BEFORE TRUNCATE ON comptabilite.piece
  FOR EACH STATEMENT EXECUTE FUNCTION comptabilite.refuser_truncate();
CREATE TRIGGER ligne_sans_truncate BEFORE TRUNCATE ON comptabilite.ligne
  FOR EACH STATEMENT EXECUTE FUNCTION comptabilite.refuser_truncate();
CREATE TRIGGER compteur_sans_truncate BEFORE TRUNCATE ON comptabilite.compteur_piece
  FOR EACH STATEMENT EXECUTE FUNCTION comptabilite.refuser_truncate();

-- G6 : contrôle d'intégrité. Rejoue la chaîne d'un dossier et renvoie la première pièce en défaut (aucune ligne si tout est intact) :
-- rang manquant, empreinte précédente qui ne suit pas, contenu modifié, ou numéro manquant dans un journal.
CREATE FUNCTION comptabilite.verifier_chaine(p_dossier uuid)
RETURNS TABLE (piece_id uuid, rang_chaine bigint, anomalie text) LANGUAGE plpgsql STABLE AS $$
DECLARE
  p           record;
  attendu     bigint := 1;
  precedente  bytea := NULL;
BEGIN
  FOR p IN SELECT * FROM comptabilite.piece WHERE dossier_id = p_dossier AND statut = 'VALIDEE' ORDER BY rang_chaine LOOP
    IF p.rang_chaine <> attendu THEN
      piece_id := p.id; rang_chaine := p.rang_chaine; anomalie := 'rang manquant avant celui-ci'; RETURN NEXT; RETURN;
    END IF;
    IF p.empreinte_precedente IS DISTINCT FROM precedente THEN
      piece_id := p.id; rang_chaine := p.rang_chaine; anomalie := 'empreinte précédente rompue'; RETURN NEXT; RETURN;
    END IF;
    IF p.empreinte <> comptabilite.empreinte_piece(p.id, p.dossier_id, p.journal_id, p.exercice_id, p.numero, p.date_piece, p.libelle,
                                                   p.empreinte_precedente) THEN
      piece_id := p.id; rang_chaine := p.rang_chaine; anomalie := 'contenu modifié'; RETURN NEXT; RETURN;
    END IF;
    precedente := p.empreinte;
    attendu := attendu + 1;
  END LOOP;
  -- Numérotation sans trou : dans chaque journal et exercice, les numéros vont de 1 au compteur.
  FOR p IN
    SELECT c.journal_id, c.exercice_id, c.dernier_numero, count(x.id) AS nb, max(x.numero) AS maxi
      FROM comptabilite.compteur_piece c
      JOIN comptabilite.journal j ON j.id = c.journal_id AND j.dossier_id = p_dossier
      LEFT JOIN comptabilite.piece x ON x.journal_id = c.journal_id AND x.exercice_id = c.exercice_id AND x.statut = 'VALIDEE'
     GROUP BY c.journal_id, c.exercice_id, c.dernier_numero
  LOOP
    IF p.nb <> p.dernier_numero OR p.maxi IS DISTINCT FROM p.dernier_numero THEN
      piece_id := NULL; rang_chaine := NULL; anomalie := format('numérotation : %s pièces pour le compteur %s', p.nb, p.dernier_numero); RETURN NEXT; RETURN;
    END IF;
  END LOOP;
END $$;

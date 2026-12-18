-- R1e-2a (D118, valeurs par défaut D120) : la taxe portée par les lignes d'écriture (FINANCE-09, RG-TVA-01, 02, 06, 07).
-- Une ligne de taxe porte son code, la version de taux appliquée et la base de taxe ; les autres lignes n'en portent pas.
--
-- Garanties ajoutées, en base, quel que soit le code qui écrit :
--   T6 le code d'une ligne est du dossier de sa pièce, et le compte de la ligne est le compte de taxe, le compte miroir ou le
--      compte d'attente du code ; la version appartient au code (clé étrangère composée) ; code, version et base vont ensemble ;
--   T7 à la validation d'une pièce : le code est actif et la version valable à la date de la pièce (sauf pour une
--      contrepassation, qui garde la version de la pièce d'origine), et le montant de la ligne vaut la base fois le taux, arrondi
--      au franc, à 1 F près (RG-TVA-02, 07) ;
--   T8 une version appliquée par une pièce validée ne se corrige plus (taux, décomposition, début) et sa fin de validité ne peut
--      pas précéder la dernière pièce validée qui l'applique (RG-TVA-06) ; un brouillon ne gèle rien ;
--   G6 la taxe entre dans l'empreinte des pièces ; une ligne sans taxe garde le contenu d'avant (concat_ws ignore les NULL), donc
--      les empreintes déjà calculées restent justes.

ALTER TABLE comptabilite.code_taxe_version ADD CONSTRAINT code_taxe_version_id_code UNIQUE (id, code_taxe_id);

ALTER TABLE comptabilite.ligne
  ADD COLUMN code_taxe_id uuid,
  ADD COLUMN code_taxe_version_id uuid,
  ADD COLUMN base_taxe bigint,
  ADD CONSTRAINT ligne_taxe_complete CHECK (
    (code_taxe_id IS NULL AND code_taxe_version_id IS NULL AND base_taxe IS NULL)
    -- base_taxe IS NOT NULL : sans lui, une base absente rendrait la condition inconnue (NULL), ce qu'un CHECK accepte.
    OR (code_taxe_id IS NOT NULL AND code_taxe_version_id IS NOT NULL AND base_taxe IS NOT NULL AND base_taxe > 0)
  ),
  ADD CONSTRAINT ligne_code_taxe_fk FOREIGN KEY (code_taxe_id) REFERENCES comptabilite.code_taxe (id) ON DELETE RESTRICT,
  ADD CONSTRAINT ligne_version_taxe_fk FOREIGN KEY (code_taxe_version_id, code_taxe_id)
    REFERENCES comptabilite.code_taxe_version (id, code_taxe_id) ON DELETE RESTRICT;
CREATE INDEX ligne_version_taxe ON comptabilite.ligne (code_taxe_version_id);

-- T6 (après ligne_garde, par l'ordre alphabétique des déclencheurs).
CREATE FUNCTION comptabilite.garde_ligne_taxe() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  dossier_piece uuid;
  ct comptabilite.code_taxe;
BEGIN
  IF NEW.code_taxe_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT dossier_id INTO dossier_piece FROM comptabilite.piece WHERE id = NEW.piece_id;
  SELECT * INTO ct FROM comptabilite.code_taxe WHERE id = NEW.code_taxe_id;
  IF ct.dossier_id <> dossier_piece THEN
    RAISE EXCEPTION 'ligne % : code de taxe d''un autre dossier', NEW.rang USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.compte_id IS DISTINCT FROM ct.compte_taxe_id AND NEW.compte_id IS DISTINCT FROM ct.compte_miroir_id
     AND NEW.compte_id IS DISTINCT FROM ct.compte_attente_id THEN
    RAISE EXCEPTION 'ligne % : le compte n''est ni le compte de taxe, ni le compte miroir, ni le compte d''attente du code %', NEW.rang, ct.code
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ligne_taxe_garde BEFORE INSERT OR UPDATE ON comptabilite.ligne
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_ligne_taxe();

-- T7 (après piece_garde et piece_garde_separation) : seulement au passage du brouillon à la pièce validée. Un refus annule la
-- transaction : aucun numéro n'est attribué.
CREATE FUNCTION comptabilite.garde_piece_taxe() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  l record;
  attendu bigint;
BEGIN
  IF NOT (OLD.statut = 'BROUILLON' AND NEW.statut = 'VALIDEE') THEN
    RETURN NEW;
  END IF;
  FOR l IN
    SELECT li.rang, li.debit, li.credit, li.base_taxe, ct.code, ct.actif, v.taux, v.valable_du, v.valable_au
      FROM comptabilite.ligne li
      JOIN comptabilite.code_taxe ct ON ct.id = li.code_taxe_id
      JOIN comptabilite.code_taxe_version v ON v.id = li.code_taxe_version_id
     WHERE li.piece_id = NEW.id
     ORDER BY li.rang
       FOR SHARE OF v
  LOOP
    IF NEW.piece_contrepassee_id IS NULL THEN
      IF NOT l.actif THEN
        RAISE EXCEPTION 'ligne % : code de taxe % inactif', l.rang, l.code USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.date_piece < l.valable_du OR (l.valable_au IS NOT NULL AND NEW.date_piece > l.valable_au) THEN
        RAISE EXCEPTION 'ligne % : la version du code % n''est pas valable le %', l.rang, l.code, to_char(NEW.date_piece, 'DD/MM/YYYY')
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    attendu := round(l.base_taxe * l.taux / 100);
    IF abs(l.debit + l.credit - attendu) > 1 THEN
      RAISE EXCEPTION 'ligne % : taxe % de % F pour une base de % F, % F attendus à 1 F près', l.rang, l.code, l.debit + l.credit, l.base_taxe, attendu
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER piece_taxe_garde BEFORE UPDATE ON comptabilite.piece
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_piece_taxe();

-- T4, T5 (R1e-1) et T8.
CREATE OR REPLACE FUNCTION comptabilite.garde_code_taxe_version() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  code_lu varchar(12);
  derniere_utilisation date;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'version de taxe : elle ne se supprime pas' USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.code_taxe_id <> OLD.code_taxe_id THEN
    RAISE EXCEPTION 'version de taxe : rattachée à son code pour toujours' USING ERRCODE = 'check_violation';
  END IF;
  -- Avant le calcul des intervalles : daterange refuserait des bornes inversées avec un message illisible.
  IF NEW.valable_au IS NOT NULL AND NEW.valable_au < NEW.valable_du THEN
    RAISE EXCEPTION 'version de taxe : la fin de validité précède le début' USING ERRCODE = 'check_violation';
  END IF;
  SELECT code INTO code_lu FROM comptabilite.code_taxe WHERE id = NEW.code_taxe_id FOR UPDATE;
  IF TG_OP = 'UPDATE' THEN
    -- T8 : une pièce validée qui applique la version la gèle (RG-TVA-06).
    SELECT max(p.date_piece) INTO derniere_utilisation
      FROM comptabilite.ligne li JOIN comptabilite.piece p ON p.id = li.piece_id
     WHERE li.code_taxe_version_id = OLD.id AND p.statut = 'VALIDEE';
    IF derniere_utilisation IS NOT NULL THEN
      IF NEW.taux IS DISTINCT FROM OLD.taux OR NEW.taux_principal IS DISTINCT FROM OLD.taux_principal
         OR NEW.taux_additionnel IS DISTINCT FROM OLD.taux_additionnel OR NEW.valable_du IS DISTINCT FROM OLD.valable_du THEN
        RAISE EXCEPTION 'code de taxe % : version utilisée par une pièce validée, elle ne se corrige plus ; ajoutez une nouvelle version datée', code_lu
          USING ERRCODE = 'check_violation';
      END IF;
      IF NEW.valable_au IS NOT NULL AND NEW.valable_au < derniere_utilisation THEN
        RAISE EXCEPTION 'code de taxe % : la fin de validité ne peut pas précéder le %, date d''une pièce validée qui utilise cette version',
          code_lu, to_char(derniere_utilisation, 'DD/MM/YYYY') USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;
  IF EXISTS (
    SELECT 1 FROM comptabilite.code_taxe_version v
     WHERE v.code_taxe_id = NEW.code_taxe_id
       AND v.id <> NEW.id
       AND daterange(v.valable_du, v.valable_au, '[]') && daterange(NEW.valable_du, NEW.valable_au, '[]')
  ) THEN
    RAISE EXCEPTION 'code de taxe % : deux versions ne peuvent pas être valables le même jour', code_lu USING ERRCODE = 'check_violation';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

-- G6 : la taxe dans l'empreinte (code, version, base) ; une ligne sans taxe garde exactement le contenu d'avant.
CREATE OR REPLACE FUNCTION comptabilite.empreinte_piece(p_piece uuid, p_dossier uuid, p_journal uuid, p_exercice uuid, p_numero bigint,
                                                       p_date date, p_libelle text, p_precedente bytea) RETURNS bytea
LANGUAGE sql STABLE AS $$
  SELECT sha256(convert_to(
    concat_ws('|', p_dossier::text, p_journal::text, p_exercice::text, p_numero::text,
      p_date::text, p_libelle,
      (SELECT string_agg(concat_ws(':', l.rang::text, c.numero, coalesce(l.tiers_id::text, ''), l.debit::text, l.credit::text,
                                   ct.code, l.code_taxe_version_id::text, l.base_taxe::text), ';' ORDER BY l.rang)
         FROM comptabilite.ligne l
         JOIN comptabilite.compte c ON c.id = l.compte_id
         LEFT JOIN comptabilite.code_taxe ct ON ct.id = l.code_taxe_id
        WHERE l.piece_id = p_piece),
      coalesce(encode(p_precedente, 'hex'), '')),
    'UTF8'))
$$;

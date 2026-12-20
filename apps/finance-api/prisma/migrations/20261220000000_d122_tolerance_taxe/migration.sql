-- D122 (valeurs par défaut (a) à (f), à confirmer par le RAF) : tolérance de la taxe réglable par dossier, livrée avec R1e-3.
-- L'écart admis entre le montant d'une ligne de taxe et la base fois le taux arrondi au franc n'est plus fixé à 1 F dans T7 : il est
-- lu dans le dossier au moment de la validation. Les pièces déjà validées ne changent pas.
--   (a) une valeur par dossier, 1 F au départ (l'état d'avant) ; (b) un nombre entier de francs, de 0 à 10 F, garanti par la base ;
--   (e) appliquée à la validation : T7 lit la valeur du moment.

ALTER TABLE comptabilite.dossier
  ADD COLUMN tolerance_taxe smallint NOT NULL DEFAULT 1,
  ADD CONSTRAINT dossier_tolerance_taxe CHECK (tolerance_taxe BETWEEN 0 AND 10);

-- T7, à l'identique de R1e-2a sauf la tolérance.
CREATE OR REPLACE FUNCTION comptabilite.garde_piece_taxe() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  l record;
  attendu bigint;
  tolerance smallint;
BEGIN
  IF NOT (OLD.statut = 'BROUILLON' AND NEW.statut = 'VALIDEE') THEN
    RETURN NEW;
  END IF;
  SELECT d.tolerance_taxe INTO tolerance FROM comptabilite.dossier d WHERE d.id = NEW.dossier_id;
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
    IF abs(l.debit + l.credit - attendu) > tolerance THEN
      RAISE EXCEPTION 'ligne % : taxe % de % F pour une base de % F, % F attendus à % F près', l.rang, l.code, l.debit + l.credit, l.base_taxe, attendu, tolerance
        USING ERRCODE = 'check_violation';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;

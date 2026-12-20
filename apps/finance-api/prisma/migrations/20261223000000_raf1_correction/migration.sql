-- RAF-1 (D128) : « Corriger la pièce ». La pièce corrigée est liée à la pièce d'origine, et sa contrepassation la précède.
--
-- Garanties ajoutées, en base, quel que soit le code qui écrit :
--   C1 une pièce corrigée désigne une pièce validée du même dossier, dont la contrepassation existe déjà ; elle n'est pas
--      elle-même une contrepassation ; une seule pièce corrigée par pièce d'origine ; le lien est figé ;
--   C2 une pièce corrigée ne se valide qu'une fois la contrepassation de la pièce d'origine validée : sinon la même
--      opération compterait deux fois ;
--   C3 le brouillon de contrepassation ne se supprime pas tant que la pièce corrigée existe en brouillon (supprimer la
--      pièce corrigée d'abord) ; la pièce corrigée, elle, se supprime comme tout brouillon.

ALTER TABLE comptabilite.piece ADD COLUMN piece_corrigee_id uuid REFERENCES comptabilite.piece (id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX piece_corrigee_unique ON comptabilite.piece (piece_corrigee_id) WHERE piece_corrigee_id IS NOT NULL;

CREATE FUNCTION comptabilite.garde_correction() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  origine comptabilite.piece;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.piece_contrepassee_id IS NOT NULL AND EXISTS (
         SELECT 1 FROM comptabilite.piece WHERE piece_corrigee_id = OLD.piece_contrepassee_id AND statut = 'BROUILLON') THEN
      RAISE EXCEPTION 'pièce : la contrepassation ne se supprime pas tant que la pièce corrigée existe (la supprimer d''abord)'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.piece_corrigee_id IS DISTINCT FROM OLD.piece_corrigee_id THEN
    RAISE EXCEPTION 'pièce : la pièce corrigée est figée' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.piece_corrigee_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT * INTO origine FROM comptabilite.piece WHERE id = NEW.piece_corrigee_id;
    IF origine.dossier_id <> NEW.dossier_id OR origine.statut <> 'VALIDEE' THEN
      RAISE EXCEPTION 'pièce : une pièce corrigée désigne une pièce validée du même dossier' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.piece_contrepassee_id IS NOT NULL THEN
      RAISE EXCEPTION 'pièce : une pièce corrigée n''est pas une contrepassation' USING ERRCODE = 'check_violation';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM comptabilite.piece WHERE piece_contrepassee_id = NEW.piece_corrigee_id) THEN
      RAISE EXCEPTION 'pièce : la contrepassation de la pièce d''origine précède sa pièce corrigée' USING ERRCODE = 'check_violation';
    END IF;
  ELSIF OLD.statut = 'BROUILLON' AND NEW.statut = 'VALIDEE' AND NOT EXISTS (
          SELECT 1 FROM comptabilite.piece WHERE piece_contrepassee_id = NEW.piece_corrigee_id AND statut = 'VALIDEE') THEN
    RAISE EXCEPTION 'pièce : une pièce corrigée se valide après la contrepassation de la pièce d''origine' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER piece_garde_correction BEFORE INSERT OR UPDATE OR DELETE ON comptabilite.piece
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_correction();

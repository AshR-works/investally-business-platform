-- R1c-2 (D111) : validation des pièces, séparation de la saisie et de la validation, contrepassation.
--
-- Garanties ajoutées, en base, quel que soit le code qui écrit :
--   G9  personne ne valide une pièce qu'il a créée ou modifiée (D111, règle à soumettre au RCCI) : `modifiee_par` garde
--       chaque compte qui a modifié le brouillon ; la liste ne fait que grandir et l'auteur de la pièce est figé ;
--   G10 une pièce n'est contrepassée qu'une fois (brouillon de contrepassation compris) ; la contrepassation est passée dans
--       le même journal et ses lignes sont exactement celles de la pièce d'origine, débit et crédit inversés.
-- Le numéro, l'équilibre, la période ouverte et le chaînage restent garantis par `comptabilite.garde_piece` (R1a-2).

ALTER TABLE comptabilite.piece ADD COLUMN modifiee_par uuid[] NOT NULL DEFAULT '{}';

CREATE UNIQUE INDEX piece_contrepassee_unique ON comptabilite.piece (piece_contrepassee_id) WHERE piece_contrepassee_id IS NOT NULL;

-- Déclenché après `piece_garde` (ordre alphabétique des déclencheurs d'un même évènement) : la pièce a déjà passé les
-- contrôles de R1a-2 ; une exception ici annule toute l'instruction, compteur de numéros compris.
CREATE FUNCTION comptabilite.garde_separation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  origine comptabilite.piece;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF cardinality(NEW.modifiee_par) > 0 THEN
      RAISE EXCEPTION 'pièce : une pièce naît sans modification' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.cree_par <> OLD.cree_par THEN
    RAISE EXCEPTION 'pièce : l''auteur de la pièce est figé' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT (OLD.modifiee_par <@ NEW.modifiee_par) THEN
    RAISE EXCEPTION 'pièce : la liste des comptes qui ont modifié la pièce ne se réduit pas' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.piece_contrepassee_id IS DISTINCT FROM OLD.piece_contrepassee_id THEN
    RAISE EXCEPTION 'pièce : la pièce contrepassée est figée' USING ERRCODE = 'check_violation';
  END IF;

  IF OLD.statut = 'BROUILLON' AND NEW.statut = 'VALIDEE' THEN
    IF NEW.valide_par = NEW.cree_par OR NEW.valide_par = ANY (NEW.modifiee_par) THEN
      RAISE EXCEPTION 'pièce : on ne valide pas une pièce qu''on a saisie ou modifiée' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.piece_contrepassee_id IS NOT NULL THEN
      SELECT * INTO origine FROM comptabilite.piece WHERE id = NEW.piece_contrepassee_id;
      IF origine.journal_id <> NEW.journal_id THEN
        RAISE EXCEPTION 'pièce : une contrepassation est passée dans le journal de la pièce d''origine' USING ERRCODE = 'check_violation';
      END IF;
      IF EXISTS (
           (SELECT compte_id, tiers_id, debit, credit FROM comptabilite.ligne WHERE piece_id = NEW.id
            EXCEPT ALL
            SELECT compte_id, tiers_id, credit, debit FROM comptabilite.ligne WHERE piece_id = origine.id)
           UNION ALL
           (SELECT compte_id, tiers_id, credit, debit FROM comptabilite.ligne WHERE piece_id = origine.id
            EXCEPT ALL
            SELECT compte_id, tiers_id, debit, credit FROM comptabilite.ligne WHERE piece_id = NEW.id)) THEN
        RAISE EXCEPTION 'pièce : une contrepassation reprend les lignes de la pièce d''origine, débit et crédit inversés'
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER piece_garde_separation BEFORE INSERT OR UPDATE ON comptabilite.piece
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_separation();

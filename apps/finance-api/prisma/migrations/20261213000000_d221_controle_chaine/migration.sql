-- D221 (option B, D103) : trace des contrôles d'intégrité de la chaîne des écritures validées (FIN-CPT-14).
--
-- Chaque contrôle, lancé chaque nuit par le serveur (origine PLANIFIE) ou à la demande par une personne habilitée (origine MANUEL),
-- laisse une ligne. La BASE en fixe le contenu : l'application ne fournit que le dossier, l'origine et l'auteur ; le déclencheur
-- rejoue `comptabilite.verifier_chaine`, compte les pièces validées et écrit lui-même le résultat. Une ligne qui dirait « conforme »
-- sans que la chaîne le soit ne peut donc pas être écrite. La trace est en ajout seul.
--
-- La trace complète aussi le contrôle : une chaîne qui RACCOURCIT d'un contrôle à l'autre (pièces validées disparues en fin de
-- chaîne, que la chaîne seule ne voit pas) est un défaut.

CREATE TABLE comptabilite.controle_chaine (
  id                 uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id         uuid         NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  lance_le           timestamptz  NOT NULL DEFAULT now(),
  origine            varchar(10)  NOT NULL CHECK (origine IN ('PLANIFIE', 'MANUEL')),
  -- Personne qui a lancé le contrôle (compte du service des comptes, sans clé étrangère) ; vide pour un contrôle planifié.
  lance_par          uuid,
  resultat           varchar(10)  NOT NULL CHECK (resultat IN ('CONFORME', 'DEFAUT')),
  pieces_controlees  bigint       NOT NULL CHECK (pieces_controlees >= 0),
  -- Première anomalie trouvée (pièce et rang quand l'anomalie porte sur une pièce ; sans clé étrangère : la pièce peut manquer).
  piece_en_defaut    uuid,
  rang_en_defaut     bigint,
  anomalie           varchar(300),
  CONSTRAINT controle_auteur_selon_origine CHECK ((origine = 'MANUEL') = (lance_par IS NOT NULL)),
  CONSTRAINT controle_anomalie_selon_resultat CHECK ((resultat = 'DEFAUT') = (anomalie IS NOT NULL)),
  CONSTRAINT controle_piece_seulement_en_defaut CHECK (resultat = 'DEFAUT' OR (piece_en_defaut IS NULL AND rang_en_defaut IS NULL))
);
CREATE INDEX controle_chaine_dossier_date ON comptabilite.controle_chaine (dossier_id, lance_le DESC);

-- Le résultat est calculé ici, jamais recopié de l'application.
CREATE FUNCTION comptabilite.calculer_controle() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  defaut     record;
  precedent  bigint;
BEGIN
  NEW.lance_le := now();
  SELECT count(*) INTO NEW.pieces_controlees FROM comptabilite.piece WHERE dossier_id = NEW.dossier_id AND statut = 'VALIDEE';
  SELECT * INTO defaut FROM comptabilite.verifier_chaine(NEW.dossier_id) LIMIT 1;
  IF FOUND THEN
    NEW.resultat := 'DEFAUT';
    NEW.piece_en_defaut := defaut.piece_id;
    NEW.rang_en_defaut := defaut.rang_chaine;
    NEW.anomalie := defaut.anomalie;
    RETURN NEW;
  END IF;
  SELECT max(pieces_controlees) INTO precedent FROM comptabilite.controle_chaine WHERE dossier_id = NEW.dossier_id;
  IF precedent IS NOT NULL AND NEW.pieces_controlees < precedent THEN
    NEW.resultat := 'DEFAUT';
    NEW.piece_en_defaut := NULL;
    NEW.rang_en_defaut := NEW.pieces_controlees + 1;
    NEW.anomalie := format('chaîne raccourcie : %s pièces validées, %s lors d''un contrôle précédent', NEW.pieces_controlees, precedent);
    RETURN NEW;
  END IF;
  NEW.resultat := 'CONFORME';
  NEW.piece_en_defaut := NULL;
  NEW.rang_en_defaut := NULL;
  NEW.anomalie := NULL;
  RETURN NEW;
END $$;
CREATE TRIGGER controle_chaine_calcul BEFORE INSERT ON comptabilite.controle_chaine
  FOR EACH ROW EXECUTE FUNCTION comptabilite.calculer_controle();

-- Trace en ajout seul : ni modification, ni suppression, ni TRUNCATE.
CREATE FUNCTION comptabilite.refuser_modification_controle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'trace des contrôles d''intégrité en ajout seul : % interdit', TG_OP USING ERRCODE = 'check_violation';
END $$;
CREATE TRIGGER controle_chaine_ajout_seul BEFORE UPDATE OR DELETE ON comptabilite.controle_chaine
  FOR EACH ROW EXECUTE FUNCTION comptabilite.refuser_modification_controle();
CREATE TRIGGER controle_chaine_sans_truncate BEFORE TRUNCATE ON comptabilite.controle_chaine
  FOR EACH STATEMENT EXECUTE FUNCTION comptabilite.refuser_modification_controle();

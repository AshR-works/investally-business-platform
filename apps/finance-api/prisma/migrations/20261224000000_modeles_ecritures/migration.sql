-- Modèles d'écritures (D130, option B) : des pièces types partagées par société, qui pré-remplissent un brouillon. Un modèle n'est
-- jamais une écriture : la pièce qu'il prépare suit le circuit habituel (brouillon, validation par une autre personne, numéro et
-- chaîne à la validation). Tenue par le RAF et le comptable (`finance.templates.manage`), chaque changement audité par l'API.
--
-- Garanties ajoutées, en base, quel que soit le code qui écrit :
--   M1 le journal, les comptes et les codes de taxe d'un modèle appartiennent à la société du modèle (clés composées) ;
--   M2 un modèle ne se supprime pas (il se désactive) ; sa société est figée ; son nom est unique dans la société, sans tenir compte
--      de la casse ; sa version augmente d'un pas à chaque modification ;
--   M3 une ligne est au débit ou au crédit ; son montant est fixe (plus grand que zéro) ou à saisir (vide) ;
--   M4 une ligne de taxe porte un code et une base fixe, et pas de montant (calculé au taux en vigueur à la date de la pièce) ;
--      une ligne sans code n'a pas de base ;
--   M5 les lignes d'un modèle sont numérotées sans doublon.

ALTER TABLE comptabilite.journal ADD CONSTRAINT journal_id_dossier UNIQUE (id, dossier_id);

CREATE TABLE comptabilite.modele_ecriture (
  id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id  uuid          NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  nom         varchar(100)  NOT NULL CHECK (btrim(nom) <> '' AND nom = btrim(nom)),
  journal_id  uuid          NOT NULL,
  libelle     varchar(300)  NOT NULL CHECK (btrim(libelle) <> ''),
  actif       boolean       NOT NULL DEFAULT true,
  version     integer       NOT NULL DEFAULT 1 CHECK (version >= 1),
  cree_par    uuid          NOT NULL,
  created_at  timestamptz   NOT NULL DEFAULT now(),
  updated_at  timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT modele_ecriture_id_dossier UNIQUE (id, dossier_id),
  -- M1
  CONSTRAINT modele_ecriture_journal_fk FOREIGN KEY (journal_id, dossier_id) REFERENCES comptabilite.journal (id, dossier_id)
);

-- M2 : nom unique sans tenir compte de la casse.
CREATE UNIQUE INDEX modele_ecriture_nom_unique ON comptabilite.modele_ecriture (dossier_id, lower(nom));

CREATE TABLE comptabilite.ligne_modele (
  id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  modele_id     uuid          NOT NULL,
  dossier_id    uuid          NOT NULL,
  rang          integer       NOT NULL CHECK (rang >= 1),
  compte_id     uuid          NOT NULL,
  libelle       varchar(300),
  -- M3
  sens          char(1)       NOT NULL CHECK (sens IN ('D', 'C')),
  montant       bigint        CHECK (montant > 0),
  code_taxe_id  uuid,
  base_taxe     bigint        CHECK (base_taxe > 0),
  -- M5
  CONSTRAINT ligne_modele_rang_unique UNIQUE (modele_id, rang),
  -- M1
  CONSTRAINT ligne_modele_modele_fk FOREIGN KEY (modele_id, dossier_id) REFERENCES comptabilite.modele_ecriture (id, dossier_id) ON DELETE RESTRICT,
  CONSTRAINT ligne_modele_compte_fk FOREIGN KEY (compte_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),
  CONSTRAINT ligne_modele_code_taxe_fk FOREIGN KEY (code_taxe_id, dossier_id) REFERENCES comptabilite.code_taxe (id, dossier_id),
  -- M4
  CONSTRAINT ligne_modele_taxe CHECK (
    (code_taxe_id IS NULL AND base_taxe IS NULL)
    OR (code_taxe_id IS NOT NULL AND base_taxe IS NOT NULL AND montant IS NULL)
  )
);

CREATE INDEX ligne_modele_compte ON comptabilite.ligne_modele (compte_id);

-- M2
CREATE FUNCTION comptabilite.garde_modele_ecriture() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'modèle « % » : il ne se supprime pas, il se désactive', OLD.nom USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.dossier_id <> OLD.dossier_id THEN
    RAISE EXCEPTION 'modèle « % » : société figée', OLD.nom USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.version <> OLD.version + 1 THEN
    RAISE EXCEPTION 'modèle « % » : la version augmente d''un pas à chaque modification', OLD.nom USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER modele_ecriture_garde BEFORE UPDATE OR DELETE ON comptabilite.modele_ecriture
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_modele_ecriture();

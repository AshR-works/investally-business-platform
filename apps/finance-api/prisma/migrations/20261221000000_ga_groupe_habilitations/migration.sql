-- G-a (D124, ADR-0025) : groupe de sociétés rattachées à Investally et habilitations par société ou sur tout le groupe.
-- Le schéma comptable (pièces, lignes, chaîne, numérotation) ne change pas : chaque société garde ses propres livres.
--   G1  une société n'est pas sa propre société mère ;
--   G2  un seul niveau : la société mère n'a pas elle-même de société mère, et une société qui a des sociétés rattachées ne peut
--       pas être rattachée à son tour ;
--   H1  portée GROUPE sans société, portée SOCIETE avec une société ;
--   H2  au plus une habilitation active par personne et par portée (une par société, une pour le groupe) ;
--   H3  une habilitation n'est jamais supprimée ;
--   H4  une habilitation n'est jamais modifiée, sauf son retrait, posé une seule fois.

-- ──────────────── Rattachement ────────────────
ALTER TABLE comptabilite.dossier
  ADD COLUMN societe_mere_id uuid,
  ADD CONSTRAINT dossier_societe_mere_fkey FOREIGN KEY (societe_mere_id) REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  ADD CONSTRAINT dossier_pas_sa_propre_mere CHECK (societe_mere_id IS NULL OR societe_mere_id <> id);

CREATE INDEX dossier_societe_mere ON comptabilite.dossier (societe_mere_id) WHERE societe_mere_id IS NOT NULL;

-- G2 : verrou sur la société mère pour que deux rattachements simultanés ne créent pas un second niveau.
CREATE FUNCTION comptabilite.garde_rattachement() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  mere_de_la_mere uuid;
BEGIN
  IF NEW.societe_mere_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT d.societe_mere_id INTO mere_de_la_mere FROM comptabilite.dossier d WHERE d.id = NEW.societe_mere_id FOR UPDATE;
  IF mere_de_la_mere IS NOT NULL THEN
    RAISE EXCEPTION 'un seul niveau de rattachement : la société mère est elle-même rattachée' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM comptabilite.dossier d WHERE d.societe_mere_id = NEW.id) THEN
    RAISE EXCEPTION 'un seul niveau de rattachement : cette société a déjà des sociétés rattachées' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER dossier_rattachement BEFORE INSERT OR UPDATE OF societe_mere_id ON comptabilite.dossier
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_rattachement();

-- ──────────────── Habilitations ────────────────
CREATE TABLE comptabilite.habilitation (
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  personne_id  uuid        NOT NULL,
  portee       varchar(8)  NOT NULL,
  dossier_id   uuid,
  accordee_le  timestamptz(6) NOT NULL DEFAULT now(),
  accordee_par uuid,
  retiree_le   timestamptz(6),
  retiree_par  uuid,
  CONSTRAINT habilitation_pkey PRIMARY KEY (id),
  CONSTRAINT habilitation_dossier_fkey FOREIGN KEY (dossier_id) REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  CONSTRAINT habilitation_portee CHECK (portee IN ('GROUPE', 'SOCIETE')),
  CONSTRAINT habilitation_portee_societe CHECK ((portee = 'GROUPE') = (dossier_id IS NULL)),
  CONSTRAINT habilitation_retrait CHECK (retiree_le IS NULL OR retiree_le >= accordee_le)
);

CREATE INDEX habilitation_personne ON comptabilite.habilitation (personne_id);
-- H2 : une seule habilitation active par personne et par société, et une seule pour le groupe.
CREATE UNIQUE INDEX habilitation_active_societe ON comptabilite.habilitation (personne_id, dossier_id) WHERE retiree_le IS NULL AND dossier_id IS NOT NULL;
CREATE UNIQUE INDEX habilitation_active_groupe ON comptabilite.habilitation (personne_id) WHERE retiree_le IS NULL AND dossier_id IS NULL;

-- H3 et H4.
CREATE FUNCTION comptabilite.garde_habilitation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'une habilitation n''est jamais supprimée : retirez-la' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.retiree_le IS NOT NULL THEN
    RAISE EXCEPTION 'habilitation déjà retirée' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.id <> OLD.id OR NEW.personne_id <> OLD.personne_id OR NEW.portee <> OLD.portee OR NEW.dossier_id IS DISTINCT FROM OLD.dossier_id
     OR NEW.accordee_le <> OLD.accordee_le OR NEW.accordee_par IS DISTINCT FROM OLD.accordee_par OR NEW.retiree_le IS NULL THEN
    RAISE EXCEPTION 'une habilitation ne change pas : seul son retrait est possible' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER habilitation_intangible BEFORE UPDATE OR DELETE ON comptabilite.habilitation
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_habilitation();

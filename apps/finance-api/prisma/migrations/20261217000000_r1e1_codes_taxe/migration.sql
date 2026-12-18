-- R1e-1 (D118 option B, D119) : codes de taxe et leurs versions datées (FINANCE-09, FIN-SOC-07 : aucun taux codé en dur).
-- Les codes sont chargés par la commande `importer-taxes` à partir d'un classeur validé par le RAF ; l'écran de tenue par le
-- responsable financier viendra avant la mise en production (D118 option C, dette D230).
--
-- Garanties ajoutées, en base, quel que soit le code qui écrit :
--   T1 les comptes d'un code (taxe, miroir, attente) appartiennent au dossier du code ; le compte d'attente est distinct du compte
--      de taxe ; une taxe « pour compte » (autoliquidation) a un compte miroir ;
--   T2 un code ne se supprime pas (il se désactive) ; son dossier et son code sont figés ;
--   T3 un taux est compris entre 0 et 100 % ; s'il est décomposé (taux principal et centimes additionnels), il en est le produit ;
--   T4 deux versions d'un même code ne sont jamais valables le même jour ; une fin de validité ne précède pas le début ;
--   T5 une version ne se supprime pas et reste rattachée à son code.
--
-- Hors de R1e-1 (R1e-2) : la taxe portée par les lignes d'écriture, le gel en base d'une version utilisée par une pièce validée
-- (RG-TVA-06) et la taxe dans l'empreinte des pièces (dette D231).

CREATE TABLE comptabilite.code_taxe (
  id                    uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  dossier_id            uuid         NOT NULL REFERENCES comptabilite.dossier (id) ON DELETE RESTRICT,
  code                  varchar(12)  NOT NULL CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{0,11}$'),
  libelle               varchar(200) NOT NULL CHECK (btrim(libelle) <> ''),
  sens                  varchar(12)  NOT NULL CHECK (sens IN ('VENTE', 'ACHAT', 'POUR_COMPTE', 'RETENUE')),
  compte_taxe_id        uuid         NOT NULL,
  compte_miroir_id      uuid,
  compte_attente_id     uuid,
  exigibilite           varchar(12)  CHECK (exigibilite IN ('LIVRAISON', 'ENCAISSEMENT', 'DEDOUANEMENT')),
  prix_ttc              boolean      NOT NULL DEFAULT false,
  rubrique_declaration  varchar(30),
  actif                 boolean      NOT NULL DEFAULT true,
  created_at            timestamptz  NOT NULL DEFAULT now(),
  updated_at            timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT code_taxe_unique UNIQUE (dossier_id, code),
  CONSTRAINT code_taxe_id_dossier UNIQUE (id, dossier_id),
  -- T1
  CONSTRAINT code_taxe_compte_taxe_fk FOREIGN KEY (compte_taxe_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),
  CONSTRAINT code_taxe_compte_miroir_fk FOREIGN KEY (compte_miroir_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),
  CONSTRAINT code_taxe_compte_attente_fk FOREIGN KEY (compte_attente_id, dossier_id) REFERENCES comptabilite.compte (id, dossier_id),
  CONSTRAINT code_taxe_attente_distinct CHECK (compte_attente_id IS NULL OR compte_attente_id <> compte_taxe_id),
  CONSTRAINT code_taxe_miroir_pour_compte CHECK (sens <> 'POUR_COMPTE' OR compte_miroir_id IS NOT NULL)
);

CREATE TABLE comptabilite.code_taxe_version (
  id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  code_taxe_id      uuid          NOT NULL REFERENCES comptabilite.code_taxe (id) ON DELETE RESTRICT,
  -- T3
  taux              numeric(7, 4) NOT NULL CHECK (taux BETWEEN 0 AND 100),
  taux_principal    numeric(7, 4) CHECK (taux_principal BETWEEN 0 AND 100),
  taux_additionnel  numeric(7, 4) CHECK (taux_additionnel BETWEEN 0 AND 100),
  valable_du        date          NOT NULL,
  valable_au        date,
  created_at        timestamptz   NOT NULL DEFAULT now(),
  updated_at        timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT code_taxe_version_debut_unique UNIQUE (code_taxe_id, valable_du),
  CONSTRAINT code_taxe_version_dates CHECK (valable_au IS NULL OR valable_au >= valable_du),
  CONSTRAINT code_taxe_version_decomposition CHECK (
    (taux_principal IS NULL AND taux_additionnel IS NULL)
    OR (taux_principal IS NOT NULL AND taux_additionnel IS NOT NULL
        AND taux = round(taux_principal * (1 + taux_additionnel / 100), 4))
  )
);

-- T2
CREATE FUNCTION comptabilite.garde_code_taxe() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'code de taxe % : il ne se supprime pas, il se désactive', OLD.code USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.dossier_id <> OLD.dossier_id OR NEW.code <> OLD.code THEN
    RAISE EXCEPTION 'code de taxe % : dossier et code figés', OLD.code USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER code_taxe_garde BEFORE UPDATE OR DELETE ON comptabilite.code_taxe
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_code_taxe();

-- T4 et T5. Le verrou sur le code sérialise deux écritures concurrentes de versions du même code (deux imports), sans quoi
-- chacune pourrait ne pas voir la version de l'autre et laisser passer un chevauchement.
CREATE FUNCTION comptabilite.garde_code_taxe_version() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  code_lu varchar(12);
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

CREATE TRIGGER code_taxe_version_garde BEFORE INSERT OR UPDATE OR DELETE ON comptabilite.code_taxe_version
  FOR EACH ROW EXECUTE FUNCTION comptabilite.garde_code_taxe_version();

-- G-b (D124, ADR-0025, défauts D127) : fiche d'identité d'une société du groupe. La raison sociale, le NIU (`identifiant_fiscal`)
-- et le RCCM existaient ; s'y ajoutent le sigle, la forme juridique, l'activité et le régime fiscal. Tous restent modifiables
-- (audités par l'API) : seules la longueur des comptes et la devise sont figées, par la garde existante `garde_dossier`.
ALTER TABLE comptabilite.dossier
  ADD COLUMN sigle varchar(20),
  ADD COLUMN forme_juridique varchar(60),
  ADD COLUMN activite varchar(200),
  ADD COLUMN regime_fiscal varchar(60),
  ADD CONSTRAINT dossier_raison_sociale_renseignee CHECK (btrim(raison_sociale) <> '');

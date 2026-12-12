-- Rôle d'exécution d'une API (dette D220). À lancer par le PROPRIÉTAIRE de la base (l'utilisateur des migrations), une fois à la
-- création de la base (10-role-api.sh) ; idempotent : on peut le relancer sur une base existante.
--
-- Pourquoi : les garanties portées par PostgreSQL (journal d'audit en ajout seul, pièce comptable intangible, numérotation sans
-- trou, chaînage…) sont des déclencheurs. Le propriétaire des tables ou un super-utilisateur peut les désactiver. L'API se
-- connecte donc avec un rôle qui n'est ni l'un ni l'autre : il lit et écrit des lignes, et rien d'autre.
--
-- Paramètres de session à poser avant (le script ne contient aucun secret) :
--   SET investally.role_api = '<nom>';  SET investally.role_api_password = '<mot de passe>';

DO $$
DECLARE
  nom          text := current_setting('investally.role_api');
  mot_de_passe text := current_setting('investally.role_api_password');
  proprietaire text := current_user;
  schema_nom   text;
BEGIN
  IF nom !~ '^[a-z][a-z0-9_]{2,62}$' THEN
    RAISE EXCEPTION 'rôle d''exécution : nom invalide';
  END IF;
  IF length(mot_de_passe) < 20 THEN
    RAISE EXCEPTION 'rôle d''exécution : mot de passe trop court (20 caractères au moins)';
  END IF;
  IF nom = proprietaire THEN
    RAISE EXCEPTION 'rôle d''exécution : il doit différer du propriétaire de la base';
  END IF;

  -- Ni super-utilisateur, ni création de base ou de rôle, ni réplication, ni contournement des politiques de ligne, ni héritage.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = nom) THEN
    EXECUTE format('ALTER ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT PASSWORD %L', nom, mot_de_passe);
  ELSE
    EXECUTE format('CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT PASSWORD %L', nom, mot_de_passe);
  END IF;
  -- Le rôle n'appartient à aucun autre (sinon il hériterait de droits de propriétaire).
  IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.member WHERE r.rolname = nom) THEN
    RAISE EXCEPTION 'rôle d''exécution : il ne doit être membre d''aucun rôle';
  END IF;

  EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), nom);

  -- Objets à venir, créés par le propriétaire (migrations) : lecture et écriture de lignes seulement.
  -- Ni TRUNCATE, ni REFERENCES, ni TRIGGER, ni CREATE : le rôle ne peut ni vider une table, ni toucher un déclencheur.
  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I GRANT USAGE ON SCHEMAS TO %I', proprietaire, nom);
  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I', proprietaire, nom);
  EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I GRANT USAGE, SELECT ON SEQUENCES TO %I', proprietaire, nom);

  -- Objets déjà là (base existante, ou script relancé après des migrations).
  FOR schema_nom IN
    SELECT nspname FROM pg_namespace
     WHERE nspname NOT LIKE 'pg\_%' AND nspname <> 'information_schema' AND pg_get_userbyid(nspowner) = proprietaire
  LOOP
    EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I', schema_nom, nom);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA %I TO %I', schema_nom, nom);
    EXECUTE format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA %I TO %I', schema_nom, nom);
  END LOOP;
  -- Le schéma public sert aux migrations (table de suivi de Prisma) : le rôle n'y crée rien.
  EXECUTE format('REVOKE CREATE ON SCHEMA public FROM %I', nom);
END $$;

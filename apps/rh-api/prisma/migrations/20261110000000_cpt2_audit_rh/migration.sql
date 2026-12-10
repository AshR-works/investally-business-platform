-- API RH (CPT-2, D88 LC-5) : journal d'audit propre à la RH, identique à celui du service des comptes (partitionné par mois
-- dès sa création, en ajout seul). Les migrations RH qui suivent sont reprises telles quelles de apps/api (RH-1a, RH-2a,
-- RH-4a, RH-5c), sans les contrats ni les parcours (hors de la RH V1, D191). Aucune donnée à migrer (plan du lot, §2).

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "audit";

-- CreateEnum
CREATE TYPE "audit"."AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'VIEW', 'DOWNLOAD', 'EXPORT', 'LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'ACCESS_DENIED', 'PASSWORD_CHANGE', 'MFA_CHANGE', 'ROLE_CHANGE', 'SESSION_REVOKE', 'PASSWORD_RESET');

-- CreateTable
CREATE TABLE "audit"."audit_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "session_id" UUID,
    "module" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" VARCHAR(100) NOT NULL,
    "action" "audit"."AuditAction" NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "ip_address" VARCHAR(64) NOT NULL,
    "device" VARCHAR(300) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id","created_at")
) PARTITION BY RANGE ("created_at");


-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit"."audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit"."audit_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit"."audit_logs"("created_at");


-- -----------------------------------------------------------------------------
-- Journal d'audit : partitionné par mois dès sa création, en ajout seul (repris de S1 et S2)
-- -----------------------------------------------------------------------------
-- Partition de secours : un journal ne doit jamais perdre une ligne faute de partition (alerte si elle se remplit, SECURITY.md §10).
CREATE TABLE "audit"."audit_logs_default" PARTITION OF "audit"."audit_logs" DEFAULT;

-- Crée les partitions mensuelles (UTC) du mois précédent jusqu'à N mois dans le futur. Idempotent.
CREATE OR REPLACE FUNCTION "audit"."ensure_audit_partitions"(months_ahead integer DEFAULT 12)
RETURNS integer AS $$
DECLARE
  first_month date := date_trunc('month', (now() AT TIME ZONE 'UTC'))::date - interval '1 month';
  m date;
  created integer := 0;
  partition_name text;
BEGIN
  FOR i IN 0..(months_ahead + 1) LOOP
    m := (first_month + (i || ' month')::interval)::date;
    partition_name := format('audit_logs_%s', to_char(m, 'YYYY_MM'));
    IF to_regclass(format('audit.%I', partition_name)) IS NULL THEN
      EXECUTE format(
        'CREATE TABLE audit.%I PARTITION OF audit.audit_logs FOR VALUES FROM (%L) TO (%L)',
        partition_name,
        (m::timestamp AT TIME ZONE 'UTC'),
        ((m + interval '1 month')::timestamp AT TIME ZONE 'UTC')
      );
      created := created + 1;
    END IF;
  END LOOP;
  RETURN created;
END;
$$ LANGUAGE plpgsql;

SELECT "audit"."ensure_audit_partitions"(12);

-- Ajout seul : refuse UPDATE, DELETE (par ligne) et TRUNCATE, y compris pour le propriétaire de la table.
CREATE OR REPLACE FUNCTION "audit"."forbid_audit_log_mutation"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit.audit_logs est en ajout seul (append-only)';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "audit_logs_no_update_delete"
  BEFORE UPDATE OR DELETE ON "audit"."audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "audit"."forbid_audit_log_mutation"();
CREATE TRIGGER "audit_logs_no_truncate"
  BEFORE TRUNCATE ON "audit"."audit_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION "audit"."forbid_audit_log_mutation"();

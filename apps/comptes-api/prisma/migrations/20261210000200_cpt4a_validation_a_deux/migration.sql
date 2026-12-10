-- CPT-4a (D93, CPT4-2) : validation à deux. Un changement sensible touchant un administrateur attend l'accord d'un second
-- administrateur ; une seule demande en attente par opération et par sujet.

-- CreateEnum
CREATE TYPE "iam"."AdminRequestKind" AS ENUM ('ROLE_CHANGE', 'INVITATION', 'MFA_RESET', 'PASSWORD_RESET', 'REACTIVATION');

-- CreateEnum
CREATE TYPE "iam"."AdminRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "iam"."admin_requests" (
    "id" UUID NOT NULL,
    "kind" "iam"."AdminRequestKind" NOT NULL,
    "status" "iam"."AdminRequestStatus" NOT NULL DEFAULT 'PENDING',
    "subject_key" VARCHAR(254) NOT NULL,
    "target_user_id" UUID,
    "payload" JSONB NOT NULL,
    "requested_by" UUID NOT NULL,
    "requested_at" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "decided_by" UUID,
    "decided_at" TIMESTAMPTZ(6),

    CONSTRAINT "admin_requests_pkey" PRIMARY KEY ("id"),
    -- Jamais d'approbation par l'auteur de la demande, même par une écriture directe.
    CONSTRAINT "admin_requests_decider_not_requester" CHECK ("status" <> 'APPROVED' OR "decided_by" IS DISTINCT FROM "requested_by")
);

-- CreateIndex
CREATE INDEX "admin_requests_requested_at_idx" ON "iam"."admin_requests"("requested_at");

-- CreateIndex
CREATE INDEX "admin_requests_kind_subject_key_status_idx" ON "iam"."admin_requests"("kind", "subject_key", "status");

-- Une seule demande en attente par opération et par sujet : deux administrateurs qui demandent en même temps, un seul passe.
CREATE UNIQUE INDEX "admin_requests_one_pending_per_subject" ON "iam"."admin_requests"("kind", "subject_key") WHERE "status" = 'PENDING';

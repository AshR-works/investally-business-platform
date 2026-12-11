-- CPT-4b (D93, CPT4-5) : alerte à chaque connexion du compte de secours, affichée jusqu'à acquittement.

-- CreateTable
CREATE TABLE "iam"."emergency_alerts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "plateforme" "iam"."Plateforme" NOT NULL,
    "ip_address" VARCHAR(64) NOT NULL,
    "device" VARCHAR(300) NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "acknowledged_by" UUID,
    "acknowledged_at" TIMESTAMPTZ(6),

    CONSTRAINT "emergency_alerts_pkey" PRIMARY KEY ("id"),
    -- Le compte de secours n'acquitte jamais sa propre alerte, même par une écriture directe ; acquittement complet ou absent.
    CONSTRAINT "emergency_alerts_not_self_acknowledged" CHECK ("acknowledged_by" IS DISTINCT FROM "user_id"),
    CONSTRAINT "emergency_alerts_acknowledgement_complete" CHECK (("acknowledged_by" IS NULL) = ("acknowledged_at" IS NULL))
);

-- CreateIndex
CREATE INDEX "emergency_alerts_acknowledged_at_occurred_at_idx" ON "iam"."emergency_alerts"("acknowledged_at", "occurred_at");

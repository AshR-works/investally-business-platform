-- CPT-1 (D82, IW-3, IW-4) : chaque session appartient à une plateforme ; son cookie, ses jetons et son inactivité lui sont propres.
-- Aucune session existante à reprendre (base neuve du service des comptes) : la colonne est obligatoire d'emblée.

-- CreateEnum
CREATE TYPE "iam"."Plateforme" AS ENUM ('RH', 'FINANCE', 'CRM', 'ASSETS', 'ADMINISTRATION');

-- AlterTable
ALTER TABLE "iam"."user_sessions" ADD COLUMN "plateforme" "iam"."Plateforme" NOT NULL;

-- CreateIndex
CREATE INDEX "user_sessions_user_id_plateforme_idx" ON "iam"."user_sessions"("user_id", "plateforme");

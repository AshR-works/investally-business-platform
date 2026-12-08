-- RH-5c (D83) : congés de 30 jours ouvrés par an, soit 2,5 jours acquis par mois au lieu de 1,5 (D64). La RH garde la main dans les réglages.
ALTER TABLE "hr"."leave_settings" ALTER COLUMN "accrual_days_per_month" SET DEFAULT 2.5;

-- Seule la valeur de départ jamais modifiée (1,5 en version 1) passe à 2,5 : un réglage déjà changé par la RH est conservé.
-- La version augmente pour qu'un formulaire ouvert avant la migration ne puisse pas réécrire l'ancienne valeur.
UPDATE "hr"."leave_settings"
SET "accrual_days_per_month" = 2.5, "version" = "version" + 1, "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 1 AND "accrual_days_per_month" = 1.5 AND "version" = 1;

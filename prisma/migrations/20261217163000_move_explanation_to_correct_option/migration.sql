BEGIN;

ALTER TABLE "question_options"
  ADD COLUMN "explanation" TEXT,
  ADD CONSTRAINT "question_options_explanation_only_when_correct"
    CHECK ("is_correct" OR "explanation" IS NULL);

UPDATE "question_options" AS o
SET "explanation" = q."explanation"
FROM "questions" AS q
WHERE q."id" = o."question_id" AND o."is_correct"
  AND NULLIF(BTRIM(q."explanation"), '') IS NOT NULL;

ALTER TABLE "questions" DROP COLUMN "explanation";

COMMIT;

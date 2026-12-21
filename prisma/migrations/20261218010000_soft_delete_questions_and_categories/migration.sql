BEGIN;
ALTER TABLE "questions" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
ALTER TABLE "question_categories" ADD COLUMN "deleted_at" TIMESTAMPTZ(6);
COMMIT;

CREATE TABLE "question_categories" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "question_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "question_categories_name_key" ON "question_categories"("name");

ALTER TABLE "questions" ADD COLUMN "category_id" BIGINT;

INSERT INTO "question_categories" ("name", "description", "is_active", "sort_order", "updated_at")
SELECT 'Chưa phân loại', 'Danh mục tạm cho câu hỏi đã có trước khi phân loại được thiết lập.', true, 0, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "questions");

UPDATE "questions"
SET "category_id" = (
    SELECT "id" FROM "question_categories" WHERE "name" = 'Chưa phân loại'
)
WHERE "category_id" IS NULL;

ALTER TABLE "questions" ALTER COLUMN "category_id" SET NOT NULL;

CREATE INDEX "questions_category_id_idx" ON "questions"("category_id");

ALTER TABLE "questions"
ADD CONSTRAINT "questions_category_id_fkey"
FOREIGN KEY ("category_id") REFERENCES "question_categories"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE OR REPLACE FUNCTION "validate_question_correct_option"("target_question_id" BIGINT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  "correct_option_count" INTEGER;
BEGIN
  IF "target_question_id" IS NULL OR NOT EXISTS (
    SELECT 1 FROM "questions" WHERE "id" = "target_question_id"
  ) THEN
    RETURN;
  END IF;

  SELECT COUNT(*)
  INTO "correct_option_count"
  FROM "question_options"
  WHERE "question_id" = "target_question_id" AND "is_correct";

  IF "correct_option_count" <> 1 THEN
    RAISE EXCEPTION 'Question % must have exactly one correct option', "target_question_id"
      USING ERRCODE = '23514';
  END IF;
END;
$$;

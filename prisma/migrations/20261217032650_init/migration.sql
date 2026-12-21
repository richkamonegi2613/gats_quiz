-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OFFICER');

-- CreateEnum
CREATE TYPE "RoomStatus" AS ENUM ('DRAFT', 'OPEN', 'IN_PROGRESS', 'CLOSED');

-- CreateEnum
CREATE TYPE "ExamStatus" AS ENUM ('WAITING', 'IN_PROGRESS', 'COMPLETED', 'ABSENT');

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'OFFICER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "id" BIGSERIAL NOT NULL,
    "citizen_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "date_of_birth" DATE NOT NULL,
    "gender" TEXT NOT NULL,
    "address" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_options" (
    "id" BIGSERIAL NOT NULL,
    "question_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "image_url" TEXT,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "exam_name" TEXT NOT NULL,
    "max_students" INTEGER NOT NULL DEFAULT 50,
    "question_count" INTEGER NOT NULL DEFAULT 30,
    "passing_score" INTEGER NOT NULL DEFAULT 27,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "end_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "RoomStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exams" (
    "id" BIGSERIAL NOT NULL,
    "room_id" BIGINT NOT NULL,
    "student_id" BIGINT NOT NULL,
    "status" "ExamStatus" NOT NULL DEFAULT 'WAITING',
    "checked_in_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(6),
    "started_at" TIMESTAMPTZ(6),
    "submitted_at" TIMESTAMPTZ(6),
    "correct_count" INTEGER,
    "is_passed" BOOLEAN,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_questions" (
    "id" BIGSERIAL NOT NULL,
    "exam_id" BIGINT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "option_order" JSONB NOT NULL,
    "selected_option_id" BIGINT,
    "answered_at" TIMESTAMPTZ(6),

    CONSTRAINT "exam_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "students_citizen_id_key" ON "students"("citizen_id");

-- CreateIndex
CREATE UNIQUE INDEX "question_options_question_id_sort_order_key" ON "question_options"("question_id", "sort_order");

-- CreateIndex
CREATE INDEX "rooms_status_start_at_idx" ON "rooms"("status", "start_at");

-- CreateIndex
CREATE INDEX "exams_room_id_status_idx" ON "exams"("room_id", "status");

-- CreateIndex
CREATE INDEX "exams_student_id_idx" ON "exams"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "exams_room_id_student_id_key" ON "exams"("room_id", "student_id");

-- CreateIndex
CREATE INDEX "exam_questions_question_id_idx" ON "exam_questions"("question_id");

-- CreateIndex
CREATE INDEX "exam_questions_selected_option_id_idx" ON "exam_questions"("selected_option_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_questions_exam_id_question_id_key" ON "exam_questions"("exam_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_questions_exam_id_sort_order_key" ON "exam_questions"("exam_id", "sort_order");

-- AddForeignKey
ALTER TABLE "question_options" ADD CONSTRAINT "question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "question_options"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Business check constraints not supported by Prisma Schema.
ALTER TABLE "students"
ADD CONSTRAINT "students_citizen_id_format_check"
CHECK ("citizen_id" ~ '^[0-9]{12}$');

ALTER TABLE "rooms"
ADD CONSTRAINT "rooms_max_students_check" CHECK ("max_students" > 0 AND "max_students" <= 50),
ADD CONSTRAINT "rooms_question_count_check" CHECK ("question_count" > 0),
ADD CONSTRAINT "rooms_passing_score_check" CHECK ("passing_score" > 0 AND "passing_score" <= "question_count"),
ADD CONSTRAINT "rooms_period_check" CHECK ("end_at" > "start_at");

-- Allow at most one correct option per question. Deferred triggers below
-- additionally require exactly one correct option at transaction commit.
CREATE UNIQUE INDEX "question_options_one_correct_per_question_idx"
ON "question_options"("question_id")
WHERE "is_correct";

CREATE FUNCTION "validate_question_correct_option"("target_question_id" BIGINT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  "correct_option_count" INTEGER;
BEGIN
  IF "target_question_id" IS NULL THEN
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

CREATE FUNCTION "check_question_correct_option_from_options"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM "validate_question_correct_option"(OLD."question_id");
    RETURN OLD;
  END IF;

  PERFORM "validate_question_correct_option"(NEW."question_id");

  IF TG_OP = 'UPDATE' AND OLD."question_id" IS DISTINCT FROM NEW."question_id" THEN
    PERFORM "validate_question_correct_option"(OLD."question_id");
  END IF;

  RETURN NEW;
END;
$$;

CREATE FUNCTION "check_question_correct_option_from_questions"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM "validate_question_correct_option"(NEW."id");
  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "question_options_exactly_one_correct"
AFTER INSERT OR UPDATE OR DELETE ON "question_options"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "check_question_correct_option_from_options"();

CREATE CONSTRAINT TRIGGER "questions_exactly_one_correct_option"
AFTER INSERT OR UPDATE ON "questions"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "check_question_correct_option_from_questions"();

-- Validate the selected option against the question on the same exam row.
-- FOR SHARE prevents the option from being moved or deleted before commit.
CREATE FUNCTION "check_exam_question_selected_option"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  "selected_option_question_id" BIGINT;
BEGIN
  IF NEW."selected_option_id" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT "question_id"
  INTO "selected_option_question_id"
  FROM "question_options"
  WHERE "id" = NEW."selected_option_id"
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected option % does not exist', NEW."selected_option_id"
      USING ERRCODE = '23503';
  END IF;

  IF "selected_option_question_id" <> NEW."question_id" THEN
    RAISE EXCEPTION 'Selected option % does not belong to question %',
      NEW."selected_option_id", NEW."question_id"
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER "exam_questions_selected_option_matches_question"
AFTER INSERT OR UPDATE ON "exam_questions"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "check_exam_question_selected_option"();


-- Nullable fields preserve all existing profile data.
ALTER TABLE "student_profiles"
  ADD COLUMN "studyYear" SMALLINT,
  ADD COLUMN "gpa" DECIMAL(3,2),
  ADD COLUMN "avatarUrl" VARCHAR(2048),
  ADD COLUMN "experience" VARCHAR(2000),
  ADD CONSTRAINT "student_profiles_studyYear_check" CHECK ("studyYear" IS NULL OR "studyYear" BETWEEN 1 AND 12),
  ADD CONSTRAINT "student_profiles_gpa_check" CHECK ("gpa" IS NULL OR "gpa" BETWEEN 0 AND 4);

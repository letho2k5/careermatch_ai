CREATE TABLE "student_education" (
  "id" UUID NOT NULL,
  "studentProfileId" UUID NOT NULL,
  "institution" VARCHAR(180) NOT NULL,
  "degree" VARCHAR(180),
  "major" VARCHAR(180),
  "period" VARCHAR(120),
  "startMonth" VARCHAR(7),
  "endMonth" VARCHAR(7),
  "gpa" DECIMAL(3,2),
  "thesis" VARCHAR(2000),
  "showGpa" BOOLEAN NOT NULL DEFAULT true,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "student_education_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "student_education_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "student_education_gpa_check" CHECK ("gpa" IS NULL OR ("gpa" >= 0 AND "gpa" <= 4))
);
CREATE INDEX "student_education_studentProfileId_createdAt_idx" ON "student_education"("studentProfileId", "createdAt");
CREATE UNIQUE INDEX "student_education_one_primary_idx" ON "student_education"("studentProfileId") WHERE "isPrimary" = true;

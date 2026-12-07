-- Retain old assessments and attempts; snapshot fields are populated for new attempts.
ALTER TABLE "assessments" ADD COLUMN "version" VARCHAR(80) NOT NULL DEFAULT '1';
ALTER TABLE "assessment_options" ADD COLUMN "dimensionScores" JSONB;
ALTER TABLE "assessment_attempts"
  ADD COLUMN "assessmentVersion" VARCHAR(80),
  ADD COLUMN "algorithmVersion" VARCHAR(80),
  ADD COLUMN "questionSnapshot" JSONB,
  ADD COLUMN "result" JSONB;

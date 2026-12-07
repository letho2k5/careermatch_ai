-- Persist only the last successful manual recalculation time per student.
ALTER TABLE "student_profiles" ADD COLUMN "matchesRecalculatedAt" TIMESTAMPTZ(3);

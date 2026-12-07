-- Add nullable audit information without changing existing history rows.
ALTER TABLE "application_status_history"
  ADD COLUMN "previousStatus" "ApplicationStatus",
  ADD COLUMN "actorUserId" UUID;

ALTER TABLE "application_status_history"
  ADD CONSTRAINT "application_status_history_actorUserId_fkey"
  FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "cvs" (
  "id" UUID NOT NULL,
  "studentProfileId" UUID NOT NULL,
  "name" VARCHAR(180) NOT NULL,
  "storageKey" VARCHAR(100) NOT NULL,
  "mimeType" VARCHAR(100) NOT NULL,
  "size" INTEGER NOT NULL,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "cvs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cvs_size_check" CHECK ("size" > 0 AND "size" <= 10485760),
  CONSTRAINT "cvs_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "student_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "cvs_storageKey_key" ON "cvs"("storageKey");
CREATE INDEX "cvs_studentProfileId_idx" ON "cvs"("studentProfileId");
CREATE UNIQUE INDEX "cvs_one_default_per_student" ON "cvs"("studentProfileId") WHERE "isDefault" = true;
ALTER TABLE "applications" ADD COLUMN "cvId" UUID;
ALTER TABLE "applications" ADD CONSTRAINT "applications_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "cvs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

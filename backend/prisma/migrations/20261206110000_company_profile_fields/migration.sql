ALTER TABLE "companies"
  ADD COLUMN "logoUrl" VARCHAR(2048),
  ADD COLUMN "contactEmail" VARCHAR(320),
  ADD COLUMN "phone" VARCHAR(32),
  ADD COLUMN "businessNumber" VARCHAR(80);
CREATE UNIQUE INDEX "companies_businessNumber_key" ON "companies"("businessNumber");

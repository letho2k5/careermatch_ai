CREATE TABLE "student_career_interests" (
  "studentProfileId" UUID NOT NULL,
  "categoryId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "student_career_interests_pkey" PRIMARY KEY ("studentProfileId", "categoryId"),
  CONSTRAINT "student_career_interests_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "student_career_interests_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "career_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "student_career_interests_categoryId_idx" ON "student_career_interests"("categoryId");

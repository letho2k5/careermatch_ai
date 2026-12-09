-- Add optional target job; existing roadmap records are retained.
ALTER TABLE "skill_roadmaps" ADD COLUMN "targetJobId" UUID;
CREATE INDEX "skill_roadmaps_targetJobId_idx" ON "skill_roadmaps"("targetJobId");
ALTER TABLE "skill_roadmaps" ADD CONSTRAINT "skill_roadmaps_targetJobId_fkey"
  FOREIGN KEY ("targetJobId") REFERENCES "jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Only explicit catalog mappings are returned as skill learning resources.
CREATE TABLE "learning_resource_skills" (
  "resourceId" UUID NOT NULL,
  "skillId" UUID NOT NULL,
  CONSTRAINT "learning_resource_skills_pkey" PRIMARY KEY ("resourceId", "skillId")
);
CREATE INDEX "learning_resource_skills_skillId_idx" ON "learning_resource_skills"("skillId");
ALTER TABLE "learning_resource_skills" ADD CONSTRAINT "learning_resource_skills_resourceId_fkey"
  FOREIGN KEY ("resourceId") REFERENCES "learning_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "learning_resource_skills" ADD CONSTRAINT "learning_resource_skills_skillId_fkey"
  FOREIGN KEY ("skillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

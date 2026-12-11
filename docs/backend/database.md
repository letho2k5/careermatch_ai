# CareerMatch AI Flutter database

The NestJS backend uses Prisma 7 and PostgreSQL 17. The local Compose service is
isolated from the web project's database. The initial migration is
`backend/prisma/migrations/20261204000000_initial/migration.sql`. The schema in
`backend/prisma/schema.prisma` is the source of truth for Prisma models.

## Business areas

| Area | Tables and purpose |
| --- | --- |
| Authentication | `users` stores accounts and roles; `account_tokens` stores verification/reset token hashes; `auth_sessions` and `refresh_tokens` describe sessions and hashed refresh tokens. These models do not by themselves implement authentication. |
| Students | `student_profiles` stores a student's profile, `skills` is the shared catalog, and `student_skills` joins profiles to skills. |
| Education | `student_education` stores owned education records. A foreign key cascades deletion with its student profile, and a partial unique index permits at most one primary record per student. |
| Employers | `companies` stores employer organizations and their verification status; `employer_profiles` associates employer accounts with companies. |
| Recruitment | `jobs` describes opportunities, `job_skills` describes required skills, `saved_jobs` stores bookmarks, `applications` stores applications, and `application_status_history` stores status changes. |
| Career orientation | `career_categories` is a hierarchical catalog; `career_goals` stores student goals. `assessments`, `assessment_questions`, `assessment_options`, `assessment_attempts`, and `assessment_responses` describe assessments and answers. |
| Development | `skill_roadmaps`, `roadmap_milestones`, and `roadmap_tasks` track a student's development plan; `learning_resources` is a resource catalog. |
| Matching | `job_matches` stores a score and optional explanatory factors for a student/job pair. It does not establish that an AI service exists. |
| Notifications | `notifications` stores in-app notifications and `notification_outbox` describes queued deliveries. An outbox record alone does not send a message. |
| Moderation | `reports` stores reports and their resolution; `audit_logs` stores actions and optional metadata. |

The Prisma `_prisma_migrations` table additionally tracks applied migrations; it
is maintained by Prisma rather than represented as an application model.

## Main relationships

```mermaid
erDiagram
    users ||--o| student_profiles : owns
    student_profiles ||--o{ student_education : has
    users ||--o| employer_profiles : owns
    users ||--o{ account_tokens : has
    users ||--o{ auth_sessions : opens
    auth_sessions ||--o{ refresh_tokens : issues
    companies o|--o{ employer_profiles : employs
    companies ||--o{ jobs : offers
    employer_profiles ||--o{ jobs : creates
    student_profiles ||--o{ student_skills : has
    skills ||--o{ student_skills : classifies
    jobs ||--o{ job_skills : requires
    skills ||--o{ job_skills : classifies
    student_profiles ||--o{ saved_jobs : saves
    jobs ||--o{ saved_jobs : bookmarked
    student_profiles ||--o{ applications : submits
    jobs ||--o{ applications : receives
    applications ||--o{ application_status_history : has
    student_profiles ||--o{ job_matches : receives
    jobs ||--o{ job_matches : matched
    career_categories o|--o{ career_categories : contains
    career_categories o|--o{ career_goals : categorizes
    student_profiles ||--o{ career_goals : sets
    student_profiles ||--o{ skill_roadmaps : follows
    career_goals o|--o{ skill_roadmaps : guides
    skill_roadmaps ||--o{ roadmap_milestones : contains
    roadmap_milestones ||--o{ roadmap_tasks : contains
    assessments ||--o{ assessment_questions : contains
    assessment_questions ||--o{ assessment_options : offers
    assessments ||--o{ assessment_attempts : has
    student_profiles ||--o{ assessment_attempts : completes
    assessment_attempts ||--o{ assessment_responses : records
    users ||--o{ notifications : receives
    users ||--o{ reports : submits
    users o|--o{ audit_logs : performs
```

Many-to-many relationships are represented explicitly by `student_skills`,
`job_skills`, and `saved_jobs`. An application's `(jobId, studentProfileId)`
pair and a job match's `(studentProfileId, jobId)` pair are unique. Optional
relationships use nullable foreign keys; deletion behavior is specified by the
migration. `reports.targetId` is a polymorphic identifier, not a foreign key.
The schema does not currently include interview or learning-resource link
tables, and the database does not enforce every cross-record business rule.

## Local setup

From `backend`, copy `.env.example` to an ignored `.env`, generate a strong
local password, and set `DATABASE_URL` using the same PostgreSQL credentials.
Do not publish or commit the `.env` file.

```powershell
docker compose -p careermatch_flutter up -d postgres
npm ci
npm run prisma:generate
npx prisma migrate deploy
npx prisma migrate status
npm run build
```

Use versioned migrations for schema changes and inspect their SQL before
applying them. Avoid resetting a database containing data. For development
seed instructions and demo credentials, see `backend/README.md`; the seed
requires explicit development opt-in and the Flutter database on port 5433.

In pgAdmin create a server connection with host `127.0.0.1`, port `5433`,
maintenance database `careermatch_flutter`, and username
`careermatch_flutter_user`. Enter the local password from the ignored `.env`.
The HTTP health check is `GET /api/v1/health/database` when the API is running.
`npx prisma migrate status` checks migration state; `prisma migrate diff` can
compare the configured datasource with the Prisma schema without changing it.

Keep credentials out of Git and logs, restrict database access to loopback, and
use separate databases and credentials for tests and production. Account token
and refresh token fields store hashes; authorization and secure token lifecycle
must be enforced by the application. Avoid placing secrets or unnecessary
personal data in audit metadata or outbox payloads.

## Schema reference

The following reference is generated from the Prisma schema: field lines include
types, optionality, keys, defaults, and relations; model directives specify
unique constraints, indexes and database table mappings. PostgreSQL unique
constraints generated by Prisma may appear as unique indexes.

### Enums

- **UserRole**: `STUDENT`, `EMPLOYER`, `ADMIN`, `ADVISOR`.
- **UserStatus**: `PENDING_EMAIL_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `DELETED`.
- **AccountTokenType**: `EMAIL_VERIFICATION`, `PASSWORD_RESET`.
- **SkillProficiency**: `BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`.
- **CompanySize**: `STARTUP`, `SMALL`, `MEDIUM`, `LARGE`, `ENTERPRISE`.
- **CompanyVerificationStatus**: `UNVERIFIED`, `PENDING`, `VERIFIED`, `REJECTED`.
- **JobStatus**: `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `PAUSED`, `CLOSED`, `REJECTED`.
- **EmploymentType**: `FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERNSHIP`, `TEMPORARY`.
- **WorkMode**: `ONSITE`, `HYBRID`, `REMOTE`.
- **ApplicationStatus**: `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `INTERVIEWING`, `OFFERED`, `HIRED`, `REJECTED`, `WITHDRAWN`.
- **CareerGoalStatus**: `ACTIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`.
- **AssessmentAttemptStatus**: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`.
- **RoadmapStatus**: `ACTIVE`, `PAUSED`, `COMPLETED`, `ARCHIVED`.
- **MilestoneStatus**: `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`.
- **LearningResourceType**: `ARTICLE`, `VIDEO`, `COURSE`, `DOCUMENTATION`, `EXERCISE`, `OTHER`.
- **NotificationType**: `APPLICATION_UPDATE`, `JOB_RECOMMENDATION`, `ACCOUNT_SECURITY`, `SYSTEM_ANNOUNCEMENT`.
- **DeliveryChannel**: `IN_APP`, `EMAIL`.
- **OutboxStatus**: `PENDING`, `PROCESSING`, `SENT`, `FAILED`, `CANCELLED`.
- **ReportTargetType**: `USER`, `COMPANY`, `JOB`, `APPLICATION`.
- **ReportStatus**: `OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED`.

### Models, fields, constraints and indexes

#### User

```prisma
  id              String     @id @default(uuid()) @db.Uuid
  email           String     @unique @db.VarChar(320)
  passwordHash    String     @db.VarChar(255)
  firstName       String?    @db.VarChar(100)
  lastName        String?    @db.VarChar(100)
  role            UserRole   @default(STUDENT)
  status          UserStatus @default(PENDING_EMAIL_VERIFICATION)
  emailVerifiedAt DateTime?  @db.Timestamptz(3)
  lastLoginAt     DateTime?  @db.Timestamptz(3)
  createdAt       DateTime   @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime   @updatedAt @db.Timestamptz(3)

  accountTokens    AccountToken[]
  authSessions     AuthSession[]
  refreshTokens    RefreshToken[]
  studentProfile   StudentProfile?
  employerProfile  EmployerProfile?
  notifications    Notification[]
  outboxEvents     NotificationOutbox[]
  submittedReports Report[]             @relation("ReportReporter")
  resolvedReports  Report[]             @relation("ReportResolver")
  auditEntries     AuditLog[]

  @@index([role, status])
  @@map("users")
```

#### AccountToken

```prisma
  id        String           @id @default(uuid()) @db.Uuid
  userId    String           @db.Uuid
  type      AccountTokenType
  tokenHash String           @unique @db.VarChar(255)
  expiresAt DateTime         @db.Timestamptz(3)
  usedAt    DateTime?        @db.Timestamptz(3)
  createdAt DateTime         @default(now()) @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, type, expiresAt])
  @@map("account_tokens")
```

#### AuthSession

```prisma
  id         String    @id @default(uuid()) @db.Uuid
  userId     String    @db.Uuid
  userAgent  String?   @db.VarChar(512)
  expiresAt  DateTime  @db.Timestamptz(3)
  revokedAt  DateTime? @db.Timestamptz(3)
  createdAt  DateTime  @default(now()) @db.Timestamptz(3)
  lastSeenAt DateTime? @db.Timestamptz(3)

  user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  refreshTokens RefreshToken[]

  @@index([userId, expiresAt])
  @@map("auth_sessions")
```

#### RefreshToken

```prisma
  id        String    @id @default(uuid()) @db.Uuid
  userId    String    @db.Uuid
  sessionId String    @db.Uuid
  tokenHash String    @unique @db.VarChar(255)
  expiresAt DateTime  @db.Timestamptz(3)
  revokedAt DateTime? @db.Timestamptz(3)
  createdAt DateTime  @default(now()) @db.Timestamptz(3)

  user    User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  session AuthSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@index([userId, expiresAt])
  @@index([sessionId, expiresAt])
  @@map("refresh_tokens")
```

#### StudentProfile

```prisma
  id             String   @id @default(uuid()) @db.Uuid
  userId         String   @unique @db.Uuid
  university     String?  @db.VarChar(180)
  major          String?  @db.VarChar(180)
  graduationYear Int?     @db.SmallInt
  bio            String?  @db.VarChar(2000)
  location       String?  @db.VarChar(180)
  phone          String?  @db.VarChar(32)
  portfolioUrl   String?  @db.VarChar(2048)
  githubUrl      String?  @db.VarChar(2048)
  linkedinUrl    String?  @db.VarChar(2048)
  createdAt      DateTime @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime @updatedAt @db.Timestamptz(3)

  user               User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  skills             StudentSkill[]
  applications       Application[]
  savedJobs          SavedJob[]
  jobMatches         JobMatch[]
  careerGoals        CareerGoal[]
  assessmentAttempts AssessmentAttempt[]
  roadmaps           SkillRoadmap[]

  @@index([university, major])
  @@map("student_profiles")
```

#### Skill

```prisma
  id          String   @id @default(uuid()) @db.Uuid
  categoryId  String?  @db.Uuid
  name        String   @unique @db.VarChar(120)
  description String?  @db.VarChar(1000)
  createdAt   DateTime @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime @updatedAt @db.Timestamptz(3)

  studentProfiles StudentSkill[]
  jobSkills       JobSkill[]
  category        CareerCategory? @relation(fields: [categoryId], references: [id], onDelete: SetNull)

  @@index([categoryId])
  @@map("skills")
```

#### StudentSkill

```prisma
  studentProfileId String           @db.Uuid
  skillId          String           @db.Uuid
  proficiency      SkillProficiency @default(BEGINNER)
  yearsExperience  Decimal?         @db.Decimal(4, 1)
  createdAt        DateTime         @default(now()) @db.Timestamptz(3)
  updatedAt        DateTime         @updatedAt @db.Timestamptz(3)

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  skill          Skill          @relation(fields: [skillId], references: [id], onDelete: Restrict)

  @@id([studentProfileId, skillId])
  @@index([skillId])
  @@map("student_skills")
```

#### Company

```prisma
  id                 String                    @id @default(uuid()) @db.Uuid
  slug               String                    @unique @db.VarChar(160)
  displayName        String                    @db.VarChar(180)
  legalName          String?                   @db.VarChar(240)
  websiteUrl         String?                   @db.VarChar(2048)
  industry           String?                   @db.VarChar(160)
  description        String?                   @db.VarChar(5000)
  headquarters       String?                   @db.VarChar(180)
  size               CompanySize?
  verificationStatus CompanyVerificationStatus @default(UNVERIFIED)
  createdAt          DateTime                  @default(now()) @db.Timestamptz(3)
  updatedAt          DateTime                  @updatedAt @db.Timestamptz(3)

  employers EmployerProfile[]
  jobs      Job[]

  @@index([industry, verificationStatus])
  @@map("companies")
```

#### EmployerProfile

```prisma
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @unique @db.Uuid
  companyId  String?  @db.Uuid
  jobTitle   String?  @db.VarChar(160)
  department String?  @db.VarChar(160)
  phone      String?  @db.VarChar(32)
  createdAt  DateTime @default(now()) @db.Timestamptz(3)
  updatedAt  DateTime @updatedAt @db.Timestamptz(3)

  user    User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  company Company? @relation(fields: [companyId], references: [id], onDelete: SetNull)
  jobs    Job[]

  @@index([companyId])
  @@map("employer_profiles")
```

#### Job

```prisma
  id                  String         @id @default(uuid()) @db.Uuid
  companyId           String         @db.Uuid
  createdByEmployerId String         @db.Uuid
  categoryId          String?        @db.Uuid
  title               String         @db.VarChar(180)
  description         String         @db.Text
  responsibilities    String?        @db.Text
  qualifications      String?        @db.Text
  location            String?        @db.VarChar(180)
  employmentType      EmploymentType
  workMode            WorkMode       @default(ONSITE)
  salaryMin           Decimal?       @db.Decimal(14, 2)
  salaryMax           Decimal?       @db.Decimal(14, 2)
  salaryCurrency      String         @default("VND") @db.Char(3)
  status              JobStatus      @default(DRAFT)
  publishedAt         DateTime?      @db.Timestamptz(3)
  expiresAt           DateTime?      @db.Timestamptz(3)
  createdAt           DateTime       @default(now()) @db.Timestamptz(3)
  updatedAt           DateTime       @updatedAt @db.Timestamptz(3)

  company        Company         @relation(fields: [companyId], references: [id], onDelete: Restrict)
  createdBy      EmployerProfile @relation(fields: [createdByEmployerId], references: [id], onDelete: Restrict)
  requiredSkills JobSkill[]
  applications   Application[]
  savedBy        SavedJob[]
  matches        JobMatch[]
  category       CareerCategory? @relation(fields: [categoryId], references: [id], onDelete: SetNull)

  @@index([status, publishedAt])
  @@index([companyId, status])
  @@index([createdByEmployerId])
  @@index([categoryId, status])
  @@map("jobs")
```

#### JobSkill

```prisma
  jobId      String   @db.Uuid
  skillId    String   @db.Uuid
  isRequired Boolean  @default(true)
  importance Int      @default(1) @db.SmallInt
  createdAt  DateTime @default(now()) @db.Timestamptz(3)

  job   Job   @relation(fields: [jobId], references: [id], onDelete: Cascade)
  skill Skill @relation(fields: [skillId], references: [id], onDelete: Restrict)

  @@id([jobId, skillId])
  @@index([skillId])
  @@map("job_skills")
```

#### SavedJob

```prisma
  studentProfileId String   @db.Uuid
  jobId            String   @db.Uuid
  createdAt        DateTime @default(now()) @db.Timestamptz(3)

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  job            Job            @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@id([studentProfileId, jobId])
  @@index([jobId])
  @@map("saved_jobs")
```

#### Application

```prisma
  id               String            @id @default(uuid()) @db.Uuid
  jobId            String            @db.Uuid
  studentProfileId String            @db.Uuid
  status           ApplicationStatus @default(SUBMITTED)
  coverLetter      String?           @db.Text
  submittedAt      DateTime          @default(now()) @db.Timestamptz(3)
  createdAt        DateTime          @default(now()) @db.Timestamptz(3)
  updatedAt        DateTime          @updatedAt @db.Timestamptz(3)

  job            Job                        @relation(fields: [jobId], references: [id], onDelete: Restrict)
  studentProfile StudentProfile             @relation(fields: [studentProfileId], references: [id], onDelete: Restrict)
  statusHistory  ApplicationStatusHistory[]

  @@unique([jobId, studentProfileId])
  @@index([studentProfileId, status, submittedAt])
  @@index([jobId, status])
  @@map("applications")
```

#### ApplicationStatusHistory

```prisma
  id            String            @id @default(uuid()) @db.Uuid
  applicationId String            @db.Uuid
  status        ApplicationStatus
  note          String?           @db.VarChar(1000)
  createdAt     DateTime          @default(now()) @db.Timestamptz(3)

  application Application @relation(fields: [applicationId], references: [id], onDelete: Cascade)

  @@index([applicationId, createdAt])
  @@map("application_status_history")
```

#### CareerCategory

```prisma
  id          String   @id @default(uuid()) @db.Uuid
  parentId    String?  @db.Uuid
  name        String   @db.VarChar(160)
  slug        String   @unique @db.VarChar(180)
  description String?  @db.VarChar(2000)
  createdAt   DateTime @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime @updatedAt @db.Timestamptz(3)

  parent   CareerCategory?  @relation("CareerCategoryTree", fields: [parentId], references: [id], onDelete: SetNull)
  children CareerCategory[] @relation("CareerCategoryTree")
  skills   Skill[]
  jobs     Job[]
  goals    CareerGoal[]

  @@index([parentId])
  @@map("career_categories")
```

#### JobMatch

```prisma
  id               String   @id @default(uuid()) @db.Uuid
  studentProfileId String   @db.Uuid
  jobId            String   @db.Uuid
  score            Decimal  @db.Decimal(5, 2)
  factors          Json?
  explanation      String?  @db.Text
  modelVersion     String?  @db.VarChar(80)
  calculatedAt     DateTime @default(now()) @db.Timestamptz(3)

  studentProfile StudentProfile @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  job            Job            @relation(fields: [jobId], references: [id], onDelete: Cascade)

  @@unique([studentProfileId, jobId])
  @@index([studentProfileId, score])
  @@index([jobId, score])
  @@map("job_matches")
```

#### CareerGoal

```prisma
  id               String           @id @default(uuid()) @db.Uuid
  studentProfileId String           @db.Uuid
  categoryId       String?          @db.Uuid
  title            String           @db.VarChar(180)
  description      String?          @db.VarChar(2000)
  targetDate       DateTime?        @db.Date
  status           CareerGoalStatus @default(ACTIVE)
  createdAt        DateTime         @default(now()) @db.Timestamptz(3)
  updatedAt        DateTime         @updatedAt @db.Timestamptz(3)

  studentProfile StudentProfile  @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  category       CareerCategory? @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  roadmaps       SkillRoadmap[]

  @@index([studentProfileId, status])
  @@index([categoryId])
  @@map("career_goals")
```

#### Assessment

```prisma
  id          String   @id @default(uuid()) @db.Uuid
  slug        String   @unique @db.VarChar(180)
  title       String   @db.VarChar(200)
  description String?  @db.VarChar(2000)
  isPublished Boolean  @default(false)
  createdAt   DateTime @default(now()) @db.Timestamptz(3)
  updatedAt   DateTime @updatedAt @db.Timestamptz(3)

  questions AssessmentQuestion[]
  attempts  AssessmentAttempt[]

  @@map("assessments")
```

#### AssessmentQuestion

```prisma
  id           String   @id @default(uuid()) @db.Uuid
  assessmentId String   @db.Uuid
  position     Int      @db.SmallInt
  prompt       String   @db.Text
  skillKey     String?  @db.VarChar(120)
  createdAt    DateTime @default(now()) @db.Timestamptz(3)

  assessment Assessment           @relation(fields: [assessmentId], references: [id], onDelete: Cascade)
  options    AssessmentOption[]
  responses  AssessmentResponse[]

  @@unique([assessmentId, position])
  @@index([skillKey])
  @@map("assessment_questions")
```

#### AssessmentOption

```prisma
  id         String @id @default(uuid()) @db.Uuid
  questionId String @db.Uuid
  position   Int    @db.SmallInt
  label      String @db.VarChar(1000)
  score      Int    @default(0) @db.SmallInt

  question  AssessmentQuestion   @relation(fields: [questionId], references: [id], onDelete: Cascade)
  responses AssessmentResponse[]

  @@unique([questionId, position])
  @@map("assessment_options")
```

#### AssessmentAttempt

```prisma
  id               String                  @id @default(uuid()) @db.Uuid
  studentProfileId String                  @db.Uuid
  assessmentId     String                  @db.Uuid
  status           AssessmentAttemptStatus @default(IN_PROGRESS)
  score            Decimal?                @db.Decimal(8, 2)
  startedAt        DateTime                @default(now()) @db.Timestamptz(3)
  completedAt      DateTime?               @db.Timestamptz(3)

  studentProfile StudentProfile       @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  assessment     Assessment           @relation(fields: [assessmentId], references: [id], onDelete: Restrict)
  responses      AssessmentResponse[]

  @@index([studentProfileId, status, startedAt])
  @@index([assessmentId, status])
  @@map("assessment_attempts")
```

#### AssessmentResponse

```prisma
  attemptId        String   @db.Uuid
  questionId       String   @db.Uuid
  selectedOptionId String?  @db.Uuid
  freeTextAnswer   String?  @db.Text
  answeredAt       DateTime @default(now()) @db.Timestamptz(3)

  attempt        AssessmentAttempt  @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  question       AssessmentQuestion @relation(fields: [questionId], references: [id], onDelete: Restrict)
  selectedOption AssessmentOption?  @relation(fields: [selectedOptionId], references: [id], onDelete: SetNull)

  @@id([attemptId, questionId])
  @@index([selectedOptionId])
  @@map("assessment_responses")
```

#### SkillRoadmap

```prisma
  id               String        @id @default(uuid()) @db.Uuid
  studentProfileId String        @db.Uuid
  careerGoalId     String?       @db.Uuid
  title            String        @db.VarChar(200)
  status           RoadmapStatus @default(ACTIVE)
  createdAt        DateTime      @default(now()) @db.Timestamptz(3)
  updatedAt        DateTime      @updatedAt @db.Timestamptz(3)

  studentProfile StudentProfile     @relation(fields: [studentProfileId], references: [id], onDelete: Cascade)
  careerGoal     CareerGoal?        @relation(fields: [careerGoalId], references: [id], onDelete: SetNull)
  milestones     RoadmapMilestone[]

  @@index([studentProfileId, status])
  @@index([careerGoalId])
  @@map("skill_roadmaps")
```

#### RoadmapMilestone

```prisma
  id          String          @id @default(uuid()) @db.Uuid
  roadmapId   String          @db.Uuid
  position    Int             @db.SmallInt
  title       String          @db.VarChar(200)
  description String?         @db.VarChar(2000)
  status      MilestoneStatus @default(NOT_STARTED)
  targetDate  DateTime?       @db.Date
  completedAt DateTime?       @db.Timestamptz(3)

  roadmap SkillRoadmap  @relation(fields: [roadmapId], references: [id], onDelete: Cascade)
  tasks   RoadmapTask[]

  @@unique([roadmapId, position])
  @@map("roadmap_milestones")
```

#### RoadmapTask

```prisma
  id          String          @id @default(uuid()) @db.Uuid
  milestoneId String          @db.Uuid
  title       String          @db.VarChar(200)
  description String?         @db.VarChar(2000)
  position    Int             @db.SmallInt
  status      MilestoneStatus @default(NOT_STARTED)
  completedAt DateTime?       @db.Timestamptz(3)

  milestone RoadmapMilestone @relation(fields: [milestoneId], references: [id], onDelete: Cascade)

  @@unique([milestoneId, position])
  @@map("roadmap_tasks")
```

#### LearningResource

```prisma
  id              String               @id @default(uuid()) @db.Uuid
  title           String               @db.VarChar(240)
  description     String?              @db.VarChar(2000)
  url             String               @db.VarChar(2048)
  type            LearningResourceType @default(OTHER)
  durationMinutes Int?                 @db.SmallInt
  createdAt       DateTime             @default(now()) @db.Timestamptz(3)

  @@index([type])
  @@map("learning_resources")
```

#### Notification

```prisma
  id        String           @id @default(uuid()) @db.Uuid
  userId    String           @db.Uuid
  type      NotificationType
  title     String           @db.VarChar(200)
  body      String           @db.VarChar(2000)
  data      Json?
  readAt    DateTime?        @db.Timestamptz(3)
  createdAt DateTime         @default(now()) @db.Timestamptz(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, readAt, createdAt])
  @@map("notifications")
```

#### NotificationOutbox

```prisma
  id           String          @id @default(uuid()) @db.Uuid
  userId       String?         @db.Uuid
  channel      DeliveryChannel
  status       OutboxStatus    @default(PENDING)
  templateKey  String          @db.VarChar(160)
  payload      Json
  attemptCount Int             @default(0) @db.SmallInt
  availableAt  DateTime        @default(now()) @db.Timestamptz(3)
  sentAt       DateTime?       @db.Timestamptz(3)
  lastError    String?         @db.VarChar(1000)
  createdAt    DateTime        @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime        @updatedAt @db.Timestamptz(3)

  user User? @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([status, availableAt])
  @@index([userId, createdAt])
  @@map("notification_outbox")
```

#### Report

```prisma
  id             String           @id @default(uuid()) @db.Uuid
  reporterUserId String           @db.Uuid
  resolverUserId String?          @db.Uuid
  targetType     ReportTargetType
  targetId       String           @db.Uuid
  reason         String           @db.VarChar(1000)
  status         ReportStatus     @default(OPEN)
  resolutionNote String?          @db.VarChar(2000)
  createdAt      DateTime         @default(now()) @db.Timestamptz(3)
  resolvedAt     DateTime?        @db.Timestamptz(3)
  updatedAt      DateTime         @updatedAt @db.Timestamptz(3)

  reporter User  @relation("ReportReporter", fields: [reporterUserId], references: [id], onDelete: Restrict)
  resolver User? @relation("ReportResolver", fields: [resolverUserId], references: [id], onDelete: SetNull)

  @@index([status, createdAt])
  @@index([targetType, targetId])
  @@index([reporterUserId, createdAt])
  @@map("reports")
```

#### AuditLog

```prisma
  id          String   @id @default(uuid()) @db.Uuid
  actorUserId String?  @db.Uuid
  action      String   @db.VarChar(160)
  entityType  String   @db.VarChar(120)
  entityId    String?  @db.VarChar(180)
  requestId   String?  @db.VarChar(120)
  metadata    Json?
  createdAt   DateTime @default(now()) @db.Timestamptz(3)

  actor User? @relation(fields: [actorUserId], references: [id], onDelete: SetNull)

  @@index([actorUserId, createdAt])
  @@index([entityType, entityId, createdAt])
  @@index([action, createdAt])
  @@map("audit_logs")
```

### CV storage relationship

```mermaid
erDiagram
  StudentProfile ||--o{ Cv : owns
  Cv o|--o{ Application : referenced_by
```

`cvs` stores metadata and a random private storage key. Applications can
reference a CV; the foreign key restricts deletion while referenced. A partial
unique index limits each student to one default CV. File bytes live outside
PostgreSQL and are accessed through the authenticated API.

Company profiles store optional logo, contact details and a unique business
number. These nullable additions preserve existing company records. Editing
verified company identity fields triggers re-verification in the API.
# Application status audit

`ApplicationStatusHistory` belongs to an application and optionally references the user who caused the change. `previousStatus` and `actorUserId` are nullable for history predating the migration; no historical actor is inferred. `status` is the new state. The actor foreign key uses `ON DELETE SET NULL` and application history uses `ON DELETE CASCADE`.

`Assessment` has a question-set version; `AssessmentOption.dimensionScores` maps existing career category UUIDs to configured weights. An `AssessmentAttempt` stores its question snapshot, version, algorithm version and result JSON so scoring remains explainable after catalog changes. These fields are nullable for attempts created before versioning; old answers and results are not rewritten.

`StudentProfile.matchesRecalculatedAt` records the last successful manual matching recalculation for rate limiting. `JobMatch` retains the existing unique student–job relationship and stores a score and factors as a historical snapshot. Current API results are recomputed from current source data rather than returned from the stored snapshot.

# CareerMatch AI backend

NestJS REST API workspace for the CareerMatch AI Flutter application. The local PostgreSQL service uses a project-specific Compose project, container, network, and volume; it does not attach to other project containers.

## Requirements

- Node.js 24 LTS/current (NestJS 12 requires Node.js 20.19+ or 22.12+; the project was initialized using Node.js 24.22.3).
- npm 11 or compatible.
- Docker Desktop with Compose v2.

## Local PostgreSQL

Copy `.env.example` to `.env` and replace `POSTGRES_PASSWORD` with a strong local secret. The actual `.env` is ignored by Git. The database publishes only on `127.0.0.1:5433`.

```powershell
docker compose -p careermatch_flutter up -d postgres
docker compose -p careermatch_flutter ps
```

The named volume `careermatch_flutter_pgdata` persists the data. Do not remove it to reset the database.

E2E tests use the separate `careermatch_flutter_test` database on the same local
PostgreSQL service. Create it once and apply the Prisma migrations to it before
running `npm run test:e2e`. The test runner derives its connection from the local
development URL or uses `TEST_DATABASE_URL`, and rejects other database names or
hosts. Tests create uniquely named test records; they never delete demo data.

## Development seed

Apply migrations with `npx prisma migrate deploy`, then set a strong local-only
password and explicitly allow the seed in your PowerShell session:

```powershell
$env:NODE_ENV = 'development'
$env:ALLOW_DEMO_SEED = 'true'
$env:DEMO_SEED_PASSWORD = Read-Host 'Demo password (14+ characters)'
npm run db:seed
```

The script accepts only the local `careermatch_flutter` database on port 5433.
It creates fictional accounts under the reserved `example.invalid` domain:
`demo-admin-0@example.invalid`, `demo-employer-1@example.invalid` through
`demo-employer-5@example.invalid`, and `demo-student-6@example.invalid` through
`demo-student-15@example.invalid`. These addresses cannot receive email.
The password is hashed with scrypt and is never printed or committed. Never use a
real password. Existing records are preserved when the seed is run again.
The seed idempotency E2E test uses a separately enabled test mode restricted to
`127.0.0.1:5433/careermatch_flutter_test`; that mode forbids password resets.
It never targets the development database.

To explicitly replace passwords of these demo accounts, set
`$env:RESET_DEMO_PASSWORD = 'true'` before running the seed and remove that
environment variable afterwards. This affects the demo account IDs only. Clear
the password variable from the shell after use. Registration and login APIs are
not yet implied by the presence of seeded accounts.

## Local commands

From this directory:

```powershell
npm install
npm run start:dev
npm run build
npm test
npm run test:e2e
npm run lint
```

The API defaults to port `3001`. The Swagger UI is available at
`/api/v1/docs`; `/api/v1/health/database` checks PostgreSQL connectivity.
Set `JWT_SECRET` to a unique random value of at least 32 characters in the
ignored `.env` before starting the API. Registration creates an unverified
account; login requires an active account with a verified email. Registration
attempts to send a verification email using the configured SMTP service.

`POST /api/v1/auth/login` returns a 15-minute access token and an opaque refresh
token. `POST /api/v1/auth/refresh` accepts `{ "refreshToken": "..." }` and
rotates the refresh token; reuse revokes the whole session. Refresh tokens are
stored only as SHA-256 digests and expire no later than the 30-day session.
`POST /api/v1/auth/logout` requires the access token and revokes its session.
Protected routes check the session in PostgreSQL on every request, so logout or
reuse immediately invalidates that session's access tokens as well. Other
sessions remain active. Clients must serialize refresh calls: parallel use of
the same token triggers the reuse policy. Tokens issued before session-bound
access tokens were introduced are no longer accepted. Never log tokens.

# Email verification and password recovery

Configure `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`, `APP_VERIFY_URL` and
`APP_RESET_URL` in the local environment. Optional `SMTP_USER` and `SMTP_PASS`
must be supplied together. Use an independent test SMTP server on an unused
port for development and synthetic addresses only. Production links require
HTTPS and SMTP requires TLS. Do not log links or tokens.

Registration creates a pending account and sends a verification link. If SMTP
fails, registration returns 503; the pending account remains and verification
may be retried using `POST /api/v1/auth/resend-verification`. Verification
links expire after 24 hours. `POST /api/v1/auth/forgot-password` issues a
15-minute reset link for eligible accounts; `POST /api/v1/auth/reset-password`
consumes it and revokes existing sessions. Resend and recovery requests return
the same generic response regardless of account existence or delivery; retry
if a message does not arrive. Rate limiting is process-local; multi-instance
deployments require a shared rate limiter. Emails are not
sent until SMTP is configured. Flutter integration is not included here.

## Authorization

| Resource | Student | Employer | Admin |
| --- | --- | --- | --- |
| Own authenticated account | Allow | Allow | Allow |
| Own student profile | Allow | Deny | Deny |
| Own employer profile | Deny | Allow | Deny |
| Another user's private profile | Deny | Deny | Deny unless an explicit administrative policy is implemented |

Student and employer profile endpoints use the authenticated user's ID. Business endpoints can
use `RequireRoles` to enforce session authentication before role checks and
`requireOwner` with an owner ID loaded from PostgreSQL. These helpers never
accept a role or ownership claim from request data. Missing or invalid sessions
return 401; authenticated users with insufficient permissions receive 403.

Student profile completion counts 12 equally weighted fields: first and last
name, university, major, graduation year, study year, GPA, avatar URL, bio,
location, phone and experience. A nonempty value counts as complete; GPA is
on the 0–4 scale. Career goals remain separate records; experience here is a
short summary, not a structured employment history.

Employer profile completion counts nine equally weighted fields: first name,
last name, job title, department, phone, avatar, contact email, bio and linked
company. Company verification status is read from the company record; an
employer cannot set it through their profile.

Employers may create one company for their own account. Only linked employer
accounts can edit it. Public company details are available only when verified
and omit business identifiers and private contact details. Changing a verified
company's display name, legal name, business number or website resets it to
UNVERIFIED; renewed verification is an administrative process.

Employer jobs start as DRAFT. Employers of verified companies may submit
DRAFT or REJECTED jobs to PENDING_REVIEW. PUBLISHED or PAUSED jobs may be
closed; reopening returns them to PENDING_REVIEW. Only unused drafts may be
deleted, and edits are limited to DRAFT and REJECTED jobs. Approval belongs
to the admin moderation API; employers cannot publish jobs themselves.

Skills and career categories use PostgreSQL catalogs. Student skills are
personal links, so deleting one never deletes the catalog item. Career
interests are a many-to-many selection distinct from career goals; replacing
them validates every category before a transaction replaces the links.

## CV storage

Student CV endpoints store metadata in PostgreSQL and bytes in a private local
directory configured with `CV_STORAGE_DIR` (default `./uploads/cvs`). Do not
serve this directory directly. Download requires an authenticated student and
ownership of the CV. PDF and DOCX uploads are limited to 10 MiB. DOCX ZIP
entries are inspected without extraction and are limited by count, expanded
size and compression ratio. PDFs are parsed in a resource-limited worker with
a 10-second timeout and a maximum of 100 pages; encrypted PDFs requiring a
password are rejected. A database constraint prevents multiple defaults;
changes lock the student profile to serialize concurrent updates. CVs used by
an application cannot be deleted. The storage directory needs restricted OS
permissions, backups and monitoring; a failed filesystem cleanup may leave an
orphan that an operator must investigate. No malware scan or AI analysis is
performed. Flutter currently accepts DOC and uses a 5 MiB limit; DOC is not
accepted by this API and the client must be integrated separately.

## Public job search

Saved jobs are private to a student. Save and remove are idempotent. Jobs
which become unavailable remain in the unfiltered saved list as an ID and
timestamp with `available: false` and no job details. Keyword search considers
only currently visible jobs so it does not reveal hidden job content.

`GET /api/v1/jobs/:id`, `/skills` and `/related` apply the same public
visibility rules as search. Related jobs share a category or skill, are capped
at ten, and exclude the current job. The schema does not yet store job benefits
or required skill proficiency, so these fields are not returned.

`GET /api/v1/jobs` returns published, unexpired jobs from verified companies
whose employer account is active and email-verified. Filters are combined with
AND. Multiple skill IDs must all be present. Salary filtering requires a known
range overlapping the requested range; jobs missing a relevant bound are not
included by that filter. Sort fields are whitelisted and ties use job ID.
Experience-level filtering and AI matching are not implemented in this API.

## Security testing

Run `npm test -- --runInBand` and `npm run test:e2e -- --runInBand`.
The E2E runner targets only the isolated `careermatch_flutter_test` database;
it checks its host, port and database name before starting. The authentication
tests use synthetic addresses and an in-memory mail double, not real mail.
The E2E runner uses a 30-second Jest timeout for integration tests that exercise
PostgreSQL and file storage; unit-test timeout is unchanged. This is a finite
timeout, not a substitute for investigating slow queries or open handles.

The runtime OpenAPI inventory is documented in
[`docs/backend/openapi-inventory.md`](../docs/backend/openapi-inventory.md).
Its `--check` mode treats required metadata and invalid local references as
blocking. Missing explicit examples are advisory and reported separately;
schema presence is not proof that all response contracts were exercised.
See the [Flutter integration guide](../docs/backend/flutter-api-integration.md)
for current contract-test scope and known limitations.
# Student application workflow

Authenticated students can create and list applications at `students/me/applications`, read `/:id` and `/:id/history`, and withdraw with `POST /:id/withdraw`. Submission requires a currently public, unexpired job and an uploaded CV owned by the student; when `cvId` is omitted the default CV is used. One application per student and job is permitted, including after withdrawal. Submission and its initial history entry are atomic. Students may withdraw from `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, or `INTERVIEWING`; terminal statuses cannot be withdrawn. Employer notes are never returned in student history.

An application refers to the original CV: deletion is blocked while referenced, and its file content cannot be replaced through the current CV API. Renaming the CV changes its displayed name on existing applications; this is not a snapshot. Employer status transitions are not implemented by these student endpoints.

## Employer candidate workflow

Only the employer who created a job may list its applications, inspect a candidate, download the CV linked to the application, or change its status. Routes start at `employers/me/applications`; a job-scoped list is available at `employers/me/jobs/:jobId/applications`. Internal history notes are visible only to the owning employer. CV metadata and file access are withheld when the linked CV has a different student owner.

Allowed employer transitions are `SUBMITTED → UNDER_REVIEW/REJECTED`, `UNDER_REVIEW → SHORTLISTED/REJECTED`, `SHORTLISTED → INTERVIEWING/REJECTED`, `INTERVIEWING → OFFERED/REJECTED`, and `OFFERED → HIRED/REJECTED`. Rejection requires an internal reason. Terminal states cannot transition; an identical retry is a no-op. Only the student may withdraw. Each actual transition locks the application and atomically records the prior state, new state and actor. Existing history has null audit fields where that information was never recorded.

## Recruitment integration verification

`test/recruitment-workflow.e2e-spec.ts` runs against the dedicated `careermatch_flutter_test` database with actual CV files in a newly created temporary directory. It cleans up only IDs and files created by that test. It exercises company verification and job approval through the admin APIs, then checks public search, application, employer review, student notification and dashboard counts. It also checks profiles, skills, saved jobs, access controls, session revocation, rollback and concurrent requests. Fixture accounts are created directly in the isolated database as already verified users; this workflow does not test real email delivery.

An intermittent `pg` 8.23.1 deprecation warning remains in E2E tests. With `NODE_OPTIONS=--trace-deprecation`, the captured stack goes through `pg/lib/client.js:780`, `@prisma/adapter-pg` 7.10.1 `PgTransaction.performIO` and Prisma's query interpreter; this does not by itself identify the originating application query or prove a dependency defect. `PrismaService` connects and disconnects with the Nest module lifecycle. Some existing list endpoints use Prisma batch transactions, while the new list and state transitions await their operations sequentially. Investigate upstream adapter/runtime behavior and compatible updates before pg 9; warnings remain enabled and no dependency versions were changed.

## Career assessment and goals

Published assessments are listed at `GET /career/assessments` and retrieved at `GET /career/assessments/:id`. Authenticated students start, resume, save answers, submit, read results and view history under `students/me/career-assessments`; they manage their own goals under `students/me/career-goals`. Answers reference question and option IDs, never a client-supplied score. A submission requires one valid answer for every question. Saving and submission lock the attempt, and a completed attempt cannot be changed or submitted again.

At start, the server snapshots the question text, options, scoring values, category names and assessment version. The persisted result records the algorithm version so later changes to catalog data do not change past results. Earlier attempts created before snapshots existed remain unchanged but cannot be scored retroactively. `category-normalized-v1` sums the selected option values for each configured category and normalizes using the sum of per-question minima and maxima: `100 × (selected − minimum) / (maximum − minimum)`. Categories without a varying range are omitted. Equal top scores remain tied; zero scores are not presented as recommendations. The optional overall score uses the same normalization over each option's scalar score. The result is an exploratory summary, not a validated psychological assessment, certification, AI prediction or hiring decision.

The development seed adds a separately identified, original four-question interest questionnaire mapped to the existing demo career categories. Its stable identifiers and empty upsert updates preserve existing records and user results. The existing Flutter technical self-check is a different demonstration and is not represented as a career-interest assessment. Running the development seed still requires its existing explicit safety flags and password.

## Job matching

Authenticated students can read fresh weighted suggestions at `GET /students/me/job-matches`, read one visible job's explanation at `GET /students/me/job-matches/:jobId`, and store a bounded calculation with `POST /students/me/job-matches/recalculate`. See [matching algorithm](../docs/backend/matching.md) for normalization, coverage, limitations and the test-backed numerical example. The algorithm is a heuristic and does not call an AI service.

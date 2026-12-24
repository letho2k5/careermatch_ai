# Shared Web backend: mobile integration audit

Audit of the Web source at `apps/api/src` and the Expo source at baseline `b61927e`. Web source was read only; no authenticated or write requests were made. The deployed service version has not been verified.

## Transport and authentication

- NestJS defaults to port 3000 and prefix `/api/v1`; Swagger is mounted at `/docs`. `GET /api/v1/health` is a liveness probe, not a database readiness check. On this machine it returned HTTP 000 during the audit; no TCP listener was found on port 3000. A successful connection from an iPhone has not been verified.
- Native login uses `POST /auth/mobile/login` with `{ email, password }`, returning `user`, `accessToken`, `refreshToken`, `refreshExpiresAt`, `tokenType` and `expiresIn`. Password length is 12–128. Login requires an active, verified account.
- Native refresh uses `POST /auth/mobile/refresh` with `{ refreshToken }` and rotates the refresh token. Native logout uses `POST /auth/mobile/logout` with an optional refresh token. Protected calls use `Authorization: Bearer <accessToken>`; `GET /auth/me` checks live account and session state. Mobile token storage and concurrent refresh handling remain to be implemented and verified.
- Registration uses `POST /auth/register` with `fullName`, `email`, `password`, and role `STUDENT` or `EMPLOYER`. It creates a pending-verification account; it does not log in the user. Recovery and verification endpoints are under `/auth`.
- Browser login uses an HttpOnly refresh cookie and origin checks; it must not be assumed to have the same transport contract as native login.

## Feature parity matrix

Paths below are relative to `/api/v1`. Listing an endpoint establishes only that it exists in source; it does not establish deployment, working credentials, or completed integration in Expo.

| Feature | Web source contract | Expo baseline | Outstanding integration |
| --- | --- | --- | --- |
| Authentication | `auth/mobile/login`, `auth/mobile/refresh`, `auth/mobile/logout`, `auth/me`, `auth/register` | Demo authentication screens | Native secure storage, actual session and role routing, validation and recovery. |
| Student profile | `GET/POST/PATCH students/me/profile`, `PUT students/me/skills`, profile media | Session-only fields | Map profile, education and experience; updates require `expectedVersion`; skills require UUIDs and version. Interests need separate contract verification. |
| Jobs and companies | `GET jobs`, `GET jobs/:id`, `GET companies/:id`, `GET/POST/DELETE saved-jobs` | Local sample jobs | Pagination, search, work mode, location and skill-ID filters; map responses and saved state. |
| CV | `GET/POST students/me/cvs`, download/delete, `students/me/cvs/:cvId/analyses` | Local file selection | Multipart field `file`, PDF/DOCX up to 10 MiB in Web; map ownership and analysis/consent flows. Expo's current demo limits differ. |
| Applications and interviews | `POST jobs/:jobId/apply`, `GET applications/my`, `GET applications/:id`, `GET applications/:applicationId/interviews` | Session-only application records | Map CV IDs, lifecycle and interview statuses. Write operations require explicit user actions and must not be exercised against shared data as tests. |
| Recommendations and matching | `GET students/me/recommendations`, `POST students/me/jobs/compare`, AI advice endpoints | Demonstration comparison | Map real response and consent; do not replace Web algorithms. Further contract review needed for skill-gap and roadmap availability. |
| Notifications | `GET notifications`, `GET notifications/unread-count`, read/delete routes | Demo controls | Authenticated list, pagination and explicit read actions. |
| Employer | `companies/my`, employer `jobs/my`, application review and interview routes | Demo employer flows | Map role, company ownership, job lifecycle and applicant permissions. |
| Admin | `admin/dashboard/metrics`, `admin/dashboard/summary`, `admin/users`, `admin/companies`, `admin/jobs`, `admin/reports`, `admin/audit-logs` | Demo admin state | Map role-restricted responses and explicit moderation actions. |
| Catalog and startup | `skills`, `categories`, `startups/*` | Partial or no equivalent | Inspect response schemas and determine minimal UI integration. |

## Safety and open questions

- No Web source, database, Docker service or configuration was changed. Shared database writes, migrations and seed commands were not run.
- API bind address, firewall, LAN transport, deployed source revision, TLS and Expo Go access remain unverified. Do not send credentials over an untrusted network or embed secrets in Expo configuration.
- Neither a runtime screenshot comparison nor real-account authentication was performed. The baseline UI is unchanged by this document.

## Expo client configuration

The client reads `EXPO_PUBLIC_API_URL`, ending in `/api/v1`. HTTPS is required in production. In development only, `EXPO_PUBLIC_ALLOW_INSECURE_HTTP=true` permits an HTTP URL with a private IPv4 address (10/8, 172.16/12 or 192.168/16). HTTP does not protect credentials or tokens; use only test accounts on a trusted network. Configure these values locally and restart Metro to load them. Expo public variables are bundled into the app: never put tokens, passwords or other secrets there. Client transport tests use mocks and do not verify phone connectivity.

## Career API revalidation against the shared Web source

Read-only source check on 2026-12-24 at shared Web checkout `41d5ec17a4f57c29916c348eaf80c9ab1213c417`. No Web files, database, containers, or services were changed or called for this check. Deployment parity with this source revision is not established.

`apps/api/src/students/students.controller.ts` is guarded for the `STUDENT` role and currently exposes profile GET/POST/PATCH, skill replacement, ranked job recommendations, per-job AI advice, job comparison, and comparison AI advice. The Expo recommendations adapter already calls the ranked recommendations endpoint. AI advice is not invoked automatically; the Web controller accepts explicit external-processing consent and the configured provider may be `mock`.

Source search found no shared-Web controller/module routes for student career goals, goal-based skill-gap summaries, student roadmaps or roadmap task progress, learning-resource catalog/details, career assessments/results, or interview-practice feedback. The Web `interviews` module is for recruitment interviews and is not evidence of a student coaching/feedback API. Therefore the corresponding Career screens remain local/demo UI and must not be presented as persisted or AI-backed. The `docs/backend/openapi-inventory.md` in this App repository describes a different backend checkout and is not evidence that these routes exist in the shared Web source.

### API contracts needed before those Career screens can be integrated

- Career goals: authenticated student list/create/update/delete, including target role/category and an owned active-goal identifier.
- Skill gap: an authenticated response for a selected goal or published job, based on the current profile and skill catalog, with matched/required/missing skills, calculation provenance, and unavailable states.
- Roadmaps: create/list/detail/regenerate plus owned task status and progress operations, with concurrency and duplicate-generation behavior defined.
- Learning resources: catalog/detail queries and explicit links to skills or goals; no local course list should be described as Web content.
- Assessments: available assessment metadata, attempt/answer submission, server-calculated result, and the student’s own history.
- Interview practice: prompt and feedback operations with consent, provider provenance, and retention rules. Recruitment interview scheduling does not satisfy this contract.

These are proposed contract needs, not an implementation plan for the Web. No Backend change is authorized by this audit.

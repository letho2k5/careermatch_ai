# Flutter API integration guide

This describes the existing backend contract. The Flutter screens are not yet
connected merely because these endpoints exist. The generated
[route inventory](openapi-inventory.md) records all 125 operations in the
runtime OpenAPI document. Inspect the relevant DTO and controller before
relying on an operation whose response has not been exercised in contract tests.

## Connection and OpenAPI

The default local API base is `http://127.0.0.1:3001/api/v1`. Android emulator
clients running on the host can use `http://10.0.2.2:3001/api/v1`. A physical
device needs a reachable host address or an explicitly configured USB reverse
forward; its `localhost` is the phone itself. Configure the address outside
source code and use HTTPS in production. PostgreSQL is accessed by the backend,
not by Flutter. `CORS_ORIGINS` controls browser origins; native mobile networking
is not governed by browser CORS.

Swagger UI is at `/api/v1/docs`, and its generated JSON is served at
`/api/v1/docs-json` by the current Nest Swagger setup. Bearer authentication is
declared for protected operations. Swagger is currently enabled unconditionally,
including production; restrict access at deployment until an explicit production
policy is implemented. Success schemas are present in the generated document;
presence checks alone do not establish that every schema matches runtime.
Some query fields still lack detailed descriptions. Validate the relevant
contract before generating production client models.

## Authentication and error handling

Registration accepts an email, a password and `STUDENT` or `EMPLOYER`; it creates
a pending account and attempts to send a verification email. A duplicate email
currently returns 409, which leaks account existence. `verify-email` consumes a
verification token. Resend verification and forgot password return a generic 202;
reset password consumes a reset token and revokes existing sessions. SMTP and
verification URLs must be configured; registration may return 503 if delivery
fails while leaving a pending account. Never put real credentials in examples.

Login returns an access token and refresh token. The access token expires after
15 minutes; the opaque refresh token is rotated on every refresh and is bounded
by the 30-day session lifetime. Send `Authorization: Bearer <access-token>` on
protected requests. Serialize refreshes: reusing a rotated token revokes the
session. Logout revokes its session. Store tokens securely and clear them on
logout or session failure; never log tokens or passwords.

Client errors have `{ "statusCode": 400, "message": "..." }`; validation
messages may be an array. Typical responses include 401 for missing or revoked
session, 403 for insufficient role, 404 for an inaccessible resource, 409 for
invalid state or duplicate operation, 413 for oversized upload and 429 for rate
limiting. Server errors return a generic message. Network errors and timeouts
are separate from HTTP responses. Do not assume an error status alone proves a
write did not occur; avoid automatic retries of non-idempotent operations.

## Mapping by role

| Area | Existing routes and behavior |
| --- | --- |
| Student | `/students/me` for profile; `/students/me/skills` and `/interests` for owned links; `/skills` and `/career-categories` for catalogs. See the inventory for each method. |
| CV | `/students/me/cvs` supports upload, list, rename, default, download and deletion subject to ownership and application references. Upload is multipart field `file`, PDF or DOCX only, maximum 10 MiB; no CV AI analysis is implemented. |
| Search and applications | `/jobs` is public search/detail; `/students/me/saved-jobs` and `/students/me/applications` require a student session. A submitted application needs an owned available CV. |
| Employer | `/employers/me` and `/employers/me/company` manage the profile and linked company; `/employers/me/jobs` manages drafts and submission; candidate routes require the employer who owns the job. Verification requests and admin decisions are distinct. |
| Career | `/career/assessments`, `/students/me/career-assessments`, career goals, matches, skill-gap and roadmaps use the routes listed in the inventory. Match scores are server-side rule-based results, not a trained ML model. |
| Notifications | `/notifications` provides in-app list, unread count, read and delete. It does not provide push or realtime delivery. |
| Admin | `/admin/users`, `/admin/employers`, `/admin/companies`, `/admin/jobs`, `/admin/reports` and `/admin/dashboard` require an admin session. Sensitive decisions require the backend's reason field. |

Many lists use `page` and `limit` and return `data`, `total`, `page` and `limit`;
some endpoints return arrays or use a different envelope. Follow the individual
controller and DTO rather than assuming one pagination format everywhere.

## Test and generation

The `20261211010000_student_education` migration has been exercised against
the isolated test database. It has not yet been applied to the development
database because environment authorization restricts access to its migration
configuration. Education API deployment on development remains pending until
the migration is applied and its status is verified.

Run backend E2E tests only against the guarded `careermatch_flutter_test`
database. To regenerate the inventory, export the runtime OpenAPI JSON to a
local file and run `node scripts/openapi-inventory.mjs <openapi.json>
../docs/backend/openapi-inventory.md --check` from `backend`. The generator never calls
an API or captures production records; it reads only the supplied specification.
An inventory row reflects documented metadata, not proof that an endpoint was
exercised. The E2E contract test compares a subset of actual responses to their
documented shapes; verify remaining response schemas and role details against
the implementation before Flutter integration.

The inventory separates blocking checks from example advisories. A shared schema
or DTO property example is counted as partial example coverage; it is not
necessarily a complete request or response example. Binary downloads and HTTP
204 responses do not require JSON examples. The current contract test compares
17 distinct operations against real responses from the isolated test database,
including Student, Employer and Admin endpoints. It checks nested shapes,
required fields, nullability, enums where declared, UUIDs and date-time values;
it does not establish contract coverage for all 125 operations.

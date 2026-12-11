# OpenAPI route inventory

Generated from the runtime NestJS OpenAPI document. 125 operations on 103 paths.

- Summary: 125/125
- Description: 125/125
- Success description: 125/125
- Success schema or 204: 125/125
- Request schema where a request body is declared: 39/39
- Bearer authentication declared: 106/125
- Required roles declared: 104/125
- Binary success response: 2
- HTTP 204 success response: 4
- Operations with blocking documentation findings: 0/125
- Operations with example advisories: 112/125

Examples are advisory; required metadata and valid local references remain blocking. A property-level example is counted as partial example coverage, not proof of a complete request or response example. Contract verification is reported separately in the integration guide.

Schema coverage checks presence only; response shape and access control still require verification against runtime behavior.

Invalid local references: 0.

This inventory reproduces metadata actually present in OpenAPI. “Not declared” means the specification does not declare bearer security; verify authorization in the controller before relying on it. Request DTO and response details may be incomplete in the specification.

## admin-companies

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/admin/companies` | Bearer | ADMIN | status (query), search (query), page (query), limit (query) | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/admin/companies/{id}` | Bearer | ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/admin/companies/{id}/reject` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| POST | `/api/v1/admin/companies/{id}/verify` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |

## admin-dashboard

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/admin/dashboard` | Bearer | ADMIN | days (query), from (query), to (query) | — | 200, 400, 401, 403 | — | 200 response example |

## admin-employers

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/admin/employers` | Bearer | ADMIN | status (query), search (query), page (query), limit (query) | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/admin/employers/{id}` | Bearer | ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/admin/employers/{id}/reject` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| POST | `/api/v1/admin/employers/{id}/verify` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| GET | `/api/v1/admin/employers/pending` | Bearer | ADMIN | status (query), search (query), page (query), limit (query) | — | 200, 401, 403 | — | 200 response example |

## admin-jobs

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/admin/jobs/{id}/approve` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| POST | `/api/v1/admin/jobs/{id}/reject` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| POST | `/api/v1/admin/jobs/{id}/unpublish` | Bearer | ADMIN | id (path, required) | application/json: AdminDecisionDto | 201, 400, 401, 403, 404, 409 | — | request example, 201 response example |
| GET | `/api/v1/admin/jobs/pending` | Bearer | ADMIN | — | — | 200, 401, 403 | — | 200 response example |

## admin-reports

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/admin/reports` | Bearer | ADMIN | — | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/admin/reports/{id}` | Bearer | ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/admin/reports/{id}` | Bearer | ADMIN | id (path, required) | application/json: UpdateReportDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |

## admin-users

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/admin/users` | Bearer | ADMIN | search (query), role (query), status (query), page (query), limit (query) | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/admin/users/{id}` | Bearer | ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/admin/users/{id}/history` | Bearer | ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/admin/users/{id}/status` | Bearer | ADMIN | id (path, required) | application/json: AdminUserStatusDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |

## App

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1` | not declared | — | — | — | 200 | — | — |

## auth

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/forgot-password` | not declared | — | — | application/json: EmailRequestDto | 202 | — | — |
| POST | `/api/v1/auth/login` | not declared | — | — | application/json: LoginDto | 200, 401 | — | — |
| POST | `/api/v1/auth/logout` | Bearer | — | — | — | 200 | — | — |
| GET | `/api/v1/auth/me` | Bearer | — | — | — | 200 | — | 200 response example |
| POST | `/api/v1/auth/refresh` | not declared | — | — | application/json: RefreshDto | 200, 401 | — | request example |
| POST | `/api/v1/auth/register` | not declared | — | — | application/json: RegisterDto | 201, 409 | — | 201 response example |
| POST | `/api/v1/auth/resend-verification` | not declared | — | — | application/json: EmailRequestDto | 202 | — | — |
| POST | `/api/v1/auth/reset-password` | not declared | — | — | application/json: ResetPasswordDto | 200, 400 | — | request example |
| POST | `/api/v1/auth/verify-email` | not declared | — | — | application/json: AccountTokenDto | 200, 400 | — | request example |

## career-assessments

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/career/assessments` | not declared | — | — | — | 200 | — | 200 response example |
| GET | `/api/v1/career/assessments/{id}` | not declared | — | id (path, required) | — | 200, 404 | — | 200 response example |

## career-learning-resources

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/career/learning-resources` | Bearer | STUDENT | skillId (query) | — | 200, 401, 403 | — | 200 response example |

## catalog

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/career-categories` | not declared | — | — | — | 200 | — | 200 response example |
| GET | `/api/v1/skills` | not declared | — | search (query), categoryId (query), page (query), limit (query) | — | 200 | — | 200 response example |

## company

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/companies/{id}` | not declared | — | id (path, required) | — | 200, 404 | — | 200 response example |
| GET | `/api/v1/employers/me/company` | Bearer | EMPLOYER | — | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/employers/me/company` | Bearer | EMPLOYER | — | application/json: UpdateCompanyDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |
| POST | `/api/v1/employers/me/company` | Bearer | EMPLOYER | — | application/json: CreateCompanyDto | 201, 401, 403, 404, 409 | — | request example, 201 response example |
| POST | `/api/v1/employers/me/company/verification-request` | Bearer | EMPLOYER | — | — | 201, 400, 401, 403, 404, 409 | — | 201 response example |

## employer-applications

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/employers/me/applications` | Bearer | EMPLOYER | order (query), keyword (query), status (query), page (query), limit (query) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/employers/me/applications/{id}` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/employers/me/applications/{id}/cv/download` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404 | — | — |
| GET | `/api/v1/employers/me/applications/{id}/history` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/employers/me/applications/{id}/status` | Bearer | EMPLOYER | id (path, required) | application/json: UpdateCandidateStatusDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |
| GET | `/api/v1/employers/me/jobs/{jobId}/applications` | Bearer | EMPLOYER | jobId (path, required), order (query), keyword (query), status (query), page (query), limit (query) | — | 200, 401, 403, 404 | — | 200 response example |

## employer-jobs

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/employers/me/jobs` | Bearer | EMPLOYER | search (query), status (query), page (query), limit (query) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/employers/me/jobs` | Bearer | EMPLOYER | — | application/json: CreateJobDto | 201, 400, 401, 403, 404 | — | request example, 201 response example |
| DELETE | `/api/v1/employers/me/jobs/{id}` | Bearer | EMPLOYER | id (path, required) | — | 204, 401, 403, 404, 409 | — | — |
| GET | `/api/v1/employers/me/jobs/{id}` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/employers/me/jobs/{id}` | Bearer | EMPLOYER | id (path, required) | application/json: UpdateJobDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |
| POST | `/api/v1/employers/me/jobs/{id}/close` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404, 409 | — | 200 response example |
| POST | `/api/v1/employers/me/jobs/{id}/reopen` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404, 409 | — | 200 response example |
| POST | `/api/v1/employers/me/jobs/{id}/submit` | Bearer | EMPLOYER | id (path, required) | — | 200, 401, 403, 404, 409 | — | 200 response example |

## employer-verification

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/employers/me/verification-request` | Bearer | EMPLOYER | — | — | 201, 400, 401, 403, 404, 409 | — | 201 response example |

## employers

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/employers/me` | Bearer | EMPLOYER | — | — | 200, 401, 403, 404 | — | — |
| PATCH | `/api/v1/employers/me` | Bearer | EMPLOYER | — | application/json: UpdateEmployerDto | 200, 401, 403, 404 | — | request example |
| GET | `/api/v1/employers/me/profile-completion` | Bearer | EMPLOYER | — | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/employers/me/verification-status` | Bearer | EMPLOYER | — | — | 200, 401, 403, 404 | — | 200 response example |

## health

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/health` | not declared | — | — | — | 200 | — | 200 response example |
| GET | `/api/v1/health/database` | not declared | — | — | — | 200 | — | 200 response example |

## job-matching

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/job-matches` | Bearer | STUDENT | page (query), limit (query) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/job-matches/{jobId}` | Bearer | STUDENT | jobId (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/job-matches/recalculate` | Bearer | STUDENT | — | — | 201, 401, 403, 404, 409, 429 | — | 201 response example |

## jobs

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/jobs` | not declared | — | keyword (query), categoryId (query), companyId (query), location (query), employmentType (query), workMode (query), salaryMin (query), salaryMax (query), skillIds (query), page (query), limit (query), sortBy (query), sortOrder (query) | — | 200, 400 | — | 200 response example |
| GET | `/api/v1/jobs/{id}` | not declared | — | id (path, required) | — | 200, 404 | — | 200 response example |
| GET | `/api/v1/jobs/{id}/related` | not declared | — | id (path, required) | — | 200, 404 | — | 200 response example |
| GET | `/api/v1/jobs/{id}/skills` | not declared | — | id (path, required) | — | 200, 404 | — | 200 response example |

## notifications

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/notifications` | Bearer | STUDENT, EMPLOYER, ADMIN | status (query), page (query), limit (query) | — | 200, 401, 403 | — | 200 response example |
| DELETE | `/api/v1/notifications/{id}` | Bearer | STUDENT, EMPLOYER, ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/notifications/{id}` | Bearer | STUDENT, EMPLOYER, ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/notifications/{id}/read` | Bearer | STUDENT, EMPLOYER, ADMIN | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/notifications/read-all` | Bearer | STUDENT, EMPLOYER, ADMIN | — | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/notifications/unread-count` | Bearer | STUDENT, EMPLOYER, ADMIN | — | — | 200, 401, 403 | — | 200 response example |

## reports

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/reports` | Bearer | STUDENT, EMPLOYER, ADMIN, ADVISOR | — | application/json: CreateReportDto | 201, 400, 401, 403, 404, 409, 429 | — | request example, 201 response example |
| GET | `/api/v1/reports/mine` | Bearer | STUDENT, EMPLOYER, ADMIN, ADVISOR | — | — | 200, 401, 403 | — | 200 response example |

## saved-jobs

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/saved-jobs` | Bearer | STUDENT | keyword (query), page (query), limit (query), order (query) | — | 200, 401, 403 | — | 200 response example |
| DELETE | `/api/v1/students/me/saved-jobs/{jobId}` | Bearer | STUDENT | jobId (path, required) | — | 200, 401, 403 | — | 200 response example |
| POST | `/api/v1/students/me/saved-jobs/{jobId}` | Bearer | STUDENT | jobId (path, required) | — | 200, 401, 403 | — | 200 response example |
| GET | `/api/v1/students/me/saved-jobs/{jobId}/status` | Bearer | STUDENT | jobId (path, required) | — | 200, 401, 403 | — | 200 response example |

## student-applications

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/applications` | Bearer | STUDENT | order (query), keyword (query), status (query), page (query), limit (query) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/applications` | Bearer | STUDENT | — | application/json: CreateApplicationDto | 201, 401, 403, 404, 409 | — | request example, 201 response example |
| GET | `/api/v1/students/me/applications/{id}` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/applications/{id}/history` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/applications/{id}/withdraw` | Bearer | STUDENT | id (path, required) | — | 201, 401, 403, 404, 409 | — | 201 response example |

## student-career

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/v1/students/me/career-assessments` | Bearer | STUDENT | — | application/json: StartAssessmentDto | 201, 401, 403, 404, 409 | — | request example, 201 response example |
| GET | `/api/v1/students/me/career-assessments/{id}` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404, 409 | — | 200 response example |
| PUT | `/api/v1/students/me/career-assessments/{id}/answers` | Bearer | STUDENT | id (path, required) | application/json: SaveAnswersDto | 200, 400, 401, 403, 404, 409 | — | request example, 200 response example |
| GET | `/api/v1/students/me/career-assessments/{id}/result` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404, 409 | — | 200 response example |
| POST | `/api/v1/students/me/career-assessments/{id}/submit` | Bearer | STUDENT | id (path, required) | — | 201, 400, 401, 403, 404, 409 | — | 201 response example |
| GET | `/api/v1/students/me/career-assessments/history` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/career-goals` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/career-goals` | Bearer | STUDENT | — | application/json: CreateCareerGoalDto | 201, 400, 401, 403, 404 | — | request example, 201 response example |
| PATCH | `/api/v1/students/me/career-goals/{id}` | Bearer | STUDENT | id (path, required) | application/json: UpdateCareerGoalDto | 200, 400, 401, 403, 404 | — | request example, 200 response example |

## student-cvs

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/cvs` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/cvs` | Bearer | STUDENT | — | multipart/form-data: object | 201, 400, 401, 403, 404 | — | 201 response example |
| DELETE | `/api/v1/students/me/cvs/{id}` | Bearer | STUDENT | id (path, required) | — | 204, 401, 403, 404, 409 | — | — |
| GET | `/api/v1/students/me/cvs/{id}` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/students/me/cvs/{id}` | Bearer | STUDENT | id (path, required) | application/json: RenameCvDto | 200, 401, 403, 404 | — | request example, 200 response example |
| PATCH | `/api/v1/students/me/cvs/{id}/default` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/cvs/{id}/download` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | — |

## student-roadmaps

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/roadmaps` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/roadmaps` | Bearer | STUDENT | — | application/json: CreateRoadmapDto | 201, 400, 401, 403, 404 | — | request example, 201 response example |
| GET | `/api/v1/students/me/roadmaps/{id}` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| PATCH | `/api/v1/students/me/roadmaps/{id}` | Bearer | STUDENT | id (path, required) | application/json: UpdateRoadmapDto | 200, 401, 403, 404 | — | request example, 200 response example |
| GET | `/api/v1/students/me/roadmaps/{id}/progress` | Bearer | STUDENT | id (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/roadmaps/{id}/regenerate` | Bearer | STUDENT | id (path, required) | — | 201, 400, 401, 403, 404 | — | 201 response example |
| PATCH | `/api/v1/students/me/roadmaps/{id}/tasks/{taskId}` | Bearer | STUDENT | id (path, required), taskId (path, required) | application/json: UpdateRoadmapTaskDto | 200, 401, 403, 404 | — | request example, 200 response example |

## student-skill-gap

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me/skill-gap/career-goals/{goalId}` | Bearer | STUDENT | goalId (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/skill-gap/jobs/{jobId}` | Bearer | STUDENT | jobId (path, required) | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/skill-gap/summary` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |

## students

| Method | Path | OpenAPI security | Required roles | Parameters | Request body | Documented responses | Blocking findings | Example advisories |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/v1/students/me` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | — |
| PATCH | `/api/v1/students/me` | Bearer | STUDENT | — | application/json: UpdateStudentDto | 200, 401, 403, 404 | — | request example |
| GET | `/api/v1/students/me/education` | Bearer | STUDENT | — | — | 200, 401, 403 | — | 200 response example |
| POST | `/api/v1/students/me/education` | Bearer | STUDENT | — | application/json: CreateStudentEducationDto | 201, 400, 401, 403, 409 | — | 201 response example |
| DELETE | `/api/v1/students/me/education/{id}` | Bearer | STUDENT | id (path, required) | — | 204, 401, 403, 404 | — | — |
| PATCH | `/api/v1/students/me/education/{id}` | Bearer | STUDENT | id (path, required) | application/json: UpdateStudentEducationDto | 200, 400, 401, 403, 404, 409 | — | 200 response example |
| GET | `/api/v1/students/me/interests` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| PUT | `/api/v1/students/me/interests` | Bearer | STUDENT | — | application/json: InterestsDto | 200, 400, 401, 403, 404 | — | request example, 200 response example |
| GET | `/api/v1/students/me/profile-completion` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| GET | `/api/v1/students/me/skills` | Bearer | STUDENT | — | — | 200, 401, 403, 404 | — | 200 response example |
| POST | `/api/v1/students/me/skills` | Bearer | STUDENT | — | application/json: AddSkillDto | 201, 401, 403, 404, 409 | — | request example, 201 response example |
| DELETE | `/api/v1/students/me/skills/{skillId}` | Bearer | STUDENT | skillId (path, required) | — | 204, 401, 403, 404 | — | — |
| PATCH | `/api/v1/students/me/skills/{skillId}` | Bearer | STUDENT | skillId (path, required) | application/json: SkillLevelDto | 200, 401, 403, 404 | — | request example, 200 response example |

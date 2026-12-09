# Admin accounts and verification

All `/api/v1/admin/*` routes require an authenticated active admin session.
`GET /admin/users` supports search, role, status, page and limit; user details
and audit history are available by ID. `PATCH /admin/users/:id/status` accepts
only `ACTIVE` or `SUSPENDED` and a reason. Suspending revokes sessions and
refresh tokens in the same transaction. Unlocking does not restore sessions.
Self-suspension and suspending the last active admin are rejected. Audit records
include actor, previous and new status, reason and timestamp.

Employers request company verification via
`POST /employers/me/company/verification-request`. Legal name and business
number are required. Admins can list and inspect companies and approve or reject
pending requests at `/admin/companies/:id/verify` or `/reject` with a reason.
Changing important company details invalidates pending or completed company
and employer verification.

Employer verification is a separate process. An employer associated with a
verified company can request verification via
`POST /employers/me/verification-request`. Admins inspect employers at
`/admin/employers` and `/admin/employers/pending`, and decide at
`/admin/employers/:id/verify` or `/reject` with a reason. Approval requires an
active employer and verified company. Changes to the employer's name, phone or
contact email invalidate pending or completed employer verification. Decisions,
audit entries and in-app notifications are committed together.

Lists of companies and employers support status, search, page and limit.
The implementation does not independently validate submitted evidence or grant
an external credential; an admin must make the verification decision.

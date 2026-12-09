# Job moderation and reports

Employers submit draft or rejected jobs to `PENDING_REVIEW`; this notifies active
admins. Admins review through `/api/v1/admin/jobs/pending` and submit a reason to
`POST /admin/jobs/:id/approve`, `/reject` or `/unpublish`. Approval requires an
active employer, verified company, nonempty title and description, and an
unexpired deadline. The transition, audit entry and employer notification are
part of one database transaction. Removal closes the job without deleting its
applications. Public visibility uses the existing job visibility rules.

Authenticated users submit reports at `POST /api/v1/reports` with a target type,
target ID, category and reason; `GET /reports/mine` lists their own reports.
Only a participant may report an application. A user can submit at most five
reports per hour and cannot create a second open report for the same target.
Admins use `/admin/reports` to list reports, inspect details and update status.
Lists support status, target type, text search, page and limit. Reporter IDs and
internal resolution notes are omitted from the reporting user's response.
Resolution is an administrator decision; submitting a report alone does not
establish a violation. Status changes, audit entries and notifications are atomic.

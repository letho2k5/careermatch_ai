# Admin dashboard

`GET /api/v1/admin/dashboard` requires an active admin session. It reads PostgreSQL
inside a repeatable-read transaction and does not use fixtures or cached totals.
The response combines overview totals, distributions of roles, account, company,
employer, job, application and report statuses, and aggregate career statistics.
Sensitive report content, assessment responses, CVs and credentials are excluded.

The default interval is the most recent 30 calendar days, including today;
`days=7`, `30` or `90` selects another preset. Alternatively, `from` and `to`
are inclusive ISO calendar dates, limited to 366 days. Dates use the
`Asia/Ho_Chi_Minh` timezone; SQL interval bounds are start-inclusive and
end-exclusive. Trends contain zero-count days. Weekly registration buckets start
on Monday; first and last weeks or months may be partial.

Overview and status distributions reflect all current records. Job categories,
employment types, top job skills, newly created goals and roadmaps, completed
tasks and assessment counts are restricted to the selected interval. Career
interests represent current saved interests. Completed students counts distinct
students who completed an assessment in the interval.

User growth compares registrations with the immediately preceding period of
equal length: `(current - previous) / previous`; it is null when the previous
period is zero. Conversion is current `HIRED` applications divided by all current
applications, or null for a zero denominator. `HIRED` is a database status, not
proof that a person has started work. Active account status is not DAU or MAU.
Recent activities include only action, target, actor ID and timestamp, capped at
20; audit metadata is excluded to protect report identities and internal notes.

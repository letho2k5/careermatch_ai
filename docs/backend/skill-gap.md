# Student skill gap (v1)

Authenticated students can request `GET /api/v1/students/me/skill-gap/jobs/:jobId`,
`GET /api/v1/students/me/skill-gap/career-goals/:goalId`, and
`GET /api/v1/students/me/skill-gap/summary`. Goals are restricted to their owner;
jobs must meet the same visibility rules used by matching. Summary returns at most
10 active goals and reports truncation.

Skills are compared by database ID using the same comparison function as job
matching. Coverage is the count of declared requirements divided by the total
number of distinct requirements. The weighted score applies the existing matching
weights: importance (minimum 1), doubled for required skills. Neither value is
computed when no skills are declared or the source has no requirements. Missing
skills are unknown, rather than assumed missing, when no skills were declared.
Required proficiency data is unavailable, so insufficient skills are `null`.

For a career goal, requirements are the union of skills on at most 200 eligible
published jobs in the goal category, ordered by publication time and ID. The
response includes the number considered, total eligible jobs, and truncation.
Required means that at least one source job marks the skill required; importance
is the maximum among those jobs. These observations are not an official career
standard. No inferred requirements are returned when the goal lacks a category or
eligible jobs. Priority is required first, then descending importance, then name.

Goal summaries are evaluated sequentially and may represent slightly different
snapshots if data changes during the request. This is deterministic rules-based
comparison and does not use trained machine learning.

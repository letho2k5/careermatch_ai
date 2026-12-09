# Career roadmap (initial implementation)

Student routes under `/api/v1/students/me/roadmaps` list, create, retrieve,
update, regenerate, report progress, and update a task. `GET
/api/v1/career/learning-resources` lists up to 100 catalog entries and can filter
by explicitly linked `skillId`. Assessment-based ordering is not supported
because available assessment data does not map scores to individual skills.

Creation takes exactly one owned active `careerGoalId` or visible `targetJobId`
and derives tasks from the target's Skill Gap result. Insufficient declared skills or an empty
market requirement set returns an error. If all known requirements are met,
the roadmap has no tasks and progress is `null` rather than a fabricated 100%.
No estimate, prerequisite, qualification, or course is invented.

Each task stores its source skill ID in its description as `skill-id:<uuid>`.
Regeneration appends new missing skills and retains all prior tasks and their
completion state. It never deletes a completed task or asserts skill mastery.
Per-student transaction advisory locks serialize creation, regeneration, and task
updates through this service. Repeated creation of the same non-archived goal
returns the existing roadmap. Task and milestone progress is computed from the
stored task states; marking a task complete or reopening it updates its milestone.

Skill Gap is read before the write transaction, so concurrent profile or job
changes can make a newly generated roadmap temporarily reflect an earlier
snapshot. Re-run regeneration after changing the inputs. Source-job aggregation
is capped as documented in `skill-gap.md`. Existing database models have no
structured link from a task to a skill or resource; the description convention
is not a substitute for a future task-to-skill relational migration. API behavior is
rules-based; it does not claim trained AI.

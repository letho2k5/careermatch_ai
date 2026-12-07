# Weighted job matching: `weighted-content-v1`

This is an explainable content-based heuristic, not machine learning or a validated hiring predictor. It compares only data actually present in PostgreSQL and never automatically rejects an applicant. Initial weights are experimental: skills 50, career interests 20, career assessment 15, qualifications 10 and work preferences 5.

## Inputs and calculation

- Skills are joined by `Skill.id`. For each job skill, the weight is `max(1, importance) × 2` for required skills and `max(1, importance)` for preferred skills. `skillScore` is the weighted percentage of job skills declared by the student. If no student skills are declared or the job has no structured skills, this component is unknown (`null`), not zero. A missing required skill caps the final score at 60. Absence from a profile means not declared; it does not prove inability.
- Interest is 100 when the job category is among the student's declared categories and 0 when declared interests exist but do not contain it. If either the job category or student interests are missing, the component is `null`.
- Assessment uses the normalized score for the job's category from the latest completed, versioned assessment result. A missing result or missing category within that result is `null`.
- Required proficiency, structured education and experience requirements, and explicit work preferences do not exist in the current schema. Qualification and preference are `null`; insufficient proficiency is `null`, not an empty claim that all requirements were met. Student-provided proficiency is returned with matched skills but is not compared with an invented threshold.

For available components, `rawScore = sum(weight × componentScore) / sum(available weights)`. If all components are missing, the score is `null`. A required-skill cap is then applied, and the result is rounded to two decimals. `dataCoverage.availableWeight` reports the sum of original weights represented; `limited` is true below 100. Missing data must not be interpreted as a reliable high-confidence score. Explanations are derived from actual comparisons.

Example from `test/job-matching.e2e-spec.ts`: one matched required skill and one missing preferred skill each have importance 1. Skill score is `2/(2+1) × 100 = 66.67`; declared interest and the submitted assessment both score 100. Available weight is 85, so `(50 × 66.67 + 20 × 100 + 15 × 100)/85 = 80.39`. Qualification and preference remain unknown. If the required skill is not declared, the final score cannot exceed 60.

## Freshness, limits and storage

`GET /students/me/job-matches` computes fresh results from a repeatable-read view of the student's current data and at most the 200 most recently published visible jobs, ordered by publication time and job ID before scoring. Scores are sorted descending with job ID as the stable tie-breaker; unknown scores come last. Pagination covers this bounded candidate set, and the response includes the total eligible count, candidate limit and truncation flag. It is therefore not a ranking of every eligible job when truncated. `GET /students/me/job-matches/:jobId` computes the requested visible job directly, even outside that candidate set.

`POST /students/me/job-matches/recalculate` takes a per-student transaction advisory lock, applies a 30-second cooldown after successful recalculation, and upserts non-null results to the existing unique student–job `JobMatch`. Stored rows are historical calculation snapshots. Reads never trust these snapshots as current: they recompute and recheck job, company and employer visibility, so updates to student skills, job skills or visibility are reflected immediately. No CV or other personal data is sent to an external service.

The next step, if justified by evaluation and consent, is to add structured requirements and preferences and assess whether semantic retrieval or trained models improve outcomes. Neither is implemented here.

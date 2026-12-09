# Career integration and catalog verification

Career assessment and matching use PostgreSQL test fixtures in the dedicated
`careermatch_flutter_test` database. Existing E2E tests cover assessment answer
snapshots and concurrent submission, the weighted matching example scoring 80.39,
missing data, current skill changes, visibility, concurrent recalculation,
skill-gap ownership, roadmap ownership, concurrent creation and task completion,
and preservation of task progress during regeneration. A separate test creates
201 visible fixture jobs and verifies the 200-job candidate cap and truncation.

`prisma/seed-career-catalog.mjs` only writes deterministic category and career
assessment catalog records with empty upsert updates. It does not create or modify
users, passwords, CVs, roadmaps, or learning resources. It rejects nonlocal or
non-Flutter databases and requires `ALLOW_CAREER_CATALOG_SEED=true`. An E2E test
runs it twice on the isolated database, compares catalog fingerprints and checks
that a fingerprint of all account IDs and password hashes is unchanged. The
verified catalog contains 10 named categories, four questions and 16 options.
The reported resource count is the existing database count; this script does not
seed resources. Empty upsert updates intentionally preserve previously modified
catalog records; uniqueness conflicts abort the transaction.

E2E runs with `NODE_OPTIONS=--trace-deprecation` reproduced the `pg` warning.
The observed stack passes from `pg/lib/client.js` through Prisma `PgTransaction`
and `@prisma/client-engine-runtime` query interpretation. It does not identify a
specific application query or prove a single root cause. No warning is suppressed
and no dependency version was changed. Further isolation of transaction and
adapter scheduling is needed before claiming a fix; future pg major releases may
require changes if concurrent use of a client becomes an error.

Roadmap generation reads Skill Gap before its write transaction; profile or job
changes during that interval can produce a stale snapshot. The implementation
does not infer individual skill suitability from assessment scores because no
verified score-to-skill mapping is available. More complete cross-feature
workflow and rollback coverage remains appropriate as those workflows evolve.

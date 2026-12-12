# Jobs, CV and applications integration status

The Flutter client contains server-backed job search and detail, saved jobs,
CV management, student applications, and employer recruitment screens. The
protected router redirects several older demo-only recruitment and application
steps to the corresponding server-backed flows.

Widget and repository tests use a mock transport. They do not establish that a
cross-role workflow succeeded against a running NestJS server or PostgreSQL.
Live cross-role integration testing is pending due to environment authorization
restrictions. The development education-history migration is also pending; do
not consider the development deployment complete until it has been applied and
verified through an authorized process.

The debug APK configured with `http://127.0.0.1:3001/api/v1` addresses the device
itself. For an Android device connected over USB, configure `adb reverse` for
port 3001, or build with an API base URL reachable from the device. No physical
device or matched-size Figma screenshot comparison is asserted here.

Career guidance, matching, notifications and admin integrations were extended
in Commit 49. See [the current integration matrix](integration-matrix.md) and
[Phase 49 limitations](phase-49-limitations.md). Their live backend workflows
remain unverified; the mock tests described there are not live evidence.

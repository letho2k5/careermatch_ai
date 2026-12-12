# Integration and deployment verification

Baseline: Commit 49 (`7155b628b6f4b623df3d6c02f28b9ac8192152df`).
This record distinguishes source integration from execution against real services.

## Scope and evidence

- [Screen integration matrix](integration-matrix.md): 100 named routes cross-checked against the current router; classifications are conservative, and mock tests do not establish live integration.
- [Phase 49 limitations](phase-49-limitations.md): pending environment-dependent checks and unsupported report detail/history.
- [Database design and ERD](../backend/database.md): schema-based relationships. The current Prisma schema has 34 models and the repository has 13 migration directories. These are source counts, not a verified count of tables or applied migrations in PostgreSQL.
- [Backend architecture](../backend/architecture-and-api-requirements.md) and [Flutter API integration](../backend/flutter-api-integration.md).
- [Historical OpenAPI inventory](../backend/openapi-inventory.md) predates the Admin Job Detail endpoint. Regenerate from the current runtime OpenAPI document before using its counts.
- [Visual audit](../ui-audit-phase-11.md) documents the absence of a valid aligned runtime screenshot comparison.

## Final checks on the Commit 49 code

| Check | Result | Evidence and limit |
| --- | --- | --- |
| Flutter pub get | PASS | Dependency inputs unchanged since the successful run. |
| Flutter analyze | PASS | No issues on the Commit 49 code. |
| Flutter test | PASS with skip | 157 passed, 1 skipped; the skipped test requires an isolated PostgreSQL integration fixture. Widget and repository tests use mock transports. |
| Debug APK build | PASS | `build/app/outputs/flutter-apk/app-debug.apk`; built with `API_BASE_URL=http://127.0.0.1:3001/api/v1`. |
| Backend TypeScript check | PASS | `npx.cmd --no-install tsc --noEmit`. |
| Backend build | PASS | PowerShell Administrator build, exit 0, after a scoped untracked `dist` cleanup. |
| Backend lint | PASS | `npm.cmd run lint`. |
| Backend unit tests | PASS | 15 tests across 5 suites; Jest reports the VM Modules experimental warning. |
| Production dependency audit | PASS | `npm.cmd audit --omit=dev`: 0 vulnerabilities reported. |
| Prisma validate / generate | SKIPPED | Neither command was rerun in this verification. The schema, generator and dependencies were unchanged by Commit 49; the existing generated client compiled successfully. |
| New endpoint E2E and live cross-role test | BLOCKED | Access to database configuration was denied by the environment. Tests were added but not executed against PostgreSQL. |
| Current OpenAPI contract and inventory | BLOCKED | Backend Swagger on local port 3001 was unavailable; database-backed contract test is also subject to the access restriction. |
| Development migration status | BLOCKED | Education-history migration remains pending verification and deployment authorization. Do not reset the database. |
| Physical Android | SKIPPED | `flutter devices` and `adb devices` found no Android device. |
| Figma screenshot comparison | SKIPPED | No matched-size runtime comparison was performed. |

Commit 50 added the matrix coverage test. The full Flutter suite was rerun:
158 passed, 1 skipped, 0 failed. Flutter analyze also passed. Production
application code did not change after the Commit 49 APK build.

The earlier full Flutter test run had one failure after adding a report button;
the button was moved to the app bar, the affected tests passed, and the full
suite was rerun successfully. The older failing result is not a final pass.

## Local demonstration

See the project and backend READMEs for setup, migration and seed steps. Use only
an isolated database and follow the documented migration procedure; do not run
a reset against development data. This audit did not apply the pending
education-history migration. The app's localhost APK points to the Android device
itself. With an authorized device connected over USB, `adb reverse tcp:3001
tcp:3001` can make a host API on port 3001 reachable; alternatively use a
reachable LAN URL in a new build. No device installation or backend connection
was tested here.

Matching is weighted content-based; no trained machine-learning model is
claimed. The system is not declared production-ready or fully deployed.

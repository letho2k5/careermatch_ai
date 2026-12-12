# CareerMatch AI

CareerMatch AI is a Flutter Android-focused career application with a NestJS
REST API and Prisma/PostgreSQL backend. Student, employer and administrator
flows include server-backed features and explicitly labeled demo or legacy
screens. Consult the [integration matrix](docs/integration/integration-matrix.md)
before treating an individual workflow as fully integrated.

## Architecture and setup

- Flutter entry point: `lib/main.dart`; navigation: `lib/app/app_router.dart`;
  feature code: `lib/features/`.
- Isolated Docker PostgreSQL, backend setup, Swagger, migrations, seed safety
  and troubleshooting: [backend README](backend/README.md).
- [Database schema and ERD](docs/backend/database.md),
  [backend architecture](docs/backend/architecture-and-api-requirements.md),
  and [Flutter API integration](docs/backend/flutter-api-integration.md).
- [Final verification](docs/integration/final-verification.md) records test
  results, blocked checks, and Android connection options.

From the project directory, after setting up Flutter and the backend:

```powershell
flutter pub get
flutter analyze
flutter test
flutter run --dart-define=API_BASE_URL=http://YOUR_REACHABLE_HOST:3001/api/v1
```

On Android, `127.0.0.1` refers to the device. Use a reachable LAN address or
USB port forwarding as described in the verification guide. Do not expose the
development server to the Internet. No physical-device integration test is
claimed in the current verification.

## Workflow and limits

The backend supports role-based authentication, student profiles and
applications, employer recruitment, and admin moderation. The client connects
selected screens to those APIs; the matrix identifies redirects, demo screens
and unverified workflows. Matching is weighted content-based, not a claimed
trained machine-learning model.

The isolated test database, backend E2E tests, local seed and email setup are
documented in the backend README. Do not reset the development database or
commit `.env`, tokens, passwords, APK files or build output. Live cross-role
testing, the pending development education migration, and the new Admin Job
Detail E2E test remain unverified because database configuration access was
restricted. This repository is not declared production-ready.

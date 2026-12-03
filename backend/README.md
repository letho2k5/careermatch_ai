# CareerMatch AI backend

NestJS REST API workspace for the CareerMatch AI Flutter application. The local PostgreSQL service uses a project-specific Compose project, container, network, and volume; it does not attach to other project containers.

## Requirements

- Node.js 24 LTS/current (NestJS 12 requires Node.js 20.19+ or 22.12+; the project was initialized using Node.js 24.22.3).
- npm 11 or compatible.
- Docker Desktop with Compose v2.

## Local PostgreSQL

Copy `.env.example` to `.env` and replace `POSTGRES_PASSWORD` with a strong local secret. The actual `.env` is ignored by Git. The database publishes only on `127.0.0.1:5433`.

```powershell
docker compose -p careermatch_flutter up -d postgres
docker compose -p careermatch_flutter ps
```

The named volume `careermatch_flutter_pgdata` persists the data. Do not remove it to reset the database.

## Local commands

From this directory:

```powershell
npm install
npm run start:dev
npm run build
npm test
npm run test:e2e
npm run lint
```

The API defaults to port `3001`; the starter root endpoint is only a bootstrap check. Prisma database access is added in a later step.

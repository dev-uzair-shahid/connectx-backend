# connectx-backend

Core API for **ConnectX**: Signal-first real-time communication fabric: private and group channels, live presence, delivery receipts, file sharing and context-aware AI copilots.

Handles authentication, business logic, persistence, background jobs and orchestration of the AI service.

| Related repo | Role |
|---|---|
| [`connectx-frontend`](https://github.com/dev-uzair-shahid/connectx-frontend) | React web client |
| [`connectx-service`](https://github.com/dev-uzair-shahid/connectx-service) | FastAPI AI service (called by this API) |
| [`connectx-docs`](https://github.com/dev-uzair-shahid/connectx-docs) | Architecture, API contracts, ADRs |

## Tech stack
Node.js 22+ · NestJS · TypeScript (strict) · PostgreSQL + Prisma · Redis + BullMQ · JWT · Swagger/OpenAPI · Jest + Supertest · Helmet · Throttler · Zod (env validation)

## Getting started
```bash
cp .env.example .env
docker compose up -d          # PostgreSQL :5442, Redis :6389
npm install
npm run start:dev             # http://localhost:3010/api/v1
```
- Health: `GET http://localhost:3010/api/v1/health`
- Swagger UI: http://localhost:3010/api/docs

## Environment variables
All variables are validated at startup in [src/config/env.validation.ts](src/config/env.validation.ts). See [.env.example](.env.example).

| Name | Required | Description |
|---|---|---|
| `PORT` | no (3010) | HTTP port |
| `CORS_ORIGINS` | no | Comma-separated allowed origins |
| `DATABASE_URL` | when the DB is used | PostgreSQL connection string |
| `REDIS_URL` | when queues/cache are used | Redis connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | when auth is enabled | ≥ 32 chars |
| `AI_SERVICE_URL` / `AI_SERVICE_API_KEY` | when AI features are used | Internal AI service endpoint and key |
| `THROTTLE_TTL_MS` / `THROTTLE_LIMIT` | no | Global rate limit |

## Scripts
| Command | Purpose |
|---|---|
| `npm run start:dev` | Watch mode |
| `npm run build` / `npm run start:prod` | Compile to `dist/` / run compiled |
| `npm run lint` · `npm run typecheck` | ESLint · `tsc --noEmit` |
| `npm test` · `npm run test:e2e` · `npm run test:cov` | Unit · e2e · coverage |
| `npm run prisma:migrate` · `npm run prisma:status` | Create/apply migrations · check status |

## Quality checks
`npm run lint && npm run typecheck && npm test && npm run test:e2e && npm run build`. CI also runs the Prisma migration check, `npm audit` and gitleaks.

## API
- Base path `/api/v1` (URI versioning). Errors always use the envelope `{ "error": { "code", "message", "details?", "requestId" } }`.
- The source of truth for contracts is `connectx-docs/contracts/backend.openapi.yaml`.

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/health` | Liveness check |

## Database
Prisma schema: [prisma/schema.prisma](prisma/schema.prisma). Migrations only through `prisma migrate`. Never reset a shared database.

## Deployment
Not configured yet. Planned: a Node.js host (Render / Railway / Fly.io) with managed PostgreSQL and Redis; `dev`/`staging` deploy automatically, `prod` only with manual approval.

## Troubleshooting
- **`Invalid environment configuration`**: fix the variable named in the error (see `.env.example`).
- **DB connection refused**: run `docker compose up -d` and check port 5442.

## License
[MIT](LICENSE)

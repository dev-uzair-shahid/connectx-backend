# AGENTS.md: connectx-backend

NestJS API of **ConnectX** (task prefix `CX`). Follow the global skills `engineering-standards` (Backend section), `git-guardian`, `quality-gate` and `multi-repo-orchestrator`.

- Product context and service map: `../AGENTS.md`. Contracts: `../engineering-docs/contracts/backend.openapi.yaml`.
- Port 3010, base path `/api/v1`, Swagger at `/api/docs`. Local deps: `docker compose up -d` (Postgres 5442, Redis 6389).
- Controllers stay thin; logic goes in services; DB access goes in repositories. Every input is a validated DTO.
- Never change a response shape without updating the contract in the docs repo first.
- Before committing: `npm run lint && npm run typecheck && npm test && npm run test:e2e && npm run build`.

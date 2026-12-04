# India Articles

Multilingual (English / Hindi / Telugu) AI-automated news publishing platform with a
separate deterministic financial-market intelligence engine.

> News research is done by an **AI API with web-search grounding** (no third-party news
> APIs). Real source URLs are captured and stored; the LLM never asserts news facts
> without a verifiable source. **Financial market numbers come from licensed market-data
> providers** — an LLM never invents or computes them. See
> [`docs/phased-roadmap.md`](docs/phased-roadmap.md).

## Monorepo layout

```
india-articles/
  frontend/          Next.js + TypeScript + Tailwind (SSR, locale-prefixed routes)
  backend/           NestJS + TypeScript REST API, Prisma, JWT+RBAC, Swagger
  ai-engine/         AI agent workers (BullMQ) — skeleton in Phase 1
  financial-engine/  Python + FastAPI deterministic financial engine — stub in Phase 1
  infrastructure/
    docker/
    nginx/
    scripts/
  docs/              BRD, roadmap, ERD, data dictionary
  docker-compose.yml
  .env.example
```

## Status — Phase 1 (Foundation & Skeleton)

Implemented: monorepo + tooling, PostgreSQL schema (identity/access, editorial, AI,
automation core) with Prisma, JWT auth with refresh-token rotation, RBAC, backend health
+ Swagger at `/api/docs`, Next.js public + admin shells with `/en` `/hi` `/te` routes,
financial-engine FastAPI stub, Docker Compose + Nginx config.

See [`docs/phased-roadmap.md`](docs/phased-roadmap.md) for all phases.

## Prerequisites

- Node.js >= 20 (tested on 24), pnpm 9
- Python 3.11 (financial engine)
- Docker + Docker Compose (to run Postgres, Redis, Nginx and services together)

## Quick start (local, without Docker)

```bash
cp .env.example .env            # fill in secrets
pnpm install                    # install JS workspaces

# Start Postgres + Redis however you prefer (Docker recommended):
#   docker compose up -d postgres redis

# Backend
pnpm --filter @india-articles/backend prisma:generate
pnpm --filter @india-articles/backend prisma:migrate    # needs a running Postgres
pnpm --filter @india-articles/backend prisma:seed       # seeds roles/permissions + admin
pnpm dev:backend                # http://localhost:4000, docs at /api/docs

# Frontend
pnpm dev:frontend               # http://localhost:3000 (redirects to /en)
```

## Quick start (Docker)

```bash
cp .env.example .env
docker compose up -d --build
# API:        http://localhost:4000/api/v1   docs: /api/docs
# Web:        http://localhost:3000
# Financial:  http://localhost:8000/docs
```

## Default admin (dev seed)

Seed creates a Super Admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (see
`backend/prisma/seed.ts`). Change credentials before any non-local use.

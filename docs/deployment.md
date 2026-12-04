# India Articles — Deployment Runbook (Phase 6)

Production runs as a Docker Compose stack behind Nginx with TLS. This document is
the step-by-step runbook; the go-live gate is
[`production-readiness-checklist.md`](./production-readiness-checklist.md), and the
list of credentials you must obtain is
[`outstanding-credentials.md`](./outstanding-credentials.md).

> Docker is **not** installed on the current development machine, so the images
> here are defined but not built locally. Build and run them on the target
> server (a Linux VPS with Docker Engine + the Compose plugin).

---

## 1. Architecture (production)

```
                         ┌──────────────── Nginx (80/443, TLS) ───────────────┐
    Internet  ──HTTPS──▶ │  /api/  → backend   /  → frontend   /financial/ →  │
                         └───────┬───────────────┬───────────────────┬────────┘
                                 │               │                   │
                            backend:4000    frontend:3000     financial-engine:8000
                                 │   ▲
                   enqueue job   │   │ run under distributed lock
                                 ▼   │
                            Redis (BullMQ)         worker  ──▶ pipeline (research→draft→publish)
                                 │
                            Postgres  ◀── Prisma (backend + worker)
```

- **backend** — NestJS API. Runs `prisma migrate deploy` on start, serves the REST
  API, and enqueues scheduled pipeline runs onto BullMQ (`QUEUE_DRIVER=bull`).
- **worker** — separate process (`node dist/worker.js`) consuming the `pipeline`
  queue, so AI runs never block request handling. Runs under a **Redis
  distributed lock** so multiple workers can't run the same cycle.
- **financial-engine** — Python/FastAPI, deterministic indicators. Internal only.
- **redis** — distributed lock + BullMQ. **postgres** — primary datastore. Neither
  is published to the host in production.
- **nginx** — TLS termination, HTTP→HTTPS redirect, security headers, gzip.
- **certbot** — issues/renews Let's Encrypt certificates.

## 2. Prerequisites

- A server with Docker Engine 24+ and the Docker Compose plugin.
- A domain (`APP_DOMAIN`) with an A/AAAA record pointing at the server.
- Ports 80 and 443 open.
- The credentials in [`outstanding-credentials.md`](./outstanding-credentials.md)
  that you want live (AI, market data, S3, SMTP). The stack runs without them —
  AI/market integrations stay in clearly-labelled "pending/mock" mode and are
  **never published as live**.

## 3. First deployment

```bash
git clone <repo> /opt/indiaarticles && cd /opt/indiaarticles

cp .env.production.example .env.production
#   edit .env.production — set APP_DOMAIN, strong POSTGRES_PASSWORD,
#   JWT_* secrets (openssl rand -base64 48), SEED_ADMIN_*. Keep ALLOW_MOCK_PUBLISH=false.

chmod +x scripts/*.sh

# Issue the TLS certificate (DNS must already point here).
APP_DOMAIN=yourdomain.com EMAIL=ops@yourdomain.com ./scripts/init-letsencrypt.sh

# Build, migrate, and start everything.
./scripts/deploy.sh

# One-time: seed roles/permissions + the first Super Admin.
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec backend pnpm --filter @india-articles/backend prisma:seed

# Verify.
BASE=https://yourdomain.com ./scripts/smoke-test.sh
```

Then sign in at `https://yourdomain.com/en/admin/login` with `SEED_ADMIN_*` and
**change the admin password immediately**.

## 4. Updates / redeploys

```bash
cd /opt/indiaarticles && git pull
./scripts/deploy.sh          # rebuilds, runs new migrations, restarts
BASE=https://yourdomain.com ./scripts/smoke-test.sh
```

Migrations run before traffic is served; a failed migration aborts the deploy.

## 5. Operations

- **Logs:** `docker compose -f docker-compose.prod.yml logs -f backend worker`
  (every request/line carries a `requestId` for correlation).
- **Health:** `GET /api/v1/health` (DB ping). Container `HEALTHCHECK`s cover
  backend, frontend and the financial engine.
- **Backups:** schedule `scripts/backup.sh` via cron (e.g. daily 02:00). It writes
  gzip'd `pg_dump`s to `./backups/` with 14-day retention. Encrypt and ship
  off-host for anything beyond local safety (see the script header).
- **Restore drill:** `./scripts/restore.sh <backup.sql.gz>` — run periodically
  against a scratch DB to prove backups are usable.
- **Scheduled pipeline:** paused by default. An admin resumes a schedule in the
  Automation page; the cron then enqueues a BullMQ job the worker runs.

## 6. Rollback

```bash
git checkout <previous-tag>
./scripts/deploy.sh
```

Prisma migrations are forward-only; if a release includes a destructive
migration, restore the pre-deploy backup with `scripts/restore.sh` and redeploy
the previous tag. Take a backup immediately before every deploy that migrates.

## 7. Scaling notes

- The API is stateless — run multiple `backend` replicas behind Nginx.
- Run multiple `worker` replicas freely: the Redis lock guarantees one cycle at
  a time; BullMQ distributes jobs.
- Postgres and Redis are single-node here; move to managed/replicated services
  for HA and point `DATABASE_URL` / `REDIS_URL` at them.

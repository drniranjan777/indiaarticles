# Production Readiness Checklist

Work top to bottom before serving real traffic. "Built" = implemented in this
repo; "Action" = something you must do on the server / with a provider.

## Secrets & configuration
- [ ] `.env.production` created from `.env.production.example`; **no** `change_me`
      or `<REQUIRED>` values remain. (Action)
- [ ] `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are unique 48-byte random
      values, different from dev. (Action)
- [ ] `POSTGRES_PASSWORD` is strong and unique. (Action)
- [ ] `SEED_ADMIN_PASSWORD` changed immediately after first login. (Action)
- [ ] `ALLOW_MOCK_PUBLISH=false` (default). Guarantees mock content is never
      published live. (Built — enforced by the publishing gate)
- [ ] `CORS_ORIGIN` set to the real HTTPS origin(s) only. (Action)

## TLS & networking
- [ ] DNS A/AAAA for `APP_DOMAIN` → server; ports 80/443 open. (Action)
- [ ] Certificate issued via `scripts/init-letsencrypt.sh`; auto-renew running
      (certbot service). (Built + Action)
- [ ] HTTP→HTTPS redirect + HSTS. (Built — `nginx.prod.conf`)
- [ ] Postgres/Redis not published to the host. (Built — no `ports:` in prod)
- [ ] Financial engine not publicly reachable (internal CIDR allowlist). (Built)

## Application hardening (built in Phase 5)
- [x] Security headers via helmet.
- [x] Rate limiting (global 120/min; login 10/min, refresh 20/min).
- [x] Global exception filter — safe error envelope, no stack-trace leakage.
- [x] Request validation (whitelist) + RBAC on every non-public route.
- [x] Correlation IDs + structured request logging.
- [x] `Cache-Control` on public/market endpoints.

## Data integrity & concurrency (built in Phase 6)
- [x] Redis distributed lock prevents concurrent pipeline runs across instances.
- [x] Publishing is idempotent (safe re-runs, no double-publish).
- [x] BullMQ worker isolates AI runs from request handling.
- [x] Graceful shutdown (`enableShutdownHooks`) flushes DB/Redis on stop.
- [x] Containers run as non-root with `HEALTHCHECK`s and restart policies.

## Database
- [ ] `prisma migrate deploy` applied (run by `deploy.sh` / on container start).
- [ ] Automated backups scheduled (`scripts/backup.sh` via cron). (Built + Action)
- [ ] Backups encrypted and shipped off-host. (Action)
- [ ] Restore drill performed and documented. (Action — `scripts/restore.sh`)

## Verification
- [ ] `scripts/smoke-test.sh` passes against the live domain. (Built + Action)
- [ ] Admin login works; password rotated. (Action)
- [ ] Logs show `requestId`s and no unexpected 5xx. (Action)

## Third-party go-live (optional — stack runs without these)
- [ ] AI provider key set → news research/writing live (see outstanding-credentials). (Action)
- [ ] Licensed market-data provider set → live financial numbers (until then: mock, labelled). (Action)
- [ ] S3 media storage configured. (Action)
- [ ] SMTP configured for newsletter/alerts. (Action)

## Recommended next (not yet built — tracked for a future iteration)
- [ ] MFA for admin accounts.
- [ ] Centralised log/metric aggregation + alerting (e.g. Loki/Grafana, Sentry).
- [ ] Load test + automated end-to-end suite against staging.
- [ ] WAF / DDoS protection at the edge (e.g. Cloudflare).

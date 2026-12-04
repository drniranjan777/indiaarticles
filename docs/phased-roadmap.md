# India Articles — Phased Development Roadmap

> Derived from `India_Articles_Claude_Development_Master_Prompt.docx`.
> **Key change from the master prompt:** no third-party / licensed **news** APIs or RSS
> aggregators. News and article discovery/research is done by an **AI API only**.

---

## Guiding adaptation: "AI-only news research"

The master prompt is strict about **never fabricating news or sources** and about
**mapping every material claim to a real supporting source** (§1, §6). To keep that rule
intact while removing news APIs, the architecture uses the **AI provider's web‑search /
grounding capability** as the research mechanism:

- The **Research Agent** calls the AI API with web search/grounding enabled. It returns
  real, live source URLs, publishers and timestamps — which we store exactly as the
  master prompt requires (source URL, publisher, publish time, retrieval time, evidence).
- The LLM is **not** permitted to assert a fact from memory. Any candidate story without
  verifiable, captured source URLs is **rejected or sent to human review** — never
  published.
- This replaces NewsAPI/GNews/RSS ingestion, **not** the verification discipline.

**Confirmed decisions:**
1. "AI API will research news" = AI provider with **web search grounding** (real sources
   captured and stored), *not* the model writing from training knowledge alone.
2. The AI-only rule applies to **news** only. **Financial market numbers still come from
   licensed market-data providers** via adapters — the master prompt forbids an LLM from
   inventing or calculating market data (§7, §8, §9).

---

## Phase 1 — Foundation & Platform Skeleton

**Goal:** a runnable, testable skeleton everything else builds on.

- Monorepo structure: `frontend/` (Next.js + TS + Tailwind), `backend/` (NestJS + TS),
  `ai-engine/`, `financial-engine/` (Python/FastAPI, stub), `infrastructure/`, `docs/`.
- Docker Compose: Postgres, Redis, Nginx, service containers; `.env.example`.
- PostgreSQL schema + Prisma migrations for the core table groups (identity/access,
  editorial, AI, automation); ERD + data dictionary in `docs/`.
- Auth: JWT access tokens + refresh-token rotation; RBAC roles (Super Admin, Admin,
  Editor, Financial Editor, Reviewer, Analyst).
- Public website shell with locale-prefixed routes (`/en`, `/hi`, `/te`), SSR layout.
- Admin dashboard shell (nav + empty sections wired to RBAC).
- Architecture docs (BRD summary, system diagram, API contract skeleton, Swagger at
  `/api/docs`).

**Tests:** migrations, auth flows, RBAC guards.
**Done when:** stack boots via Docker Compose, you can log in, migrations apply cleanly.

---

## Phase 2 — AI Newsroom: Research → Verify → Write (AI-only)

**Goal:** the core AI pipeline produces source-backed English drafts into a review queue.
This is where the "AI-only news research" change lives.

- AI orchestration framework: Orchestrator + agents as configurable, observable,
  retryable BullMQ tasks; typed JSON I/O validated against schemas; prompt/model
  versioning in DB; token/cost budgets and usage logging.
- **Research Agent** — AI API with web-search grounding; captures source URL, publisher,
  publish/retrieval time, source type, evidence. (Replaces news APIs/RSS.)
- **Source registry** — trust scoring, source type, enable/disable; populated from sources
  the AI search returns.
- **Verification Agent** — claim extraction, claim→source mapping, corroboration,
  reliability/recency/relevance scoring, near-duplicate clustering, staleness detection.
- **Story Selection Agent** — one strongest eligible story per active category; **skip**
  categories below threshold (no padding/inventing).
- **Writing Agent** — original drafts from verified evidence (headline, summary, body,
  key points, tags, reading time, source list).
- **Quality Control Agent** — originality, factual support, grammar, policy, completeness.
- Admin-configurable taxonomy (categories/subcategories: activate, pause, reorder,
  daily targets).
- Article lifecycle: draft → review → version.
- Admin: AI Newsroom (research queue, evidence, drafts, QC scores, review actions) and
  AI Configuration (agents, prompts, models, parameters, budgets, retry rules,
  thresholds).

**Tests:** AI schema validation, claim-to-source checks, duplicate detection, originality.
**Done when:** a run can research (grounded) → verify → draft English articles and land
them in the review queue, with every claim carrying a captured source.

> **Status (2026-12-03):** engine + backend built and verified. Provider adapter
> (`OpenAiAiProvider` with web_search, pending a key) + clearly-labelled `MockAiProvider`;
> zod-validated agent I/O; Research/Verification/Selection/Writing/QualityControl agents;
> orchestrator with retries, cost/budget guard and per-agent run logging; Prisma +
> in-memory repositories; schema extended (`ai_research_items`, `ai_quality_checks`,
> `article_versions`); backend endpoints (`POST /newsroom/run`, `GET /newsroom/research`,
> `/newsroom/articles`, `/ai/agents`); AI agents + prompts seeded. 17 Jest tests pass;
> a no-DB mock demo produces 4 source-backed drafts with a duplicate dropped.
> **Admin UI added:** login flow (JWT in localStorage + refresh), auth-guarded admin
> chrome, dashboard (counts + "Run cycle"), AI Newsroom (drafts + research queue + run +
> draft detail with sources/QC), and AI Config (agents + prompts). Frontend typecheck,
> build and lint pass; login + guard verified in the browser.
> **Remaining in Phase 2:** extracting the pipeline into a BullMQ worker (scheduling
> itself is Phase 3). Phase 2 is otherwise complete.

---

## Phase 3 — Multilingual, Media, SEO, Scheduling & Automated Publishing

**Goal:** turn drafts into the full automated daily news cycle (EN/HI/TE), end to end.

- **Translation Agent** — EN/HI/TE; validates names, numbers, dates, quotations and
  factual meaning across languages. Each translation is its own record + slug + SEO fields;
  languages publish independently if one fails.
- **Image Agent** — AI-generated or licensed images with alt text and licence/generation
  metadata (no scraping copyrighted images).
- **SEO Agent** — slugs, titles, descriptions, tags, canonical + hreflang, `NewsArticle`
  structured data, internal links, OG metadata, XML/news/image sitemaps.
- **Scheduler** — configurable daily pipeline (01:00–06:15 IST defaults) with Redis
  distributed locking, exponential backoff, bounded retries, dead-letter handling,
  idempotency keys for publish operations.
- **Publishing Agent** — publishes only when all gates pass; cache invalidation; feeds +
  sitemaps update; publication verification + safe retries.
- Final quality gates: editorial, factual, legal, translation, SEO.
- Full **audit logging** of every agent action, prompt/model version, evidence, validation
  result, cost and outcome.
- Admin Automation: schedules, run history, pause/resume **globally and per category**,
  retry, cancel, manual trigger.

**Tests:** translation consistency; scheduling idempotency + duplicate prevention;
canonical/hreflang/structured-data/sitemap/robots.
**Done when:** a complete daily run researches, verifies, drafts, translates, validates and
publishes eligible EN/HI/TE content with no duplicate jobs (financial content excluded).

> **Status (2026-12-03):** built and verified. Provider gained `translate()` +
> `generateImage()` (mock + OpenAI, pending key). Translation agent + numbers/quotes
> validator; image agent (non-blocking, licence metadata); pure SEO builder (slug,
> canonical, hreflang, `NewsArticle` JSON-LD). Publishing service: final gates (QC,
> sources, **mock-content blocked** unless explicitly allowed), per-locale independent
> publish, idempotent re-publish. Pipeline service runs research→draft→publish under a
> distributed lock (in-memory now; Redis adapter documented for multi-instance);
> scheduler registers crons from active schedules (paused by default). Endpoints:
> `POST /automation/run`, schedules pause/resume, run history; public `GET /public/articles`,
> `/public/articles/:locale/:slug`, `/public/sitemap`. Schema: `Article.isMock`,
> `MediaAsset`. Frontend: public article page (JSON-LD + canonical/hreflang via
> `generateMetadata`), `sitemap.ts`, `robots.ts`, home wired to published list, admin
> **Automation** page (run/pause/resume/history). 33 backend tests pass; frontend
> typecheck/build/lint pass; home verified rendering in browser.
> **Remaining in Phase 2/3:** swap the in-memory lock for Redis and run agents as BullMQ
> workers (deployment-phase concern). Phase 3 feature work is complete.

---

## Phase 4 — Financial Intelligence Engine

**Goal:** deterministic, licensed-data financial engine and market pages.
*(Market numbers use licensed providers via adapters — not the AI-only news path.)*

- Python/FastAPI engine with Pandas/NumPy; **provider adapter pattern** so vendors are
  swappable. Live data marked **pending configuration** until provider credentials/licences
  are supplied; dev uses clearly labelled mock data only.
- **Market Calendar Agent** — exchange sessions, holidays, timezones, last completed
  session (don't assume a session finished by 06:00 IST).
- **Financial Data Agent** — fetch + validate timestamps/completeness; label data as
  live/delayed/stale/indicative/last-close; freshness, outlier, missing-data checks;
  provider failover and rate-limit handling.
- **Technical Analysis engine (deterministic)** — EMA 9/21/50/100/200, SMA 20/50/100/200,
  RSI 14, MACD, Bollinger Bands, ATR, VWAP, pivots, Fibonacci; store method, params,
  dataset, data timestamp, engine version. The AI may *explain*, never *compute*.
- Fundamental / Macro / Sentiment agents within supported, licensed scope.
- **Financial Report Agent** + **Financial Validation Agent** — every number, timestamp,
  symbol, exchange, unit and disclaimer checked before publication.
- Market pages: India (Nifty/Bank Nifty/Sensex/sectors), US, global; index/stock/sector/
  IPO/technical-analysis pages; charts (TradingView Lightweight Charts).
- Financial admin dashboard: provider status, freshness, instruments, reports.

**Tests:** indicator calculations vs known deterministic datasets; calendar/timezone;
provider failover; stale-data labelling; data quality.
**Done when:** indicators compute correctly and financial reports render from validated
data; live data toggles on once provider credentials exist.

> **Status (2026-12-03):** financial engine built and verified. Deterministic indicators
> (SMA/EMA 9-21-50-100-200, RSI, MACD, Bollinger, ATR, VWAP, pivots, Fibonacci) with
> metadata; market calendar (9 exchanges, timezones, holidays, last-completed session);
> provider adapter pattern (`MockMarketDataProvider` labelled, `PendingMarketDataProvider`
> for a licensed vendor) + failover service; data-quality labelling (live/delayed/stale/
> last_close, never mislabelling mock/delayed as live); FastAPI routers
> (`/exchanges`, `/markets/overview`, `/markets/{ex}/{sym}`, `/analysis/{ex}/{sym}`,
> `/provider-status`). Backend `markets` proxy module (public overview/analysis,
> admin provider-status). Frontend public `/markets` overview + admin **Financial** page.
> **32 pytest tests pass** (indicators vs known values, calendar/timezone/holiday,
> failover, quality); backend + frontend typecheck/build/lint pass.
> **Financial Report + Validation agents added:** provider `writeFinancialReport()`
> (mock + OpenAI) writes a **qualitative-only** narrative; the **Financial Validation
> Agent** rejects any report that introduces a figure (numbers are injected from the
> deterministic engine), checks provenance completeness, and blocks mock-labelled-as-live.
> `FinancialReportService` builds a factsheet from the engine's `/analysis` (now with a
> price snapshot), writes + validates, and drafts a report article in `stock-market-finance`
> (approved if valid, else review). Endpoints `POST /markets/reports/generate`,
> `GET /markets/reports`; admin **Financial** page gained generate + reports list. 40
> backend tests + 32 pytest pass. An LLM never computes or states a number.
> **Remaining in Phase 4:** implement a real licensed-provider adapter (pattern + pending
> stub in place; needs vendor credentials + display/redistribution licence).

---

## Phase 5 — Hardening: Analytics, Security, Performance & Full Test Suite

**Goal:** meet the production quality bar.

- **Analytics Agent** + metrics (article performance, agent quality, publishing success,
  AI cost); analytics admin + internal-link checks.
- Security: input sanitisation; SQLi/XSS/CSRF/SSRF protection; secure headers; rate limits;
  optional MFA; least privilege; secret management; encrypted backups.
- Performance: SSR tuning, caching, image optimisation; target LCP ≤ 2.5s on
  representative pages.
- Observability: structured logs, correlation IDs, health checks, alerting, data-freshness
  monitoring, provider-outage handling.
- Full test matrix: unit, integration, API contract, e2e, security, load; FE responsive
  (mobile/tablet/desktop).
- Automated DB/media backups with **tested restore** drills.

**Done when:** core flows are covered by passing automated tests and the non-functional
targets (§18) are demonstrably met.

> **Status (2026-12-03):** security + observability + analytics built and verified.
> Helmet security headers; `@nestjs/throttler` rate limiting (global 120/min, login 10/min,
> refresh 20/min); global `AllExceptionsFilter` (safe error envelope, no stack leaks);
> correlation-id middleware (`X-Request-Id`) + request-logging interceptor; `Cache-Control`
> on public content + market endpoints. Analytics module (aggregated content/AI-cost/QC/run
> metrics) + admin **Analytics** page. 45 backend tests pass (analytics, exception filter,
> correlation added); apps typecheck/build/lint; home verified responsive at 375px (no
> horizontal overflow). Input validation (global `ValidationPipe` whitelist) and RBAC are
> from earlier phases.
> **Remaining in Phase 5 (ops/Phase 6):** optional MFA, encrypted DB/media backups + tested
> restore, and load/e2e test runs against a live stack.

---

## Phase 6 — Staging, Production Readiness & Deployment

**Goal:** go live safely.

- Production Docker Compose; Nginx reverse proxy, SSL, domain routing, secure headers,
  prod build settings, S3-compatible media storage.
- Safe migrations during deploy + rollback guidance; scheduler/workers as separate
  processes with distributed locks and idempotent execution.
- Staging deploy + integration validation.
- Production-readiness checklist and a clear list of outstanding credentials/licences.
- Deploy to production **after approval**.

**Done when:** staging validated, checklist complete, production deployed.

> **Status (2026-12-04):** production deployment stack built and verified (not yet
> deployed — Docker is not installed on the dev machine; build/run on the target
> VPS). Delivered: `docker-compose.prod.yml` (no exposed DB/Redis ports, non-root
> containers, HEALTHCHECKs, restart policies, memory limits, dedicated BullMQ
> `worker` service, certbot auto-renew); `infrastructure/nginx/nginx.prod.conf`
> (TLS 443, HTTP→HTTPS redirect, HSTS + security headers, gzip, financial-engine
> internal allowlist); hardened Dockerfiles (non-root, healthchecks, frozen
> lockfile). Backend: **Redis distributed lock** (`SET NX PX` + token-matched Lua
> release, falls back to in-memory without Redis), **BullMQ queue + standalone
> worker** (`src/worker.ts`, `pnpm worker`; scheduler enqueues, falls back to
> inline), graceful shutdown hooks. **Baseline Prisma migration generated**
> (`prisma/migrations/0_init`) so `migrate deploy` provisions the schema. Env:
> `.env.production.example`. Scripts: `deploy.sh`, `backup.sh`, `restore.sh`,
> `init-letsencrypt.sh`, `smoke-test.sh`. Docs: [`deployment.md`](./deployment.md),
> [`production-readiness-checklist.md`](./production-readiness-checklist.md),
> [`outstanding-credentials.md`](./outstanding-credentials.md). Verified: 48
> backend tests pass (16 suites; +3 Redis-lock), typecheck/lint/build pass,
> frozen-lockfile install passes, both compose files valid.
>
> **Remaining (to run on the server, needs infra/credentials):** issue TLS cert,
> run migrations + seed, schedule backups + a restore drill, staging validation,
> then production deploy **after approval**. Recommended next iteration (not built):
> MFA, centralised logging/alerting, load + e2e tests, edge WAF.

---

## Outstanding credentials / decisions needed (business owner)

| Item | Needed for | Status |
|---|---|---|
| AI API key(s) with **web search grounding** | News research pipeline (Phase 2) | **Required early** |
| Licensed market-data provider(s) | Financial engine live data (Phase 4) | Pending — adapters built regardless |
| Domain name | Public site, SEO, deployment | Pending |
| VPS / host + S3-compatible storage | Deployment, media (Phase 6) | Pending |
| SMTP / email provider | Newsletter, admin alerts | Pending |
| Legal/SEBI review | Financial content, copyright, privacy | Pending |

---

_Research-mechanism and AI-scope decisions above were confirmed by the client on 2026-12-03._

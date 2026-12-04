# Data Dictionary (Phase 1 core)

Authoritative schema lives in [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma).
This summarises each table and its key columns. Market/analysis tables are added in Phase 4.

## Identity & Access

### users
| Column | Type | Notes |
|---|---|---|
| id | uuid (PK) | |
| email | string | unique |
| password_hash | string | bcrypt; never store plaintext |
| display_name | string | |
| is_active | bool | default true |
| mfa_enabled | bool | default false (MFA wired in Phase 5) |
| last_login_at | datetime? | |
| deleted_at | datetime? | soft delete |

### roles / permissions / user_roles / role_permissions
- `roles.name` unique (e.g. `super_admin`, `admin`, `editor`, `financial_editor`, `reviewer`, `analyst`).
- `permissions.key` unique (e.g. `article:publish`, `automation:control`).
- `user_roles` and `role_permissions` are join tables (composite PKs).

### refresh_tokens
| Column | Type | Notes |
|---|---|---|
| id | uuid (PK) | also the JWT `jti` |
| user_id | uuid (FK) | |
| token_hash | string | SHA-256 of the issued token; raw token never stored |
| expires_at | datetime | |
| revoked_at | datetime? | set on logout/rotation |
| replaced_by | uuid? | rotation chain pointer |

### audit_logs
`action`, optional `entity_type`/`entity_id`, `metadata` (JSON), `ip_address`. Indexed by
action, entity and created_at.

## Editorial (core)

### categories
Self-referencing tree (`parent_id`). `is_active`, `is_paused`, `sort_order`, `daily_target`
drive editorial coverage. `slug` unique.

### articles
`category_id` (FK), `status` enum (`draft`→`published`/`rejected`/`archived`),
`reading_time`, `published_at`, soft-deletable.

### article_translations
One row per locale (`en`/`hi`/`te`) per article. Unique `(locale, slug)` and
`(article_id, locale)`. Holds headline/summary/body/key_points + SEO fields and
`is_published` so languages publish independently.

### article_sources
Evidence trail: `url`, `publisher`, `published_at`, `retrieved_at`, `evidence`, optional
FK to `news_sources`. Every AI-researched claim links here.

### news_sources
Source registry: `name`, `domain` (unique), `source_type` (default `ai_web_search`),
`trust_score`, `is_enabled`, `licence_info` (JSON).

## AI (core)

### ai_agents
`key` unique (matches `ai-engine/src/agents.ts`), `name`, `is_enabled`, `config` (JSON).

### ai_prompts
Versioned prompt templates per agent; unique `(agent_id, version)`, `is_active`.

### ai_agent_runs
Execution record: `status`, `model`, `prompt_version`, `input`/`output` (JSON), `error`,
`tokens_input`/`tokens_output`, `cost_usd` (decimal), timing; optional FK to `workflow_runs`.

## Automation (core)

### automation_schedules
`key` unique, `cron`, `timezone` (default `Asia/Kolkata`), `status` (`active`/`paused`),
`next_run_at`, `config` (JSON).

### workflow_runs
A single workflow execution: optional FK to schedule, `status`, timing, `metadata`.

## Settings

### application_settings
Key/JSON value store for runtime configuration.

### feature_flags
Key + `is_enabled` toggle.

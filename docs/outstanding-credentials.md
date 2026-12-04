# Outstanding Credentials & Licences

The platform is **fully functional without any of these** — integrations whose
credentials are blank stay in a clearly-labelled "pending" state and serve
deterministic mock/sample data that is **never published or shown as live**. Fill
each in `.env.production` when you have the credential to switch that integration
to live.

| Integration | Env vars | What it unlocks | How to obtain | Status without it |
|---|---|---|---|---|
| **AI provider** | `AI_PROVIDER`, `AI_API_KEY`, `AI_RESEARCH_MODEL`, `AI_WRITING_MODEL`, `AI_TRANSLATION_MODEL` | Real news research (web-search grounding), article writing, EN↔HI↔TE translation | Account + API key from the chosen provider; enable a web-search-grounded model | `MockAiProvider` produces labelled sample drafts; nothing auto-publishes |
| **AI cost guard** | `AI_COST_BUDGET_USD`, `AI_COST_PER_1K_INPUT`, `AI_COST_PER_1K_OUTPUT` | Monthly spend cap + per-run cost accounting | Provider's published token pricing | Budget guard disabled (0) |
| **Market data** | `MARKET_DATA_PROVIDER`, `MARKET_DATA_API_KEY` | Live quotes/OHLC feeding the deterministic engine | Licence from a market-data vendor (NSE/BSE/global). **Licence required** | Engine serves deterministic mock data, labelled `isMock`; indicators still correct on the mock series |
| **Media storage (S3)** | `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Production image/media hosting | Any S3-compatible bucket (AWS S3, Cloudflare R2, MinIO) + scoped key | Media features limited to local/placeholder handling |
| **Email / SMTP** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Newsletter delivery + admin alerts | SMTP from an email provider (SES, Postmark, etc.) | Email features inactive |
| **TLS (Let's Encrypt)** | `APP_DOMAIN`, `EMAIL` (for `init-letsencrypt.sh`) | HTTPS certificate + auto-renewal | Free via certbot; needs DNS + ports 80/443 | No HTTPS until issued |

## Core secrets you must set yourself (not third-party)

| Secret | Env var | Note |
|---|---|---|
| Database password | `POSTGRES_PASSWORD` | Strong, unique |
| JWT access secret | `JWT_ACCESS_SECRET` | `openssl rand -base64 48` |
| JWT refresh secret | `JWT_REFRESH_SECRET` | `openssl rand -base64 48`, different from access |
| First admin | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Change password right after first login |

## Safety guarantees (independent of credentials)

- The LLM **never computes or invents financial numbers**; numbers come only from
  the deterministic engine. Narratives are validated to contain no digits.
- Mock content is **never published or labelled live** (`ALLOW_MOCK_PUBLISH`
  must be `true` to publish mock, and it defaults to `false`).
- News research requires **real source URLs** per claim; unsourced claims are
  rejected before writing.

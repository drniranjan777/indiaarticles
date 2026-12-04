# Entity-Relationship Diagram (Phase 1 core)

Covers the identity/access, editorial, AI and automation groups implemented in Phase 1.
Market and analysis groups are added in Phase 4. Rendered with Mermaid.

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : in
  users ||--o{ refresh_tokens : owns
  users ||--o{ audit_logs : actor

  categories ||--o{ categories : parent_of
  categories ||--o{ articles : contains
  articles ||--o{ article_translations : has
  articles ||--o{ article_sources : cites
  news_sources ||--o{ article_sources : referenced_by

  ai_agents ||--o{ ai_prompts : versions
  ai_agents ||--o{ ai_agent_runs : runs
  workflow_runs ||--o{ ai_agent_runs : groups
  automation_schedules ||--o{ workflow_runs : triggers

  users {
    uuid id PK
    string email UK
    string password_hash
    string display_name
    bool is_active
    bool mfa_enabled
    datetime last_login_at
    datetime deleted_at
  }
  roles {
    uuid id PK
    string name UK
  }
  permissions {
    uuid id PK
    string key UK
  }
  user_roles {
    uuid user_id FK
    uuid role_id FK
  }
  role_permissions {
    uuid role_id FK
    uuid permission_id FK
  }
  refresh_tokens {
    uuid id PK
    uuid user_id FK
    string token_hash
    datetime expires_at
    datetime revoked_at
    uuid replaced_by
  }
  audit_logs {
    uuid id PK
    uuid user_id FK
    string action
    string entity_type
    string entity_id
    json metadata
  }
  categories {
    uuid id PK
    string slug UK
    string name
    bool is_active
    bool is_paused
    int sort_order
    int daily_target
    uuid parent_id FK
  }
  articles {
    uuid id PK
    uuid category_id FK
    enum status
    int reading_time
    datetime published_at
    datetime deleted_at
  }
  article_translations {
    uuid id PK
    uuid article_id FK
    enum locale
    string slug
    string headline
    string body
    bool is_published
  }
  article_sources {
    uuid id PK
    uuid article_id FK
    uuid source_id FK
    string url
    string publisher
    datetime published_at
    datetime retrieved_at
  }
  news_sources {
    uuid id PK
    string name
    string domain UK
    enum source_type
    float trust_score
    bool is_enabled
  }
  ai_agents {
    uuid id PK
    string key UK
    string name
    bool is_enabled
    json config
  }
  ai_prompts {
    uuid id PK
    uuid agent_id FK
    int version
    string template
    bool is_active
  }
  ai_agent_runs {
    uuid id PK
    uuid agent_id FK
    uuid workflow_run_id FK
    enum status
    string model
    int tokens_input
    int tokens_output
    decimal cost_usd
  }
  automation_schedules {
    uuid id PK
    string key UK
    string cron
    string timezone
    enum status
    datetime next_run_at
  }
  workflow_runs {
    uuid id PK
    uuid schedule_id FK
    enum status
    datetime started_at
    datetime finished_at
  }
  application_settings {
    string key PK
    json value
  }
  feature_flags {
    string key PK
    bool is_enabled
  }
```

## Conventions

- UUID primary keys (`application_settings` / `feature_flags` use a string key).
- All timestamps stored in UTC; display timezone handled at the edge.
- `deleted_at` enables soft delete where justified (users, articles).
- Uniqueness: `article_translations(locale, slug)` and `(article_id, locale)`.
- Indexes on article `status/category/published_at`, refresh-token lookups, audit
  `action` / entity, schedule `status/next_run_at`, and agent-run status.

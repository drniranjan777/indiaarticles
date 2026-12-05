export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.BACKEND_PORT ?? '4000', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret_change_me',
    accessTtl: parseInt(process.env.JWT_ACCESS_TTL ?? '900', 10),
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret_change_me',
    refreshTtl: parseInt(process.env.JWT_REFRESH_TTL ?? '1209600', 10),
  },
  redis: {
    // When set, enables the Redis distributed lock and the BullMQ queue/worker.
    // Unset (local/test) → in-memory lock + inline pipeline runs.
    url: process.env.REDIS_URL ?? '',
  },
  queue: {
    // 'bull' routes scheduled runs through BullMQ (needs Redis + a worker).
    // 'inline' (default) runs them in-process. Falls back to inline if Redis
    // or the bullmq package is unavailable.
    driver: process.env.QUEUE_DRIVER ?? 'inline',
  },
  ai: {
    provider: process.env.AI_PROVIDER ?? 'openai',
    apiKey: process.env.AI_API_KEY ?? '',
    researchModel: process.env.AI_RESEARCH_MODEL ?? '',
    writingModel: process.env.AI_WRITING_MODEL ?? '',
    costBudgetUsd: parseFloat(process.env.AI_COST_BUDGET_USD ?? '0'),
    costPer1kInput: parseFloat(process.env.AI_COST_PER_1K_INPUT ?? '0'),
    costPer1kOutput: parseFloat(process.env.AI_COST_PER_1K_OUTPUT ?? '0'),
  },
  newsroom: {
    // Minimum overall score (0–1) a story must reach to be selected.
    selectionThreshold: parseFloat(process.env.NEWSROOM_SELECTION_THRESHOLD ?? '0.45'),
  },
  publishing: {
    enabledLocales: (process.env.ENABLED_LOCALES ?? 'en,hi,te')
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean),
    // Safety: mock content is never published unless this is explicitly true.
    allowMockPublish: process.env.ALLOW_MOCK_PUBLISH === 'true',
  },
  financialEngineUrl: process.env.FINANCIAL_ENGINE_URL ?? 'http://localhost:8000',
  media: {
    // Local-disk storage driver. A cloud driver (s3/cloudinary) can be added
    // behind the StorageService interface, selected by MEDIA_DRIVER later.
    driver: process.env.MEDIA_DRIVER ?? 'local',
    uploadsDir: process.env.UPLOADS_DIR ?? 'uploads',
    // Absolute base URL the backend is reachable at, used to build media URLs.
    publicUrl: process.env.PUBLIC_BACKEND_URL ?? 'http://localhost:4000',
    maxBytes: parseInt(process.env.MEDIA_MAX_BYTES ?? '5242880', 10), // 5 MB
  },
});

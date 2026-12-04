/**
 * Minimal Redis client surface the app depends on, so lock/queue logic stays
 * unit-testable with a fake and does not hard-depend on `ioredis` at build time.
 *
 * The real client is created lazily via `require('ioredis')` so the codebase
 * (and the test suite) builds and runs even when the package is not installed
 * or Redis is not provisioned — in that case callers fall back to in-memory
 * implementations. In production, `ioredis` is a declared dependency and
 * `REDIS_URL` is set, so the real client is used.
 */
export interface RedisLike {
  set(
    key: string,
    value: string,
    px: 'PX',
    ttlMs: number,
    nx: 'NX',
  ): Promise<string | null>;
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>;
  quit(): Promise<unknown>;
}

/**
 * Create a real Redis client from a connection URL, or `null` when `ioredis`
 * is unavailable (so the caller can fall back). Never throws.
 */
export function createRedisClient(url: string): RedisLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const IORedis = require('ioredis');
    // maxRetriesPerRequest: null keeps BullMQ happy if this client is reused;
    // a short connect timeout avoids hanging boot when Redis is down.
    return new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      connectTimeout: 10_000,
    }) as RedisLike;
  } catch {
    return null;
  }
}

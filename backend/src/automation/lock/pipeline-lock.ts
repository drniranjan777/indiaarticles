import { randomUUID } from 'crypto';
import { RedisLike } from '../../common/redis/redis.client';

/**
 * Distributed lock so multiple app/worker instances cannot run the daily
 * pipeline concurrently (prevents duplicate publishing jobs).
 *
 * Two implementations:
 *  - `InMemoryPipelineLock` — single-instance; used by tests and local dev.
 *  - `RedisPipelineLock` — multi-instance production, using
 *    `SET key token NX PX <ttl>` to acquire and a token-matching Lua script to
 *    release (so an instance can only release a lock it still owns, and an
 *    expired lock is never stolen back by a late release).
 *
 * The automation module picks one at startup based on `REDIS_URL` (see
 * `automation.module.ts`).
 */
export abstract class PipelineLock {
  /** Returns true if the lock was acquired, false if it is already held. */
  abstract acquire(key: string, ttlMs: number): Promise<boolean>;
  abstract release(key: string): Promise<void>;
}

export class InMemoryPipelineLock extends PipelineLock {
  private readonly held = new Map<string, number>(); // key -> expiry epoch ms

  async acquire(key: string, ttlMs: number): Promise<boolean> {
    const now = Date.now();
    const expiry = this.held.get(key);
    if (expiry && expiry > now) {
      return false;
    }
    this.held.set(key, now + ttlMs);
    return true;
  }

  async release(key: string): Promise<void> {
    this.held.delete(key);
  }
}

// Release only if we still hold the lock (token matches). Avoids releasing a
// lock that already expired and was re-acquired by another instance.
const RELEASE_SCRIPT =
  'if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end';

export class RedisPipelineLock extends PipelineLock {
  private readonly tokens = new Map<string, string>(); // key -> our token

  constructor(private readonly client: RedisLike) {
    super();
  }

  async acquire(key: string, ttlMs: number): Promise<boolean> {
    const token = randomUUID();
    const res = await this.client.set(key, token, 'PX', ttlMs, 'NX');
    if (res === 'OK') {
      this.tokens.set(key, token);
      return true;
    }
    return false;
  }

  async release(key: string): Promise<void> {
    const token = this.tokens.get(key);
    if (!token) {
      return;
    }
    try {
      await this.client.eval(RELEASE_SCRIPT, 1, key, token);
    } finally {
      this.tokens.delete(key);
    }
  }
}
